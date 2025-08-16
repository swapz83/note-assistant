exports.up = function(knex) {
  return knex.schema.table('notes', function(table) {
    // Add vector column for note embeddings (1536 dimensions for OpenAI ada-002)
    table.specificType('note_embedding', 'vector(1536)');
    // Add text column for processed/cleaned note content for embedding
    table.text('note_content_processed');
    // Add timestamp for when embedding was last updated
    table.timestamp('embedding_updated_at');
  });
};

exports.down = function(knex) {
  return knex.schema.table('notes', function(table) {
    table.dropColumn('note_embedding');
    table.dropColumn('note_content_processed');
    table.dropColumn('embedding_updated_at');
  });
};
