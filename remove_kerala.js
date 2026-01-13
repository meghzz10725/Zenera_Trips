const fs = require('fs');
const path = require('path');
const p = path.join('c:\\Users\\Meghana\\OneDrive\\Desktop\\travelix-master1 - Copy\\data\\listings.json');

try {
    const listings = JSON.parse(fs.readFileSync(p, 'utf8'));
    const initialCount = listings.length;

    // Remove tour with ID 3 (Kerala Backwaters)
    const clean = listings.filter(l => l.id !== 3);

    fs.writeFileSync(p, JSON.stringify(clean, null, 2));
    console.log(`Removed ${initialCount - clean.length} tour(s).`);
} catch (e) {
    console.error("Error removing tour:", e);
}
