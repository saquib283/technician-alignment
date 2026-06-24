const fs = require('fs');
const path = require('path');
const https = require('https');

const modelsDir = path.join(__dirname, 'public', 'models');
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
}

const baseUrl = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/';
const files = [
  'ssd_mobilenet_v1_model-weights_manifest.json',
  'ssd_mobilenet_v1_model.weights.bin',
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model.weights.bin',
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model.weights.bin',
];

async function downloadFiles() {
  for (const file of files) {
    const filePath = path.join(modelsDir, file);
    if (fs.existsSync(filePath)) {
      console.log(`Skipping ${file}, already exists.`);
      continue;
    }
    console.log(`Downloading ${file}...`);
    await new Promise((resolve, reject) => {
      const fileStream = fs.createWriteStream(filePath);
      https.get(baseUrl + file, (response) => {
        if (response.statusCode !== 200) {
          reject(new Error(`Failed to get '${baseUrl + file}' (${response.statusCode})`));
          return;
        }
        response.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close(resolve);
        });
      }).on('error', (err) => {
        fs.unlink(filePath, () => reject(err));
      });
    });
  }
  console.log('All models downloaded successfully!');
}

downloadFiles().catch(console.error);
