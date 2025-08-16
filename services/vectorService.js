// services/vectorService.js
const knex = require('knex')(require('../knexfile').development)
const pgvector = require('pgvector')

class VectorService {
  // Process note content for embedding (remove extra whitespace, normalize)
  static processNoteContent(content) {
    if (!content) return '';
    
    return content
      .replace(/\s+/g, ' ')  // Replace multiple whitespace with single space
      .trim()                // Remove leading/trailing whitespace
      .toLowerCase();        // Normalize to lowercase
  }

  // Generate embedding using OpenAI API (you'll need to implement this)
  static async generateEmbedding(text) {
    // TODO: Implement OpenAI API call to generate embeddings
    // For now, return a dummy vector
    // In production, you would call OpenAI's embedding API here
    
    console.log('Generating embedding for text:', text.substring(0, 100) + '...');
    
    // Return a dummy 1536-dimensional vector for testing
    return Array(1536).fill(0).map(() => Math.random());
  }

  // Update note embedding
  static async updateNoteEmbedding(noteId, content) {
    try {
      const processedContent = this.processNoteContent(content);
      const embedding = await this.generateEmbedding(processedContent);
      
      await knex('notes')
        .where('id', noteId)
        .update({
          note_content_processed: processedContent,
          note_embedding: pgvector.toSql(embedding),
          embedding_updated_at: knex.fn.now()
        });
      
      console.log(`Updated embedding for note ${noteId}`);
      return true;
    } catch (error) {
      console.error('Error updating note embedding:', error);
      return false;
    }
  }

  // Find similar notes using vector similarity
  static async findSimilarNotes(userKey, queryText, limit = 5) {
    try {
      const queryEmbedding = await this.generateEmbedding(this.processNoteContent(queryText));
      
      const similarNotes = await knex.raw(`
        SELECT 
          id, 
          note_name, 
          note_content_processed,
          created_at,
          (note_embedding <-> ?) as distance
        FROM notes 
        WHERE user_key = ? 
          AND note_embedding IS NOT NULL
        ORDER BY note_embedding <-> ?
        LIMIT ?
      `, [
        pgvector.toSql(queryEmbedding),
        userKey,
        pgvector.toSql(queryEmbedding),
        limit
      ]);
      
      return similarNotes.rows;
    } catch (error) {
      console.error('Error finding similar notes:', error);
      return [];
    }
  }

  // Get note recommendations based on recent activity
  static async getRecommendations(userKey, limit = 3) {
    try {
      // Get the most recent note to base recommendations on
      const recentNote = await knex('notes')
        .where('user_key', userKey)
        .whereNotNull('note_embedding')
        .orderBy('created_at', 'desc')
        .first();
      
      if (!recentNote) {
        return [];
      }
      
      const recommendations = await knex.raw(`
        SELECT 
          id, 
          note_name, 
          note_content_processed,
          created_at,
          (note_embedding <-> ?) as distance
        FROM notes 
        WHERE user_key = ? 
          AND id != ?
          AND note_embedding IS NOT NULL
        ORDER BY note_embedding <-> ?
        LIMIT ?
      `, [
        recentNote.note_embedding,
        userKey,
        recentNote.id,
        recentNote.note_embedding,
        limit
      ]);
      
      return recommendations.rows;
    } catch (error) {
      console.error('Error getting recommendations:', error);
      return [];
    }
  }

  // Batch update embeddings for all notes without embeddings
  static async batchUpdateEmbeddings(userKey = null) {
    try {
      let query = knex('notes')
        .where(function() {
          this.whereNull('note_embedding')
            .orWhere('embedding_updated_at', '<', knex.raw("created_at + interval '1 hour'"));
        });
      
      if (userKey) {
        query = query.where('user_key', userKey);
      }
      
      const notesToUpdate = await query.select('id', 'note');
      
      console.log(`Updating embeddings for ${notesToUpdate.length} notes`);
      
      for (const note of notesToUpdate) {
        if (note.note && note.note.trim()) {
          await this.updateNoteEmbedding(note.id, note.note);
          // Add small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
      
      return notesToUpdate.length;
    } catch (error) {
      console.error('Error in batch update:', error);
      return 0;
    }
  }
}

module.exports = VectorService;
