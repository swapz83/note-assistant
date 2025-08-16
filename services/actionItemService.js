// services/actionItemService.js
const OpenAI = require('openai')
const knex = require('knex')(require('../knexfile').development)

class ActionItemService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })
  }

  // Extract action items from note content using AI
  async extractActionItems(noteContent, noteId, userKey) {
    try {
      if (!noteContent || noteContent.trim().length === 0) {
        return []
      }

      // First, look for explicit ACTION markers
      const explicitActions = this.extractExplicitActions(noteContent)
      
      // Then, use AI to detect implicit action items
      const implicitActions = await this.detectImplicitActions(noteContent)
      
      // Combine and deduplicate
      const allActions = [...explicitActions, ...implicitActions]
      const uniqueActions = this.deduplicateActions(allActions)
      
      // Save to database
      const savedActions = await this.saveActionItems(uniqueActions, noteId, userKey)
      
      return savedActions
    } catch (error) {
      console.error('Error extracting action items:', error)
      return []
    }
  }

  // Extract explicitly marked action items (containing "ACTION")
  extractExplicitActions(content) {
    const actions = []
    const lines = content.split('\n')
    
    for (const line of lines) {
      if (line.toUpperCase().includes('ACTION')) {
        // Extract the action text, removing the ACTION marker
        let actionText = line.replace(/ACTION:?/gi, '').trim()
        if (actionText) {
          actions.push({
            text: actionText,
            context: line,
            isExplicit: true
          })
        }
      }
    }
    
    return actions
  }

  // Use AI to detect implicit action items
  async detectImplicitActions(content) {
    try {
      const prompt = `
Analyze the following note content and extract action items that the author needs to do.
Look for tasks, todos, commitments, things to follow up on, or any implied actions.

Guidelines:
- Extract specific, actionable tasks
- Include deadlines or timeframes if mentioned
- Ignore completed actions (past tense)
- Focus on things the note author needs to do
- Return only clear, actionable items

Note content:
"""
${content}
"""

Return a JSON array of action items. Each item should have:
- "text": the action description
- "context": the original sentence/phrase where it was found
- "confidence": number 0-1 indicating how certain this is an action item

Example response:
[
  {
    "text": "Schedule follow-up meeting with Sarah",
    "context": "Need to follow up with Sarah about the project timeline",
    "confidence": 0.9
  }
]

If no action items are found, return an empty array [].
`

      const response = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 1000
      })

      const responseText = response.choices[0].message.content.trim()
      
      try {
        const actions = JSON.parse(responseText)
        
        // Filter by confidence threshold
        return actions
          .filter(action => action.confidence >= 0.7)
          .map(action => ({
            text: action.text,
            context: action.context,
            isExplicit: false
          }))
      } catch (parseError) {
        console.error('Failed to parse AI response:', responseText)
        return []
      }
      
    } catch (error) {
      console.error('Error with OpenAI API:', error)
      return []
    }
  }

  // Remove duplicate actions
  deduplicateActions(actions) {
    const seen = new Set()
    return actions.filter(action => {
      const key = action.text.toLowerCase().trim()
      if (seen.has(key)) {
        return false
      }
      seen.add(key)
      return true
    })
  }

  // Save action items to database
  async saveActionItems(actions, noteId, userKey) {
    if (!actions.length) return []

    const actionItems = actions.map(action => ({
      user_key: userKey,
      note_id: noteId,
      action_text: action.text,
      extracted_context: action.context,
      is_explicit: action.isExplicit,
      created_at: knex.fn.now()
    }))

    try {
      const insertedIds = await knex('action_items').insert(actionItems).returning('id')
      
      // Return the saved action items with IDs
      return actionItems.map((item, index) => ({
        ...item,
        id: insertedIds[index]?.id || insertedIds[index] // Handle different return formats
      }))
    } catch (error) {
      console.error('Error saving action items:', error)
      return []
    }
  }

  // Get action items for a user
  async getActionItems(userKey, options = {}) {
    try {
      let query = knex('action_items as ai')
        .leftJoin('notes as n', 'ai.note_id', 'n.id')
        .where('ai.user_key', userKey)
        .select(
          'ai.id',
          'ai.action_text',
          'ai.extracted_context',
          'ai.is_explicit',
          'ai.is_completed',
          'ai.microsoft_todo_id',
          'ai.status',
          'ai.created_at',
          'ai.completed_at',
          'n.note_name',
          'n.id as note_id'
        )

      if (options.completed !== undefined) {
        query = query.where('ai.is_completed', options.completed)
      }

      if (options.limit) {
        query = query.limit(options.limit)
      }

      query = query.orderBy('ai.created_at', 'desc')

      return await query
    } catch (error) {
      console.error('Error fetching action items:', error)
      return []
    }
  }

  // Mark action item as completed
  async completeActionItem(actionItemId, userKey) {
    try {
      await knex('action_items')
        .where({ id: actionItemId, user_key: userKey })
        .update({
          is_completed: true,
          completed_at: knex.fn.now()
        })
      
      return true
    } catch (error) {
      console.error('Error completing action item:', error)
      return false
    }
  }

  // Process existing note to extract action items
  async processExistingNote(noteId, noteContent, userKey) {
    // Remove existing action items for this note
    await knex('action_items').where({ note_id: noteId, user_key: userKey }).del()
    
    // Extract new action items
    return await this.extractActionItems(noteContent, noteId, userKey)
  }
}

module.exports = ActionItemService
