const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function main() {
  const client = await pool.connect();
  try {
    const res = await client.query(`
      DELETE FROM "Job" 
      WHERE description LIKE 'Fix the bat-signal%'
         OR description LIKE 'General external maintenance%'
         OR description LIKE 'Server rack inspection by Google%'
    `);
    
    console.log(`Deleted ${res.rowCount} test jobs successfully.`);
  } catch (error) {
    console.error("Error deleting jobs:", error);
  } finally {
    client.release();
    pool.end();
  }
}

main();
