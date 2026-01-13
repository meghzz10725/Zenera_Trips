const fs = require('fs');

let content = fs.readFileSync('profile.html', 'utf8');

// Find and replace the backend response handling to filter out cancelled bookings
const oldBookingsSection = `    if (bookingsResponse.ok) {
      const bookingsData = await bookingsResponse.json();
      bookings = bookingsData.bookings || [];
    }
    
    if (ridesResponse.ok) {
      const ridesData = await ridesResponse.json();
      rides = ridesData.rides || [];
    }`;

const newBookingsSection = `    if (bookingsResponse.ok) {
      const bookingsData = await bookingsResponse.json();
      // Filter out cancelled bookings - only show pending and confirmed
      bookings = (bookingsData.bookings || []).filter(b => b.status !== 'cancelled');
    }
    
    if (ridesResponse.ok) {
      const ridesData = await ridesResponse.json();
      // Filter out cancelled rides - only show pending and accepted
      rides = (ridesData.rides || []).filter(r => r.status !== 'cancelled');
    }`;

content = content.replace(oldBookingsSection, newBookingsSection);

fs.writeFileSync('profile.html', content, 'utf8');

console.log('✅ Updated to hide cancelled bookings!');
console.log('   Cancelled bookings will be removed from display after cancellation');
