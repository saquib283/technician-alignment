import fs from 'fs';
import path from 'path';
import { translateTextBatch } from '../lib/ai/translator';
import * as dotenv from 'dotenv';
dotenv.config();

const newDashboardKeys = {
  liveOverview: "Live Overview",
  activeVendors: "Active Vendors",
  vendorsEngaged: "Vendors engaged",
  pendingReviews: "Pending Reviews",
  awaitingYourFeedback: "Awaiting your feedback",
  upcomingScheduleTitle: "Upcoming Schedule",
  scheduledVisits: "Scheduled visits",
  workDoneBy: "Work Done By",
  satisfactionMetrics: "Satisfaction Metrics",
  satisfiedJobs: "Satisfied Jobs",
  unsatisfiedJobsText: "Unsatisfied Jobs",
  basedOnRatingsFor: "Based on ratings for",
  completedJobsLowercase: "completed jobs.",
  distinctJobTypes: "Distinct Job Types",
  recentJobsHistory: "Recent Jobs History",
  operationsSnapshot: "Operations Overview",
  unknownJobType: "Unknown Job Type"
};

const newTrackingKeys = {
  initializingRadar: "Initializing Fleet Radar...",
  liveFleetTracking: "Live Fleet Tracking",
  total: "Total",
  active: "Active",
  idle: "Idle",
  fullscreenMap: "Fullscreen Map",
  locatingFleet: "Locating fleet...",
  noTechniciansFound: "No technicians found.",
  onMission: "On Mission",
  standby: "Standby",
  viewTimeline: "View Timeline"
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
  en.Dashboard = { ...en.Dashboard, ...newDashboardKeys };
  en.Tracking = { ...en.Tracking, ...newTrackingKeys };
  
  fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

  // Translate to Hindi
  console.log('Translating to Hindi...');
  const hiDashboardTrans = await translateTextBatch(newDashboardKeys, 'hi');
  const hiTrackingTrans = await translateTextBatch(newTrackingKeys, 'hi');
  
  hi.Dashboard = { ...hi.Dashboard, ...hiDashboardTrans };
  hi.Tracking = { ...hi.Tracking, ...hiTrackingTrans };
  fs.writeFileSync(hiPath, JSON.stringify(hi, null, 2));

  // Translate to Urdu
  console.log('Translating to Urdu...');
  const urDashboardTrans = await translateTextBatch(newDashboardKeys, 'ur');
  const urTrackingTrans = await translateTextBatch(newTrackingKeys, 'ur');

  ur.Dashboard = { ...ur.Dashboard, ...urDashboardTrans };
  ur.Tracking = { ...ur.Tracking, ...urTrackingTrans };
  fs.writeFileSync(urPath, JSON.stringify(ur, null, 2));

  console.log('Done!');
}

run();
