const fs = require('fs');

let content = fs.readFileSync('profile.html', 'utf8');

// Replace with exact text including line breaks
content = content.replace(
    `                if (bookingsResponse.ok) {\r\n                    const bookingsData = await bookingsResponse.json();\r\n                    bookings = bookingsData.bookings || [];\r\n                }`,
    `                if (bookingsResponse.ok) {\r\n                    const bookingsData = await bookingsResponse.json();\r\n                    // Filter out cancelled bookings\r\n                    bookings = (bookingsData.bookings || []).filter(b => b.status !== 'cancelled');\r\n                }`
);

content = content.replace(
    `                if (ridesResponse.ok) {\r\n                    const ridesData = await ridesResponse.json();\r\n                    rides = ridesData.rides || [];\r\n                }`,
    `                if (ridesResponse.ok) {\r\n                    const ridesData = await ridesResponse.json();\r\n                    // Filter out cancelled rides\r\n                    rides = (ridesData.rides || []).filter(r => r.status !== 'cancelled');\r\n                }`
);

fs.writeFileSync('profile.html', content, 'utf8');

console.log('✅ Added filters to hide cancelled bookings!');
