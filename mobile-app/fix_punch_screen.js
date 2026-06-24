const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'lib/screens/punch_screen.dart');
let content = fs.readFileSync(file, 'utf8');

// Replace assignments of _faceDetected and _verificationDistance
content = content.replace(/_faceDetected\s*=\s*[^;]+;/g, '// _faceDetected assignment removed');
content = content.replace(/_verificationDistance\s*=\s*[^;]+;/g, '// _verificationDistance assignment removed');

fs.writeFileSync(file, content);
console.log('Fixed punch_screen.dart');
