const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres:rehan283@localhost:5432/mystery_rooms?schema=public'
});
pool.query('SELECT j.id, j."vendorId", v.name as vendor_name FROM "OnboardToken" t JOIN "Job" j ON t."jobId" = j.id LEFT JOIN "Vendor" v ON j."vendorId" = v.id WHERE t.token = \'cmqanrc850007bguut1thzbo2\'')
  .then(r => console.log(r.rows))
  .catch(console.error)
  .finally(() => pool.end());
