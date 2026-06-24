/* eslint-disable */
const fs = require('fs');
const path = require('path');

const locales = ['en', 'hi', 'ur'];

locales.forEach(locale => {
  const filePath = path.join(__dirname, 'messages', `${locale}.json`);
  let content = fs.readFileSync(filePath, 'utf8');
  let data = JSON.parse(content);
  
  if (!data['Vendors']) {
    data['Vendors'] = {
      title: locale === 'hi' ? 'विक्रेता' : locale === 'ur' ? 'وینڈرز' : 'Vendors',
      description: locale === 'hi' ? 'बाहरी विक्रेता संगठनों का प्रबंधन करें जो तकनीशियन और एएमसी अनुबंध प्रदान करते हैं।' : 
                   locale === 'ur' ? 'بیرونی وینڈر تنظیموں کا نظم کریں جو ٹیکنیشن اور اے ایم سی معاہدے فراہم کرتی ہیں۔' : 
                   'Manage external vendor organizations that provide technicians and AMC contracts.'
    };
  }

  // Clean up any weird AMC things that were added
  if (data['ForgotPassword'] && data['ForgotPassword']['usedServices']) {
    delete data['ForgotPassword']['usedServices'];
    delete data['ForgotPassword']['usedServicesPlaceholder'];
    delete data['ForgotPassword']['creating'];
    delete data['ForgotPassword']['confirmAndCreate'];
    delete data['ForgotPassword']['optOutAndPay'];
    delete data['ForgotPassword']['billInvoices'];
  }
  
  if (data['AMC'] && data['AMC']['usedServicesPlaceholder']) {
    delete data['AMC']['usedServicesPlaceholder'];
    delete data['AMC']['creating'];
    delete data['AMC']['confirmAndCreate'];
    delete data['AMC']['optOutAndPay'];
    delete data['AMC']['billInvoices'];
  }

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
});
console.log('JSON files patched successfully!');
