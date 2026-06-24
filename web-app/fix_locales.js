const fs = require('fs');
const path = require('path');

const locales = ['en', 'hi', 'ur'];

locales.forEach(loc => {
    const p = path.join(__dirname, 'messages', `${loc}.json`);
    if (fs.existsSync(p)) {
        let content = fs.readFileSync(p, 'utf8');
        content = content.replace(/"Sidebar":\s*\{/, '"Sidebar": {\n    "Heatmap": "Heatmap",');
        fs.writeFileSync(p, content);
    }
});

console.log('Added Heatmap to translations');
