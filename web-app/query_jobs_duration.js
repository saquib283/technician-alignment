const { Client } = require('pg');
async function main() {
  const client = new Client({
    connectionString: "postgresql://postgres:rehan283@localhost:5432/mystery_rooms?schema=public",
  });
  await client.connect();
  const res = await client.query('SELECT id, state, "actualDuration" FROM "Job" WHERE state = \'Completed\'');
  console.log(res.rows);
  await client.end();
}
main();
