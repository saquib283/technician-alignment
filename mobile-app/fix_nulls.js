const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'lib/screens/checklist_screen.dart');
let content = fs.readFileSync(filePath, 'utf8');

// Use regex to remove ?? '...' or ?? "..." after AppLocalizations
content = content.replace(/(AppLocalizations\.of\(context\)!\.[a-zA-Z0-9_]+)\s*\?\?\s*('[^']*'|"[^"]*")/g, '$1');

fs.writeFileSync(filePath, content);
console.log('Fixed checklist_screen.dart');
