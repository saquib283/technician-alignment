const fs = require('fs');
const jwt = require('jsonwebtoken');

async function main() {
  const envText = fs.readFileSync('.env', 'utf-8');
  const secretMatch = envText.match(/^NEXTAUTH_SECRET=(.+)$/m);
  const secret = secretMatch ? secretMatch[1] : 'fallback-secret-for-development';
  
  const token = jwt.sign({
    id: 'cmqeuj06q000m1suu1bt79h3u',
    email: 'ext_0987654321@technician.local',
    role: 'external_technician',
    name: 'Technician',
  }, secret, { expiresIn: '1h' });

  const res = await fetch('http://localhost:3000/api/mobile/messages/conversations', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const text = await res.text();
  console.log('STATUS:', res.status);
  console.log('BODY:', text);
}

main();
