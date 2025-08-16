exports.up = function(knex) {
  return knex.schema.createTable('notes', function(table) {
    table.increments('id').primary();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.text('body', 'longtext');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('notes');
};
