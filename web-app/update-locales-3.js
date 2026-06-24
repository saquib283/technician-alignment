const fs = require('fs');
const path = require('path');

const locales = ['en', 'hi', 'ur'];
const additions = {
  en: {
    jobComplete: "Job Complete!",
    jobCompleteDesc: "Thank you for your service. The outlet manager has been notified.",
    amcCoverageApplied: "AMC Coverage Applied",
    amcCoverageDesc: "This job is covered under an active AMC contract. No additional billing or invoicing is required.",
    proceedToBilling: "Proceed to Final Billing",
    partiallyCompleted: "Partially Completed"
  },
  hi: {
    jobComplete: "काम पूरा हुआ!",
    jobCompleteDesc: "आपकी सेवा के लिए धन्यवाद। आउटलेट मैनेजर को सूचित कर दिया गया है।",
    amcCoverageApplied: "AMC कवरेज लागू",
    amcCoverageDesc: "यह काम सक्रिय AMC अनुबंध के अंतर्गत आता है। किसी अतिरिक्त बिलिंग या चालान की आवश्यकता नहीं है।",
    proceedToBilling: "अंतिम बिलिंग पर आगे बढ़ें",
    partiallyCompleted: "आंशिक रूप से पूर्ण"
  },
  ur: {
    jobComplete: "کام مکمل!",
    jobCompleteDesc: "آپ کی خدمت کا شکریہ۔ آؤٹ لیٹ مینیجر کو مطلع کر دیا گیا ہے۔",
    amcCoverageApplied: "AMC کوریج لاگو ہو گئی",
    amcCoverageDesc: "یہ کام ایک فعال AMC معاہدے کے تحت آتا ہے۔ کسی اضافی بلنگ یا انوائسنگ کی ضرورت نہیں ہے۔",
    proceedToBilling: "حتمی بلنگ پر آگے بڑھیں",
    partiallyCompleted: "جزوی طور پر مکمل"
  }
};

for (const loc of locales) {
  const filePath = path.join(__dirname, `messages/${loc}.json`);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  
  if (data.VendorPortal) {
    Object.assign(data.VendorPortal, additions[loc]);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  }
}
console.log("Locales updated with final static strings");
