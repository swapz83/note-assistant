exports.up = function(knex) {
  return knex.schema.createTable('user_integrations', function(table) {
    table.increments('id').primary();
    table.uuid('user_key').references('user_key').inTable('user');
    table.text('integration_type').notNullable(); // 'microsoft_todo', 'google_tasks', etc.
    table.text('access_token');
    table.text('refresh_token');
    table.timestamp('token_expires_at');
    table.json('integration_settings'); // Store additional settings like list IDs
    table.boolean('is_active').defaultTo(true);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    table.unique(['user_key', 'integration_type']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('user_integrations');
};
