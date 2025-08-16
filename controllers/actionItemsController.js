// controllers/actionItemsController.js
const ActionItemService = require('../services/actionItemService')
const MicrosoftTodoService = require('../services/microsoftTodoService')
const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization header missing.' });
  }
  
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'JWT token missing.' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userKey = decoded.userKey;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid JWT token.' });
  }
};

const actionItemService = new ActionItemService()
const microsoftTodoService = new MicrosoftTodoService()

// Get action items for the authenticated user
exports.getActionItems = [verifyToken, async (req, res) => {
  try {
    const { completed, limit } = req.query
    
    const options = {}
    if (completed !== undefined) options.completed = completed === 'true'
    if (limit) options.limit = parseInt(limit)
    
    const actionItems = await actionItemService.getActionItems(req.userKey, options)
    
    res.json({ actionItems })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch action items.' })
  }
}]

// Process a specific note to extract action items
exports.processNoteForActions = [verifyToken, async (req, res) => {
  try {
    const { noteId, noteContent } = req.body
    
    if (!noteId || !noteContent) {
      return res.status(400).json({ error: 'noteId and noteContent are required.' })
    }
    
    const actionItems = await actionItemService.processExistingNote(noteId, noteContent, req.userKey)
    
    res.json({ 
      message: 'Action items extracted successfully.',
      actionItems,
      count: actionItems.length
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to process note for action items.' })
  }
}]

// Mark an action item as completed
exports.completeActionItem = [verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    
    const success = await actionItemService.completeActionItem(id, req.userKey)
    
    if (success) {
      // Also update in Microsoft To-Do if synced
      // Note: You might want to implement this functionality
      
      res.json({ message: 'Action item marked as completed.' })
    } else {
      res.status(404).json({ error: 'Action item not found.' })
    }
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to complete action item.' })
  }
}]

// Microsoft To-Do Integration endpoints

// Get Microsoft OAuth URL
exports.getMicrosoftAuthUrl = [verifyToken, async (req, res) => {
  try {
    const authUrl = await microsoftTodoService.getAuthUrl(req.userKey)
    res.json({ authUrl })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to generate auth URL.' })
  }
}]

// Handle Microsoft OAuth callback
exports.handleMicrosoftCallback = async (req, res) => {
  try {
    const { code, state } = req.query
    
    if (!code || !state) {
      return res.status(400).json({ error: 'Authorization code and state are required.' })
    }
    
    const userKey = state // userKey was passed as state
    await microsoftTodoService.exchangeCodeForTokens(code, userKey)
    
    // Redirect to frontend with success
    res.redirect(`${process.env.FRONTEND_URL}/dashboard?integration=success`)
  } catch (err) {
    console.error(err)
    res.redirect(`${process.env.FRONTEND_URL}/dashboard?integration=error`)
  }
}

// Check integration status
exports.getIntegrationStatus = [verifyToken, async (req, res) => {
  try {
    const hasIntegration = await microsoftTodoService.hasActiveIntegration(req.userKey)
    res.json({ hasIntegration, type: 'microsoft_todo' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to check integration status.' })
  }
}]

// Sync action item to Microsoft To-Do
exports.syncActionItem = [verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    
    const todoTask = await microsoftTodoService.syncActionItemToTodo(id, req.userKey)
    
    res.json({ 
      message: 'Action item synced to Microsoft To-Do.',
      todoTask 
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to sync action item.' })
  }
}]

// Sync all pending action items
exports.syncAllActionItems = [verifyToken, async (req, res) => {
  try {
    const results = await microsoftTodoService.syncPendingActionItems(req.userKey)
    
    const successCount = results.filter(r => r.success).length
    const errorCount = results.filter(r => !r.success).length
    
    res.json({ 
      message: 'Sync completed.',
      results,
      summary: {
        total: results.length,
        synced: successCount,
        failed: errorCount
      }
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to sync action items.' })
  }
}]

// Revoke Microsoft To-Do integration
exports.revokeIntegration = [verifyToken, async (req, res) => {
  try {
    const success = await microsoftTodoService.revokeIntegration(req.userKey)
    
    if (success) {
      res.json({ message: 'Integration revoked successfully.' })
    } else {
      res.status(500).json({ error: 'Failed to revoke integration.' })
    }
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to revoke integration.' })
  }
}]

// Get Microsoft To-Do task lists
exports.getTaskLists = [verifyToken, async (req, res) => {
  try {
    const taskLists = await microsoftTodoService.getTaskLists(req.userKey)
    res.json({ taskLists })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch task lists.' })
  }
}]
