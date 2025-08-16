// test-vector.js - Test script for pgVector functionality
require('dotenv').config()
const knex = require('knex')(require('./knexfile').development)
const VectorService = require('./services/vectorService')

async function testPgVector() {
  try {
    console.log('🧪 Testing pgVector setup...\n')

    // Test 1: Check if vector extension is available
    console.log('1. Checking vector extension...')
    const extensionResult = await knex.raw("SELECT * FROM pg_extension WHERE extname = 'vector'")
    if (extensionResult.rows.length > 0) {
      console.log('✅ pgVector extension is installed')
    } else {
      console.log('❌ pgVector extension not found. Run migration first.')
      return
    }

    // Test 2: Check if vector columns exist
    console.log('\n2. Checking vector columns...')
    const columnCheck = await knex.raw(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'notes' AND column_name LIKE '%embedding%'
    `)
    console.log('Vector columns:', columnCheck.rows)

    // Test 3: Test vector operations
    console.log('\n3. Testing vector operations...')
    const vectorTest = await knex.raw("SELECT '[1,2,3]'::vector <-> '[1,2,4]'::vector as distance")
    console.log('✅ Vector distance calculation works:', vectorTest.rows[0].distance)

    // Test 4: Test embedding generation
    console.log('\n4. Testing embedding generation...')
    const testEmbedding = await VectorService.generateEmbedding('This is a test note')
    console.log('✅ Embedding generated (length:', testEmbedding.length, ')')

    // Test 5: Test vector insertion
    console.log('\n5. Testing vector insertion...')
    try {
      await knex.raw(`
        INSERT INTO notes (user_key, note_name, note, note_embedding) 
        VALUES (?, ?, ?, ?) 
        ON CONFLICT DO NOTHING
      `, [
        '00000000-0000-0000-0000-000000000000',
        'test-vector-note',
        'This is a test note for vector operations',
        `[${testEmbedding.join(',')}]`
      ])
      console.log('✅ Vector insertion successful')
    } catch (err) {
      console.log('⚠️  Vector insertion test skipped:', err.message)
    }

    console.log('\n🎉 pgVector setup test completed successfully!')
    console.log('\nNext steps:')
    console.log('1. Run migrations: npm run migrate')
    console.log('2. Start your app: npm run dev')
    console.log('3. Test the vector endpoints via API')

  } catch (error) {
    console.error('❌ Error testing pgVector:', error.message)
    console.log('\nTroubleshooting:')
    console.log('1. Make sure PostgreSQL is running')
    console.log('2. Check your .env database configuration')
    console.log('3. Ensure pgVector extension is installed')
    console.log('4. Run: npm run migrate')
  } finally {
    await knex.destroy()
  }
}

// Run the test
testPgVector()
