exports.up = function(knex) {
  return knex.schema.createTable('action_items', function(table) {
    table.increments('id').primary();
    table.uuid('user_key').references('user_key').inTable('user');
    table.integer('note_id').references('id').inTable('notes').onDelete('CASCADE');
    table.text('action_text').notNullable();
    table.text('extracted_context'); // Context from the note where action was found
    table.boolean('is_explicit').defaultTo(false); // Was it marked with ACTION or auto-detected
    table.boolean('is_completed').defaultTo(false);
    table.text('microsoft_todo_id'); // ID from Microsoft To-Do
    table.text('status').defaultTo('pending'); // pending, synced, completed, failed
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('completed_at');
    table.timestamp('synced_at'); // When it was last synced with Microsoft To-Do
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('action_items');
};
