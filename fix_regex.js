const fs = require('fs');

const content = fs.readFileSync('profile.html', 'utf8');

// Use regex to find and replace more reliably
let updated = content.replace(
    /bookings = bookingsData\.bookings \|\| \[\];/g,
    "bookings = (bookingsData.bookings || []).filter(b => b.status !== 'cancelled');"
);

updated = updated.replace(
    /rides = ridesData\.rides \|\| \[\];/g,
    "rides = (ridesData.rides || []).filter(r => r.status !== 'cancelled');"
);

fs.writeFileSync('profile.html', updated, 'utf8');

console.log('✅ Filters added using regex!');
