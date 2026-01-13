const fs = require('fs');

// Read file line by line
const lines = fs.readFileSync('profile.html', 'utf8').split('\n');

// Process each line
for (let i = 0; i < lines.length; i++) {
    // Check for the tour bookings line
    if (lines[i].includes('bookings = bookingsData.bookings || [];')) {
        console.log(`Found bookings line at ${i + 1}`);
        lines[i] = lines[i].replace(
            'bookings = bookingsData.bookings || [];',
            "bookings = (bookingsData.bookings || []).filter(b => b.status !== 'cancelled');"
        );
    }

    // Check for the rides line
    if (lines[i].includes('rides = ridesData.rides || [];')) {
        console.log(`Found rides line at ${i + 1}`);
        lines[i] = lines[i].replace(
            'rides = ridesData.rides || [];',
            "rides = (ridesData.rides || []).filter(r => r.status !== 'cancelled');"
        );
    }
}

// Write back
fs.writeFileSync('profile.html', lines.join('\n'), 'utf8');

console.log('\n✅ DONE! Cancelled bookings will now be hidden from the list.');
