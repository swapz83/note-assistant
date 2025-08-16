exports.up = function(knex) {
  return knex.schema.createTable('user', function(table) {
    table.uuid('user_key').primary();
    table.text('user_email').unique().notNullable();
    table.text('password');
    table.timestamp('created_on').defaultTo(knex.fn.now());
    table.text('status').defaultTo('active');
    table.text('auth_provider').defaultTo('local');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('user');
};
