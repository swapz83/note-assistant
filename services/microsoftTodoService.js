// services/microsoftTodoService.js
const { ConfidentialClientApplication } = require('@azure/msal-node')
const axios = require('axios')
const knex = require('knex')(require('../knexfile').development)

class MicrosoftTodoService {
  constructor() {
    this.clientApp = new ConfidentialClientApplication({
      auth: {
        clientId: process.env.MICROSOFT_CLIENT_ID,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
        authority: 'https://login.microsoftonline.com/common'
      }
    })
    
    this.scopes = ['https://graph.microsoft.com/Tasks.ReadWrite']
    this.graphBaseUrl = 'https://graph.microsoft.com/v1.0'
  }

  // Generate OAuth URL for user authentication
  getAuthUrl(userKey) {
    const authCodeUrlParameters = {
      scopes: this.scopes,
      redirectUri: process.env.MICROSOFT_REDIRECT_URI,
      state: userKey // Pass userKey as state to identify user after callback
    }

    return this.clientApp.getAuthCodeUrl(authCodeUrlParameters)
  }

  // Exchange authorization code for tokens
  async exchangeCodeForTokens(code, userKey) {
    try {
      const tokenRequest = {
        code,
        scopes: this.scopes,
        redirectUri: process.env.MICROSOFT_REDIRECT_URI
      }

      const response = await this.clientApp.acquireTokenByCode(tokenRequest)
      
      // Save tokens to database
      await this.saveUserTokens(userKey, response)
      
      return response
    } catch (error) {
      console.error('Error exchanging code for tokens:', error)
      throw error
    }
  }

  // Save user tokens to database
  async saveUserTokens(userKey, tokenResponse) {
    try {
      const integrationData = {
        user_key: userKey,
        integration_type: 'microsoft_todo',
        access_token: tokenResponse.accessToken,
        refresh_token: tokenResponse.refreshToken,
        token_expires_at: new Date(tokenResponse.expiresOn),
        integration_settings: JSON.stringify({
          scope: tokenResponse.scopes,
          account: tokenResponse.account
        }),
        updated_at: knex.fn.now()
      }

      await knex('user_integrations')
        .insert(integrationData)
        .onConflict(['user_key', 'integration_type'])
        .merge(integrationData)
      
      return true
    } catch (error) {
      console.error('Error saving user tokens:', error)
      return false
    }
  }

  // Get valid access token for user
  async getValidAccessToken(userKey) {
    try {
      const integration = await knex('user_integrations')
        .where({ user_key: userKey, integration_type: 'microsoft_todo', is_active: true })
        .first()

      if (!integration) {
        throw new Error('No Microsoft To-Do integration found for user')
      }

      // Check if token is expired
      const now = new Date()
      const expiresAt = new Date(integration.token_expires_at)
      
      if (now >= expiresAt) {
        // Refresh token
        return await this.refreshAccessToken(userKey, integration.refresh_token)
      }

      return integration.access_token
    } catch (error) {
      console.error('Error getting valid access token:', error)
      throw error
    }
  }

  // Refresh access token
  async refreshAccessToken(userKey, refreshToken) {
    try {
      const refreshRequest = {
        refreshToken,
        scopes: this.scopes
      }

      const response = await this.clientApp.acquireTokenByRefreshToken(refreshRequest)
      
      // Update tokens in database
      await this.saveUserTokens(userKey, response)
      
      return response.accessToken
    } catch (error) {
      console.error('Error refreshing token:', error)
      throw error
    }
  }

