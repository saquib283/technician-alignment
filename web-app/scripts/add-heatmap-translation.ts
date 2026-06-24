import fs from 'fs';
import path from 'path';
import { translateTextBatch } from '../lib/ai/translator';
import * as dotenv from 'dotenv';
dotenv.config();

const newSidebarKeys = {
  "Heatmap": "Heatmap"
};

async function run() {
  const newHeatmapKeys = {
    "title": "Location Heatmap",
    "subtitle": "Analyze technician tracking density and dead zones across the region.",
    "last7Days": "Last 7 Days",
    "last14Days": "Last 14 Days",
    "last30Days": "Last 30 Days",
    "last90Days": "Last 90 Days",
    "allTechnicians": "All Technicians",
    "allPings": "All Pings",
    "deadZones": "Dead Zones Only",
    "crunchingData": "Crunching coordinate data...",
    "densityLegend": "Density Legend",
    "low": "Low",
    "high": "High",
    "showingPoints": "Showing {count} data points"
  };

  const messagesDir = path.join(process.cwd(), 'messages');
  
  // Read existing files
  const enPath = path.join(messagesDir, 'en.json');
  const hiPath = path.join(messagesDir, 'hi.json');
  const urPath = path.join(messagesDir, 'ur.json');

  const en = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
  const hi = JSON.parse(fs.readFileSync(hiPath, 'utf-8'));
  const ur = JSON.parse(fs.readFileSync(urPath, 'utf-8'));

  // Update English
  en.HeatmapPage = { ...en.HeatmapPage, ...newHeatmapKeys };
  
  fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

  // Translate to Hindi
  console.log('Translating to Hindi...');
  const hiTrans = await translateTextBatch(newHeatmapKeys, 'hi');
  
  hi.HeatmapPage = { ...hi.HeatmapPage, ...hiTrans };
  fs.writeFileSync(hiPath, JSON.stringify(hi, null, 2));

  // Translate to Urdu
  console.log('Translating to Urdu...');
  const urTrans = await translateTextBatch(newHeatmapKeys, 'ur');

  ur.HeatmapPage = { ...ur.HeatmapPage, ...urTrans };
  fs.writeFileSync(urPath, JSON.stringify(ur, null, 2));

  console.log('Done!');
}

run();
