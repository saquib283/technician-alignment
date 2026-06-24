const fs = require('fs');
const path = require('path');

const locales = ['en', 'hi', 'ur'];
const additions = {
  en: {
    startWork: "Start Work",
    enterOtp: "Enter Completion OTP"
  },
  hi: {
    startWork: "काम शुरू करें",
    enterOtp: "समाप्ति OTP दर्ज करें"
  },
  ur: {
    startWork: "کام شروع کریں",
    enterOtp: "تکمیلی OTP درج کریں"
  }
};

for (const loc of locales) {
  const filePath = path.join(__dirname, `messages/${loc}.json`);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  
  if (data.VendorPortal) {
    data.VendorPortal.startWork = additions[loc].startWork;
    data.VendorPortal.enterOtp = additions[loc].enterOtp;
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  }
}
console.log("Locales updated with startWork and enterOtp");
