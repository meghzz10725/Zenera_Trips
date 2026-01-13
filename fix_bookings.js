const Database = require('better-sqlite3');
const db = new Database('./database/travelix.db');

console.log('🔧 Linking existing bookings to user account...\n');

// Find the user by email
const user = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get('meghanar23aids@rnsit.ac.in');

if (!user) {
    console.error('❌ User not found!');
    process.exit(1);
}

console.log(`✅ Found user: ${user.name} (ID: ${user.id})\n`);

// Update all bookings with this email to link to the user
const result = db.prepare(`
    UPDATE bookings 
    SET user_id = ? 
    WHERE email = ? AND user_id IS NULL
`).run(user.id, user.email);

console.log(`✅ Updated ${result.changes} booking(s) to link to user ID ${user.id}\n`);

// Verify the update
const bookings = db.prepare('SELECT id, user_id, listing_title, created_at FROM bookings WHERE user_id = ?').all(user.id);
console.log('📋 Your bookings now:');
console.table(bookings);

db.close();
console.log('\n✅ Done! Refresh your profile page to see your bookings!');
