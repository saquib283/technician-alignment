const { Client } = require('pg');

async function main() {
  const client = new Client({
    connectionString: "postgresql://postgres:rehan283@localhost:5432/mystery_rooms?schema=public",
  });
  await client.connect();
  const res = await client.query('SELECT id, email, role FROM "User" LIMIT 1');
  console.log(res.rows[0]);
  await client.end();
}

main();
