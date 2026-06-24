require('dotenv').config();
const jwt = require('jsonwebtoken');

const token = jwt.sign(
  { id: 'cmqaj6sbb0004gouutvar25wf', role: 'TECHNICIAN' },
  process.env.NEXTAUTH_SECRET || 'change-me-in-production',
  { expiresIn: '30d' }
);

async function run() {
    console.log("Token:", token);
    
    console.log("Testing /api/mobile/jobs...");
    const res1 = await fetch('http://localhost:3000/api/mobile/jobs', {
        headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Status Jobs:", res1.status);
    const body1 = await res1.text();
    console.log("Body Jobs:", body1.substring(0, 200));

    console.log("\nTesting /api/mobile/profile/stats...");
    const res2 = await fetch('http://localhost:3000/api/mobile/profile/stats', {
        headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Status Stats:", res2.status);
    const body2 = await res2.text();
    console.log("Body Stats:", body2.substring(0, 200));
}

run();
