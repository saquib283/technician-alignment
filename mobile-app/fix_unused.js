const fs = require('fs');
const path = require('path');

function replaceFile(file, regex, replacement) {
    const fullPath = path.join(__dirname, file);
    let content = fs.readFileSync(fullPath, 'utf8');
    content = content.replace(regex, replacement);
    fs.writeFileSync(fullPath, content);
    console.log('Fixed', file);
}

replaceFile('lib/screens/face_enrollment_screen.dart', /Face\? _detectedFace;\n/g, '');
replaceFile('lib/screens/face_enrollment_screen.dart', /final colorScheme = Theme\.of\(context\)\.colorScheme;\n/g, '');
replaceFile('lib/screens/messages_screen.dart', /final colorScheme = Theme\.of\(context\)\.colorScheme;\n/g, '');
replaceFile('lib/screens/punch_screen.dart', /bool _faceDetected = false;\n/g, '');
replaceFile('lib/screens/punch_screen.dart', /double _verificationDistance = 0\.0;\n/g, '');
replaceFile('lib/widgets/ai_translated_text.dart', /bool _isLoading = false;\n/g, '');
