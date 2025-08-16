// controllers/notesController.js
const knex = require('knex')(require('../knexfile').development)
const jwt = require('jsonwebtoken')
const VectorService = require('../services/vectorService')
const ActionItemService = require('../services/actionItemService')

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

exports.createNote = async (req, res) => {
  const { noteName } = req.body;
  const authHeader = req.headers['authorization'];
  if (!noteName) {
    return res.status(400).json({ error: 'noteName is required.' });
  }
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization header missing.' });
  }
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'JWT token missing.' });
  }
  let userKey;
  try {
    const decoded = jwt.decode(token);
    userKey = decoded.userKey;
    if (!userKey) {
      return res.status(401).json({ error: 'userKey missing in token.' });
    }
  } catch (err) {
    return res.status(401).json({ error: 'Invalid JWT token.' });
  }
  try {
    const existing = await knex('notes').where({ user_key: userKey, note_name: noteName }).first();
    if (existing) {
      return res.status(409).json({ error: 'Note with this name already exists for the user.' });
    }
    const [id] = await knex('notes').insert({
      user_key: userKey,
      note_name: noteName,
      note: '',
      note_version: 1,
      created_at: knex.fn.now()
    });
    res.status(201).json({ id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save note.' });
  }
};

exports.getNotes = [verifyToken, async (req, res) => {
  try {
    const notes = await knex('notes')
      .where({ user_key: req.userKey })
      .select('id', 'note_name', 'note_version', 'created_at')
      .orderBy('created_at', 'desc');
    
    res.json({ notes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch notes.' });
  }
}];

exports.getNote = [verifyToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    const note = await knex('notes')
      .where({ id, user_key: req.userKey })
      .first();
    
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    
    res.json({ note });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch note.' });
  }
}];

exports.updateNote = [verifyToken, async (req, res) => {
  const { id } = req.params;
  const { note, noteName } = req.body;
  
  try {
    const existingNote = await knex('notes')
      .where({ id, user_key: req.userKey })
      .first();
    
    if (!existingNote) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    
    const updateData = {};
    if (note !== undefined) updateData.note = note;
    if (noteName !== undefined) updateData.note_name = noteName;
    if (Object.keys(updateData).length > 0) {
      updateData.note_version = existingNote.note_version + 1;
    }
    
    await knex('notes')
      .where({ id, user_key: req.userKey })
      .update(updateData);
    
    // Update vector embedding if note content changed
    if (note !== undefined && note.trim()) {
      VectorService.updateNoteEmbedding(id, note).catch(err => {
        console.error('Failed to update embedding:', err);
      });
      
      // Extract action items from updated note content
      actionItemService.processExistingNote(id, note, req.userKey).catch(err => {
        console.error('Failed to extract action items:', err);
      });
    }
    
    res.json({ message: 'Note updated successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update note.' });
  }
}];

exports.deleteNote = [verifyToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    const deleted = await knex('notes')
      .where({ id, user_key: req.userKey })
      .del();
    
    if (!deleted) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    
    res.json({ message: 'Note deleted successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete note.' });
  }
}];

// New vector-based endpoints
exports.searchNotes = [verifyToken, async (req, res) => {
  const { query, limit = 5 } = req.body;
  
  if (!query) {
    return res.status(400).json({ error: 'Search query is required.' });
  }
  
  try {
    const similarNotes = await VectorService.findSimilarNotes(req.userKey, query, limit);
    res.json({ notes: similarNotes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to search notes.' });
  }
}];

exports.getRecommendations = [verifyToken, async (req, res) => {
  const { limit = 3 } = req.query;
  
  try {
    const recommendations = await VectorService.getRecommendations(req.userKey, parseInt(limit));
    res.json({ recommendations });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get recommendations.' });
  }
}];

exports.updateEmbeddings = [verifyToken, async (req, res) => {
  try {
    const updatedCount = await VectorService.batchUpdateEmbeddings(req.userKey);
    res.json({ 
      message: 'Embeddings updated successfully.',
      updatedCount 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update embeddings.' });
  }
}];
