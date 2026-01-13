const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Database file path
const dbPath = path.join(__dirname, 'travelix.db');

let db = null;

/**
 * Initialize the database connection and create tables
 */
function initDatabase() {
  try {
    // Create database directory if it doesn't exist
    if (!fs.existsSync(__dirname)) {
      fs.mkdirSync(__dirname, { recursive: true });
    }

    // Open database connection
    db = new Database(dbPath, { verbose: console.log });
    
    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Execute schema (create tables)
    db.exec(schema);
    
    console.log('✅ Database initialized successfully');
    
    // Create default admin user if none exists
    createDefaultAdmin();
    
    return db;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

/**
 * Get database connection
 */
function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Create default admin user if none exists
 */
function createDefaultAdmin() {
  try {
    const bcrypt = require('bcrypt');
    
    // Check if admin exists
    const adminExists = db.prepare('SELECT id FROM users WHERE role = ? LIMIT 1').get('admin');
    
    if (!adminExists) {
      // Create default admin
      const defaultPassword = 'admin123'; // User should change this!
      const passwordHash = bcrypt.hashSync(defaultPassword, 10);
      
      const stmt = db.prepare(`
        INSERT INTO users (name, email, password_hash, role, phone)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      stmt.run('Admin User', 'admin@travelix.com', passwordHash, 'admin', '+1234567890');
      
      console.log('✅ Default admin created:');
      console.log('   Email: admin@travelix.com');
      console.log('   Password: admin123');
      console.log('   ⚠️  Please change this password after first login!');
    }
  } catch (error) {
    console.error('Failed to create default admin:', error);
  }
}

/**
 * Helper function to run a query
 */
function query(sql, params = []) {
  const db = getDb();
  return db.prepare(sql).all(params);
}

/**
 * Helper function to run a single row query
 */
function queryOne(sql, params = []) {
  const db = getDb();
  return db.prepare(sql).get(params);
}

/**
 * Helper function to run an insert/update/delete
 */
function run(sql, params = []) {
  const db = getDb();
  return db.prepare(sql).run(params);
}

/**
 * Migrate existing JSON data to SQL database
 */
function migrateJsonToSql() {
  console.log('🔄 Starting JSON to SQL migration...');
  
  const dataDir = path.join(__dirname, '..', 'data');
  const db = getDb();
  
  try {
    // Helper to read JSON file
    const readJson = (file) => {
      try {
        const filePath = path.join(dataDir, file);
        if (fs.existsSync(filePath)) {
          return JSON.parse(fs.readFileSync(filePath, 'utf8'));
        }
        return [];
      } catch (e) {
        console.warn(`Could not read ${file}:`, e.message);
        return [];
      }
    };
    
    // Migrate bookings
    const bookings = readJson('bookings.json');
    if (bookings.length > 0) {
      const stmt = db.prepare(`
        INSERT INTO bookings 
        (listing_id, listing_title, date_range, name, email, phone, adults, children, notes, status, created_at, confirmed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      bookings.forEach(booking => {
        stmt.run(
          booking.listingId || 0,
          booking.listingTitle || '',
          booking.dateRange || '',
          booking.name,
          booking.email,
          booking.phone || '',
          booking.adults || 1,
          booking.children || 0,
          booking.notes || '',
          booking.status || 'pending',
          booking.createdAt || new Date().toISOString(),
          booking.confirmedAt || null
        );
      });
      console.log(`✅ Migrated ${bookings.length} bookings`);
    }
    
    // Migrate ride requests
    const rideRequests = readJson('ride_requests.json');
    if (rideRequests.length > 0) {
      const stmt = db.prepare(`
        INSERT INTO ride_requests
        (pickup, drop_location, start_date, end_date, visiting_locations, vehicle_type, passengers,
         customer_name, customer_email, customer_phone, status, filtered_driver_ids, created_at, accepted_at, accepted_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      rideRequests.forEach(ride => {
        stmt.run(
          ride.pickup,
          ride.drop,
          ride.startDate || null,
          ride.endDate || null,
          ride.visitingLocations || '',
          ride.vehicleType || '',
          ride.passengers || 1,
          ride.customerName || 'Guest',
          ride.customerEmail || '',
          ride.customerPhone || '',
          ride.status || 'pending',
          JSON.stringify(ride.filteredDriverIds || []),
          ride.createdAt || new Date().toISOString(),
          ride.acceptedAt || null,
          ride.acceptedBy || null
        );
      });
      console.log(`✅ Migrated ${rideRequests.length} ride requests`);
    }
    
    // Migrate drivers (create driver records linked to user accounts)
    const drivers = readJson('drivers.json');
    if (drivers.length > 0) {
      console.log(`ℹ️  Found ${drivers.length} drivers. These will need user accounts created manually.`);
      // We'll handle driver migration separately after users are created
    }
    
    // Migrate contacts
    const contacts = readJson('contacts.json');
    if (contacts.length > 0) {
      const stmt = db.prepare(`
        INSERT INTO contacts (name, email, subject, message, created_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      contacts.forEach(contact => {
        stmt.run(
          contact.name,
          contact.email,
          contact.subject || '',
          contact.message,
          contact.receivedAt || contact.createdAt || new Date().toISOString()
        );
      });
      console.log(`✅ Migrated ${contacts.length} contacts`);
    }
    
    console.log('✅ Migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

/**
 * Close database connection
 */
function closeDb() {
  if (db) {
    db.close();
    console.log('Database connection closed');
  }
}

module.exports = {
  initDatabase,
  getDb,
  query,
  queryOne,
  run,
  migrateJsonToSql,
  closeDb
};
