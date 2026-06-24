import fs from 'fs';
import path from 'path';
import { translateTextBatch } from '../lib/ai/translator';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
  const newKeys = {
    "provideDetailedReason": "Please provide a detailed reason and photographic proof explaining why this task cannot be completed.",
    "reasonExample": "e.g. Required parts are unavailable, or the customer refused this specific service...",
    "retakePhoto": "Retake Photo"
  };

  const messagesDir = path.join(process.cwd(), 'messages');
  
  const enPath = path.join(messagesDir, 'en.json');
  const hiPath = path.join(messagesDir, 'hi.json');
  const urPath = path.join(messagesDir, 'ur.json');

  const en = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
  const hi = JSON.parse(fs.readFileSync(hiPath, 'utf-8'));
  const ur = JSON.parse(fs.readFileSync(urPath, 'utf-8'));

  if (!en.VendorPortal) en.VendorPortal = {};
  if (!hi.VendorPortal) hi.VendorPortal = {};
  if (!ur.VendorPortal) ur.VendorPortal = {};

  en.VendorPortal = { ...en.VendorPortal, ...newKeys };
  fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

  console.log('Translating to Hindi...');
  const hiTrans = await translateTextBatch(newKeys, 'hi');
  hi.VendorPortal = { ...hi.VendorPortal, ...hiTrans };
  fs.writeFileSync(hiPath, JSON.stringify(hi, null, 2));

  console.log('Translating to Urdu...');
  const urTrans = await translateTextBatch(newKeys, 'ur');
  ur.VendorPortal = { ...ur.VendorPortal, ...urTrans };
  fs.writeFileSync(urPath, JSON.stringify(ur, null, 2));

  console.log('Done!');
}

run();