  // Get user's task lists
  async getTaskLists(userKey) {
    try {
      const accessToken = await this.getValidAccessToken(userKey)
      
      const response = await axios.get(`${this.graphBaseUrl}/me/todo/lists`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      })

      return response.data.value
    } catch (error) {
      console.error('Error fetching task lists:', error)
      throw error
    }
  }

  // Create a task in Microsoft To-Do
  async createTask(userKey, taskTitle, taskBody = '', listId = null) {
    try {
      const accessToken = await this.getValidAccessToken(userKey)
      
      // If no listId provided, use the default list
      if (!listId) {
        const lists = await this.getTaskLists(userKey)
        const defaultList = lists.find(list => list.wellknownListName === 'defaultList')
        listId = defaultList ? defaultList.id : lists[0]?.id
        
        if (!listId) {
          throw new Error('No task list found')
        }
      }

      const taskData = {
        title: taskTitle,
        body: {
          content: taskBody,
          contentType: 'text'
        }
      }

      const response = await axios.post(
        `${this.graphBaseUrl}/me/todo/lists/${listId}/tasks`,
        taskData,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      return response.data
    } catch (error) {
      console.error('Error creating task:', error)
      throw error
    }
  }

  // Update task completion status
  async updateTaskStatus(userKey, taskId, listId, isCompleted) {
    try {
      const accessToken = await this.getValidAccessToken(userKey)
      
      const updateData = {
        status: isCompleted ? 'completed' : 'notStarted'
      }

      const response = await axios.patch(
        `${this.graphBaseUrl}/me/todo/lists/${listId}/tasks/${taskId}`,
        updateData,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      return response.data
    } catch (error) {
      console.error('Error updating task status:', error)
      throw error
    }
  }

  // Sync action item to Microsoft To-Do
  async syncActionItemToTodo(actionItemId, userKey) {
    try {
      // Get action item details
      const actionItem = await knex('action_items')
        .leftJoin('notes', 'action_items.note_id', 'notes.id')
        .where({ 'action_items.id': actionItemId, 'action_items.user_key': userKey })
        .select(
          'action_items.*',
          'notes.note_name'
        )
        .first()

      if (!actionItem) {
        throw new Error('Action item not found')
      }

      // Create task in Microsoft To-Do
      const taskBody = `From note: ${actionItem.note_name}\nContext: ${actionItem.extracted_context}`
      const todoTask = await this.createTask(userKey, actionItem.action_text, taskBody)

      // Update action item with Microsoft To-Do ID
      await knex('action_items')
        .where({ id: actionItemId })
        .update({
          microsoft_todo_id: todoTask.id,
          status: 'synced',
          synced_at: knex.fn.now()
        })

      return todoTask
    } catch (error) {
      console.error('Error syncing action item to Todo:', error)
      
      // Update status to failed
      await knex('action_items')
        .where({ id: actionItemId })
        .update({ status: 'failed' })
      
      throw error
    }
  }

  // Batch sync all pending action items
  async syncPendingActionItems(userKey) {
    try {
      const pendingItems = await knex('action_items')
        .where({ 
          user_key: userKey, 
          status: 'pending',
          is_completed: false 
        })
        .select('id')

      const results = []
      
      for (const item of pendingItems) {
        try {
          const todoTask = await this.syncActionItemToTodo(item.id, userKey)
          results.push({ actionItemId: item.id, success: true, todoId: todoTask.id })
        } catch (error) {
          results.push({ actionItemId: item.id, success: false, error: error.message })
        }
      }

      return results
    } catch (error) {
      console.error('Error syncing pending action items:', error)
      return []
    }
  }

  // Check if user has active Microsoft To-Do integration
  async hasActiveIntegration(userKey) {
    try {
      const integration = await knex('user_integrations')
        .where({ 
          user_key: userKey, 
          integration_type: 'microsoft_todo', 
          is_active: true 
        })
        .first()

      return !!integration
    } catch (error) {
      console.error('Error checking integration status:', error)
      return false
    }
  }

  // Revoke integration
  async revokeIntegration(userKey) {
    try {
      await knex('user_integrations')
        .where({ user_key: userKey, integration_type: 'microsoft_todo' })
        .update({ is_active: false })
      
      return true
    } catch (error) {
      console.error('Error revoking integration:', error)
      return false
    }
  }
}

module.exports = MicrosoftTodoService
