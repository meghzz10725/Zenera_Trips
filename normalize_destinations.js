const fs = require('fs');
const path = require('path');

const listingsPath = path.join(__dirname, 'data', 'listings.json');
const listings = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));

// Normalization rules (same as server.js)
const rules = {
    'goa beach': 'Goa',
    'goa': 'Goa',
    'nandi hills': 'Nandi Hills',
    'nandi': 'Nandi Hills',
    'bangalore': 'Bangalore',
    'blore': 'Bangalore',
    'mysore': 'Mysore',
    'coorg': 'Coorg',
    'kashmir': 'Kashmir'
};

let changedCount = 0;

listings.forEach(tour => {
    const original = tour.destination;
    const normalized = rules[original.toLowerCase().trim()] || original.trim();

    if (original !== normalized) {
        console.log(`✏️ Changed: "${original}" → "${normalized}"`);
        tour.destination = normalized;
        tour.location = normalized; // Also update location field
        changedCount++;
    }
});

fs.writeFileSync(listingsPath, JSON.stringify(listings, null, 2));
console.log(`\n✅ Normalized ${changedCount} destinations in listings.json`);
