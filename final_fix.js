const fs = require('fs');
const path = require('path');
const p = path.join('c:\\Users\\Meghana\\OneDrive\\Desktop\\travelix-master1 - Copy\\data\\listings.json');

try {
    const tours = JSON.parse(fs.readFileSync(p, 'utf8'));

    tours.forEach(t => {
        const title = (t.title || "").toLowerCase();
        const dest = (t.destination || "").toLowerCase();
        const fullText = title + " " + dest;

        if (fullText.includes('mysore') || fullText.includes('palace')) {
            t.image = 'images/mysore_palace.jpg';
            t.gallery = ['images/mysore_palace.jpg'];
        } else if (fullText.includes('coorg') || fullText.includes('ooty') || fullText.includes('western') || fullText.includes('ghats')) {
            t.image = 'images/western_ghats.jpg';
            t.gallery = ['images/western_ghats.jpg'];
        } else if (fullText.includes('nandi') || fullText.includes('hill') || fullText.includes('mountain')) {
            t.image = 'images/nandi_hills.png';
            t.gallery = ['images/nandi_hills.png'];
        } else if (fullText.includes('bangalore') || fullText.includes('blore') || fullText.includes('city') || fullText.includes('urban') || fullText.includes('metro')) {
            t.image = 'images/city_landscape.png';
            t.gallery = ['images/city_landscape.png'];
        } else if (fullText.includes('goa') || fullText.includes('beach')) {
            t.image = 'images/listing_9.jpg';
            t.gallery = ['images/listing_9.jpg'];
        }
    });

    fs.writeFileSync(p, JSON.stringify(tours, null, 2));
    console.log('Final fix applied to ' + tours.length + ' entries with NEW CUSTOM IMAGES.');
} catch (e) {
    console.error("Error fixing images:", e);
}
