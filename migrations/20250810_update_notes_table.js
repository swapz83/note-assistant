exports.up = function(knex) {
  return knex.schema.table('notes', function(table) {
    table.uuid('user_key').references('user_key').inTable('user');
    table.text('note_name');
    table.integer('note_version');
  });
};

exports.down = function(knex) {
  return knex.schema.table('notes', function(table) {
    table.dropColumn('user_key');
    table.dropColumn('note_name');
    table.dropColumn('note_version');
  });
};
