const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, 'database', 'travelix.db');
const db = new Database(dbPath);
const ride = db.prepare('SELECT * FROM ride_requests WHERE id = 24').get();
console.log(JSON.stringify(ride, null, 2));
db.close();
