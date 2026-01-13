const db = require('better-sqlite3')('database/travelix.db');

// Test what the API should return
const userId = 2;

const rides = db.prepare(`
  SELECT id, pickup, drop_location as drop, start_date, end_date, vehicle_type, passengers, status, created_at, accepted_at
  FROM ride_requests
  WHERE user_id = ?
  ORDER BY created_at DESC
`).all(userId);

console.log('=== RIDES FOR USER 2 ===');
console.log('Total rides:', rides.length);
console.table(rides);

db.close();
