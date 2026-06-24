const { Pool } = require('pg');
const crypto = require('crypto');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function main() {
  const client = await pool.connect();
  try {
    // Get an outlet
    const outletRes = await client.query('SELECT id FROM "Outlet" LIMIT 1');
    const outletId = outletRes.rows[0].id;

    // Get a job type
    const jobTypeRes = await client.query('SELECT id FROM "JobType" LIMIT 1');
    const jobTypeId = jobTypeRes.rows[0].id;

    // Get Batman
    const batmanRes = await client.query("SELECT id FROM \"User\" WHERE name LIKE '%Batman%' LIMIT 1");
    const batmanId = batmanRes.rows[0].id;

    // Get Google LLC
    const googleRes = await client.query("SELECT id FROM \"Vendor\" WHERE name LIKE '%Google%' LIMIT 1");
    const googleId = googleRes.rows[0].id;

    // Get admin user
    const adminRes = await client.query("SELECT id FROM \"User\" WHERE role = 'admin' LIMIT 1");
    const adminId = adminRes.rows[0].id;

    console.log({ outletId, jobTypeId, batmanId, googleId, adminId });

    const now = new Date();

    // 2 Internal Jobs (Batman)
    for (let i = 1; i <= 2; i++) {
      await client.query(`
        INSERT INTO "Job" (id, "outletId", "jobTypeId", "priority", "description", "isExternal", "technicianId", "createdBy", "state", "scheduledStart", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [crypto.randomUUID(), outletId, jobTypeId, i === 1 ? 'Urgent' : 'High', `Fix the bat-signal (Internal Job ${i})`, false, batmanId, adminId, 'Assigned', now, now, now]);
    }

    // 2 External Jobs (TBD)
    for (let i = 1; i <= 2; i++) {
      await client.query(`
        INSERT INTO "Job" (id, "outletId", "jobTypeId", "priority", "description", "isExternal", "createdBy", "state", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `, [crypto.randomUUID(), outletId, jobTypeId, i === 1 ? 'Medium' : 'Low', `General external maintenance (External Job ${i})`, true, adminId, 'Created', now, now]);
    }

    // 2 Vendor Jobs (Google LLC)
    for (let i = 1; i <= 2; i++) {
      await client.query(`
        INSERT INTO "Job" (id, "outletId", "jobTypeId", "priority", "description", "isExternal", "vendorId", "createdBy", "state", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [crypto.randomUUID(), outletId, jobTypeId, i === 1 ? 'Urgent' : 'Medium', `Server rack inspection by Google (Vendor Job ${i})`, false, googleId, adminId, 'Created', now, now]);
    }

    console.log("Inserted 6 jobs successfully.");
  } finally {
    client.release();
    pool.end();
  }
}

main().catch(console.error);
