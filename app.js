require('dotenv').config()
const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const notesController = require('./controllers/notesController')
const authController = require('./controllers/authController')
const actionItemsController = require('./controllers/actionItemsController')

const app = express()
const port = process.env.PORT || 3000

// Middleware
app.use(helmet())
app.use(cors())
app.use(express.json())

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Note Assistant API', version: '1.0.0' })
})

// Auth routes
app.post('/auth/register', authController.register)
app.post('/auth/login', authController.login)

// Notes routes
app.post('/notes', notesController.createNote)
app.get('/notes', notesController.getNotes)
app.get('/notes/:id', notesController.getNote)
app.put('/notes/:id', notesController.updateNote)
app.delete('/notes/:id', notesController.deleteNote)

// Vector-based AI features
app.post('/notes/search', notesController.searchNotes)
app.get('/notes/recommendations', notesController.getRecommendations)
app.post('/notes/update-embeddings', notesController.updateEmbeddings)

// Action Items routes
app.get('/action-items', actionItemsController.getActionItems)
app.post('/action-items/process-note', actionItemsController.processNoteForActions)
app.patch('/action-items/:id/complete', actionItemsController.completeActionItem)

// Microsoft To-Do Integration routes
app.get('/integrations/microsoft/auth-url', actionItemsController.getMicrosoftAuthUrl)
app.get('/integrations/microsoft/callback', actionItemsController.handleMicrosoftCallback)
app.get('/integrations/microsoft/status', actionItemsController.getIntegrationStatus)
app.post('/integrations/microsoft/sync/:id', actionItemsController.syncActionItem)
app.post('/integrations/microsoft/sync-all', actionItemsController.syncAllActionItems)
app.delete('/integrations/microsoft', actionItemsController.revokeIntegration)
app.get('/integrations/microsoft/task-lists', actionItemsController.getTaskLists)

app.listen(port, () => {
  console.log(`Note Assistant API listening on port ${port}`)
})