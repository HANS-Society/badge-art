// The twelve badges in their order (SPEC.md section 2), and the level and residency icons with their words (section
// 3). The gallery is built from these. No task changes this file (SPEC.md B1).
export const badges = [
  { id: 'first-task', name: 'First task', line: 'Had a first task accepted', tiers: false },
  { id: 'first-bug', name: 'First bug', line: 'Found a first confirmed bug', tiers: false },
  { id: 'top-marks', name: 'Top marks', line: 'Built in a competition graded 97 or more', tiers: true },
  { id: 'builder', name: 'Builder', line: '10, 50 and 100 tasks accepted', tiers: true },
  { id: 'bug-hunter', name: 'Bug hunter', line: '5, 25 and 100 confirmed bugs', tiers: true },
  { id: 'all-rounder', name: 'All-rounder', line: 'Built, attacked and verified', tiers: false },
  { id: 'guardian', name: 'Guardian', line: 'Sent a confirmed security report', tiers: true },
  { id: 'on-a-roll', name: 'On a roll', line: 'Contributed 7, 30 and 100 days in a row', tiers: true },
  { id: 'pioneer', name: 'Pioneer', line: 'One of the first 100 to have a task accepted', tiers: false },
  { id: 'factory-top-3', name: 'Factory top 3', line: 'Top 3 on the Factory leaderboard', tiers: true },
  { id: 'society-top-3', name: 'Society top 3', line: 'Top 3 on the HANS Society leaderboard', tiers: true },
  { id: 'hub-voice', name: 'Hub voice', line: 'Top 3 voice in the Hub and the clubs', tiers: true },
];

export const levels = [
  { id: 'level-0', name: 'Level 0' },
  { id: 'level-1', name: 'Level 1' },
  { id: 'level-2', name: 'Level 2' },
  { id: 'level-3', name: 'Level 3' },
];

export const residencies = [
  { id: 'visitor', name: 'Visitor' },
  { id: 'temp', name: 'Temp Resident' },
  { id: 'permanent', name: 'Permanent Resident' },
  { id: 'citizen', name: 'Citizen' },
  { id: 'founder', name: 'Founder' },
];
