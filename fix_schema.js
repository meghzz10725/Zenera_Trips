const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, 'database', 'travelix.db');
const db = new Database(dbPath);

console.log('📦 Updating ride_requests schema to support "confirmed" status...');

try {
    db.transaction(() => {
        // 1. Create a new table with the correct check constraint
        db.prepare(`
            CREATE TABLE ride_requests_new (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                pickup VARCHAR(255) NOT NULL,
                drop_location VARCHAR(255) NOT NULL,
                start_date DATE,
                end_date DATE,
                visiting_locations TEXT,
                vehicle_type VARCHAR(50),
                passengers INTEGER,
                customer_name VARCHAR(100),
                customer_email VARCHAR(100),
                customer_phone VARCHAR(20),
                status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'confirmed', 'completed', 'cancelled')),
                accepted_by INTEGER,
                filtered_driver_ids TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                accepted_at TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
                FOREIGN KEY (accepted_by) REFERENCES users(id) ON DELETE SET NULL
            )
        `).run();

        // 2. Copy data from old table to new table
        db.prepare(`
            INSERT INTO ride_requests_new (
                id, user_id, pickup, drop_location, start_date, end_date, 
                visiting_locations, vehicle_type, passengers, customer_name, 
                customer_email, customer_phone, status, accepted_by, 
                filtered_driver_ids, created_at, accepted_at
            )
            SELECT 
                id, user_id, pickup, drop_location, start_date, end_date, 
                visiting_locations, vehicle_type, passengers, customer_name, 
                customer_email, customer_phone, status, accepted_by, 
                filtered_driver_ids, created_at, accepted_at
            FROM ride_requests
        `).run();

        // 3. Drop old table
        db.prepare('DROP TABLE ride_requests').run();

        // 4. Rename new table to original name
        db.prepare('ALTER TABLE ride_requests_new RENAME TO ride_requests').run();

        // 5. Recreate indexes
        db.prepare('CREATE INDEX IF NOT EXISTS idx_ride_requests_user ON ride_requests(user_id)').run();
        db.prepare('CREATE INDEX IF NOT EXISTS idx_ride_requests_status ON ride_requests(status)').run();

        console.log('✅ ride_requests schema updated successfully!');
    })();
} catch (error) {
    console.error('❌ Failed to update schema:', error.message);
} finally {
    db.close();
}
