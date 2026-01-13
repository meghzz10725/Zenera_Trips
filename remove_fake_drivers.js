const fs = require('fs');
const path = require('path');

// Read the contacts.json file
const contactsPath = path.join(__dirname, 'data', 'contacts.json');
const contacts = JSON.parse(fs.readFileSync(contactsPath, 'utf8'));

// Fake driver emails to remove
const fakeDriverEmails = [
    'driver1@travelix.com',
    'driver2@travelix.com',
    'driver3@travelix.com',
    'driver4@travelix.com',
    'driver5@travelix.com',
    'driver6@travelix.com',
    'driver7@travelix.com',
    'driver8@travelix.com',
    'driver9@travelix.com',
    'driver10@travelix.com'
];

// Filter out contacts with fake driver emails
const originalCount = contacts.length;
const filteredContacts = contacts.filter(contact => !fakeDriverEmails.includes(contact.email));
const removedCount = originalCount - filteredContacts.length;

// Write the filtered contacts back to the file
fs.writeFileSync(contactsPath, JSON.stringify(filteredContacts, null, 2), 'utf8');

console.log(`✅ Successfully removed ${removedCount} entries with fake driver emails.`);
console.log(`📊 Original entries: ${originalCount}`);
console.log(`📊 Remaining entries: ${filteredContacts.length}`);
