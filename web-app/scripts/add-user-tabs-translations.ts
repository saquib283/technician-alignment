import fs from 'fs';
import path from 'path';
import { translateTextBatch } from '../lib/ai/translator';
import * as dotenv from 'dotenv';
dotenv.config();

const newUsersKeys = {
  internalTeamTab: "Internal Team",
  externalTechniciansTab: "External Technicians"
};

async function run() {
  const messagesDir = path.join(process.cwd(), 'messages');
  
  // Read existing files
  const enPath = path.join(messagesDir, 'en.json');
  const hiPath = path.join(messagesDir, 'hi.json');
  const urPath = path.join(messagesDir, 'ur.json');

  const en = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
  const hi = JSON.parse(fs.readFileSync(hiPath, 'utf-8'));
  const ur = JSON.parse(fs.readFileSync(urPath, 'utf-8'));

  // Update English
  en.Users = { ...en.Users, ...newUsersKeys };
  
  fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

  // Translate to Hindi
  console.log('Translating to Hindi...');
  const hiUsersTrans = await translateTextBatch(newUsersKeys, 'hi');
  
  hi.Users = { ...hi.Users, ...hiUsersTrans };
  fs.writeFileSync(hiPath, JSON.stringify(hi, null, 2));

  // Translate to Urdu
  console.log('Translating to Urdu...');
  const urUsersTrans = await translateTextBatch(newUsersKeys, 'ur');

  ur.Users = { ...ur.Users, ...urUsersTrans };
  fs.writeFileSync(urPath, JSON.stringify(ur, null, 2));

  console.log('Done!');
}

run();
