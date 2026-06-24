const fs = require('fs');
const path = require('path');

const files = ['en.json', 'hi.json', 'ur.json'];
const basePath = path.join(__dirname, 'messages');

files.forEach(f => {
    const p = path.join(basePath, f);
    let txt = fs.readFileSync(p, 'utf8');
    txt = txt.replace(/â‰¤/g, '≤')
             .replace(/â€“/g, '–')
             .replace(/â€”/g, '—')
             .replace(/â€¢/g, '•'); // Just in case
    fs.writeFileSync(p, txt, 'utf8');
    console.log('Fixed', f);
});
