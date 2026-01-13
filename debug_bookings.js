const Database = require('better-sqlite3');
const db = new Database('./database/travelix.db');

console.log('\n=== RECENT BOOKINGS ===');
const bookings = db.prepare('SELECT id, user_id, listing_title, name, email, created_at FROM bookings ORDER BY created_at DESC LIMIT 5').all();
console.log(bookings);

console.log('\n=== USERS ===');
const users = db.prepare('SELECT id, name, email FROM users').all();
console.log(users);

console.log('\n=== BOOKINGS WITH USER_ID ===');
const userBookings = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE user_id IS NOT NULL').get();
console.log(`Bookings with user_id: ${userBookings.count}`);

console.log('\n=== BOOKINGS WITHOUT USER_ID ===');
const guestBookings = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE user_id IS NULL').get();
console.log(`Guest bookings: ${guestBookings.count}`);

db.close();
