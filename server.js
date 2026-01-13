const express = require('express');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
require('dotenv').config();

// ===== DATABASE & AUTH IMPORTS =====
const { initDatabase, migrateJsonToSql } = require('./database/db');
const authRouter = require('./routes/auth');
const { authenticateToken, requireRole, optionalAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ===== INITIALIZE DATABASE =====
try {
  initDatabase();
  console.log('✅ Database initialized successfully');

  // Migrate existing JSON data (run only once)
  // Uncomment the line below on first run to migrate your JSON data
  // migrateJsonToSql();
} catch (error) {
  console.error('❌ Database initialization failed:', error);
  process.exit(1);
}

// ===== EMAIL SETUP =====
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  tls: {
    rejectUnauthorized: false  // Bypass SSL verification for development
  }
});

// Verify transporter connection
transporter.verify((error, success) => {
  if (error) {
    console.error('Email transporter error:', error);
  } else {
    console.log('✅ Email transporter ready');
  }
});

// ===== ADMIN BASIC AUTH =====
function basicAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASS || 'password';

  if (!authHeader) {
    res.set('WWW-Authenticate', 'Basic realm="Admin Area"');
    return res.status(401).send('Authentication required');
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Basic') {
    return res.status(400).send('Bad Authorization header');
  }

  const creds = Buffer.from(parts[1], 'base64').toString();
  const idx = creds.indexOf(':');
  if (idx === -1) return res.status(400).send('Bad Authorization value');
  const user = creds.slice(0, idx);
  const pass = creds.slice(idx + 1);

  if (user === adminUser && pass === adminPass) {
    return next();
  }

  res.set('WWW-Authenticate', 'Basic realm="Admin Area"');
  return res.status(401).send('Unauthorized');
}

// Function to send email
function sendBookingEmail(entry) {
  const { name, email, subject, message } = entry;

  const emailHTML = `
        <!DOCTYPE html>
        <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
          .header h1 { margin: 0; font-size: 24px; }
          .content { padding: 20px; }
          .field { margin: 15px 0; }
          .field-label { font-weight: bold; color: #667eea; }
          .field-value { margin-top: 5px; padding: 10px; background: #f5f5f5; border-left: 4px solid #667eea; }
          .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏨 New Booking Inquiry</h1>
          </div>
          <div class="content">
            <h2>Booking Details</h2>
            
            <div class="field">
              <div class="field-label">👤 Name:</div>
              <div class="field-value">${name}</div>
            </div>
            
            <div class="field">
              <div class="field-label">📧 Email:</div>
              <div class="field-value"><a href="mailto:${email}">${email}</a></div>
            </div>
            
            <div class="field">
              <div class="field-label">📝 Subject:</div>
              <div class="field-value">${subject || 'No subject provided'}</div>
            </div>
            
            <div class="field">
              <div class="field-label">💬 Message:</div>
              <div class="field-value">${message.replace(/\n/g, '<br>')}</div>
            </div>
            
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            
            <h3 style="color: #667eea;">📌 Next Steps:</h3>
            <ol>
              <li>Review the inquiry details above</li>
              <li>Contact ${name} at <strong>${email}</strong> to confirm booking</li>
              <li>Provide pricing, dates and payment options</li>
              <li>Send booking confirmation and invoice</li>
            </ol>
          </div>
          <div class="footer">
            <p>This is an automated email from Travelix Booking System</p>
            <p>Received at: ${new Date().toLocaleString()}</p>
          </div>
        </div>
      </body>
    </html>
  `;

  // Determine recipient: if subject contains "Booking Request" or "Car Rental Inquiry" (from car rentals), 
  // send to the email specified in the request (driver email).
  // Otherwise, send to admin (for contact forms).
  const isDriverNotification = subject && (subject.includes('Booking Request') || subject.includes('Car Rental Inquiry'));
  const recipientEmail = isDriverNotification ? email : process.env.SMTP_USER;

  const mailOptions = {
    from: process.env.SMTP_FROM || 'Travelix <meghana.20058@gmail.com>',
    to: recipientEmail,
    subject: `[Travelix Booking] ${subject || 'New Inquiry'} from ${name}`,
    html: emailHTML,
    replyTo: email
  };

  // Append a queued line for admin contact emails
  try {
    const logPath = path.join(__dirname, 'data', 'email_send.log');
    const queuedLine = `${new Date().toISOString()} | QUEUED_CONTACT | to=${process.env.SMTP_USER} | from=${email} | subject=${(subject || '').replace(/\n/g, ' ')} | name=${name}`;
    fs.appendFileSync(logPath, queuedLine + '\n');
  } catch (e) {
    console.error('Failed to append queued contact email log:', e);
  }

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.error('❌ Email send failed:', error);
      try {
        const logPath = path.join(__dirname, 'data', 'email_send.log');
        const errLine = `${new Date().toISOString()} | ERROR_CONTACT | to=${process.env.SMTP_USER} | err=${error && error.message ? error.message : JSON.stringify(error)}`;
        fs.appendFileSync(logPath, errLine + '\n');
      } catch (e) {
        console.error('Failed to append contact email error log:', e);
      }
    } else {
      console.log('✅ Email sent:', info.response);
      try {
        const logPath = path.join(__dirname, 'data', 'email_send.log');
        const sentLine = `${new Date().toISOString()} | SENT_CONTACT | to=${process.env.SMTP_USER} | resp=${info && info.response ? info.response : JSON.stringify(info)}`;
        fs.appendFileSync(logPath, sentLine + '\n');
      } catch (e) {
        console.error('Failed to append contact email sent log:', e);
      }
    }
  });
}

// ===== AUTHENTICATION ROUTES =====
app.use('/api/auth', authRouter);
console.log('✅ Auth routes mounted at /api/auth');

// ===== BOOKINGS ROUTES =====
const bookingsRouter = require('./routes/bookings');
app.use('/api/bookings', bookingsRouter);
console.log('✅ Bookings routes mounted at /api/bookings');

// Serve admin files under /admin with basic auth, then serve the rest of the site
app.use('/admin', basicAuth, express.static(path.join(__dirname, 'admin')));
app.use(express.static(path.join(__dirname)));

// Simple helper to read/write JSON files in ./data
function readJson(file) {
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'data', file), 'utf8');
    return JSON.parse(raw || '[]');
  } catch (e) {
    return [];
  }
}

function writeJson(file, obj) {
  fs.writeFileSync(path.join(__dirname, 'data', file), JSON.stringify(obj, null, 2), 'utf8');
}

// ===== CONTACT API =====
// POST contact submissions
app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email and message are required' });
  }

  const contacts = readJson('contacts.json');
  const entry = {
    id: Date.now(),
    name,
    email,
    subject: subject || '',
    message,
    receivedAt: new Date().toISOString()
  };
  contacts.push(entry);
  try {
    writeJson('contacts.json', contacts);
  } catch (e) {
    console.error('Failed to write contacts.json', e);
    return res.status(500).json({ error: 'failed to save' });
  }

  // Send email to admin
  sendBookingEmail(entry);

  return res.json({ ok: true, entry });
});

// ===== RIDE REQUEST API (Car Rentals) =====
// POST create ride request with auto-linking
app.post('/api/ride-request', optionalAuth, async (req, res) => {
  const { pickup, drop, startDate, endDate, visitingLocations, vehicleType, passengers, customerName, customerEmail, customerPhone } = req.body || {};

  // For logged-in users, use their info
  const userId = req.user ? req.user.id : null;
  const finalName = req.user ? req.user.name : customerName;
  const finalEmail = req.user ? req.user.email : customerEmail;
  const finalPhone = req.user ? req.user.phone : customerPhone;

  // Validation
  if (!pickup || !drop || !startDate || !vehicleType) {
    return res.status(400).json({ error: 'pickup, drop, startDate, and vehicleType are required' });
  }

  // Validation
  if (!userId && (!finalName || !finalEmail)) {
    return res.status(400).json({ error: 'name and email are required for guest requests' });
  }

  try {
    // Auto-link by email if user_id is missing
    let finalUserId = userId;
    if (!finalUserId && finalEmail) {
      const cleanEmail = finalEmail.trim().toLowerCase();
      const db = require('./database/db');
      const existingUser = db.queryOne('SELECT id FROM users WHERE LOWER(TRIM(email)) = ?', [cleanEmail]);
      if (existingUser) {
        finalUserId = existingUser.id;
        console.log(`✅ Auto-linked ride request to user ${finalUserId} by email (${cleanEmail})`);
      }
    }

    // Save to SQL database  
    const db = require('./database/db');
    const result = db.run(
      `INSERT INTO ride_requests (user_id, pickup, drop_location, start_date, end_date, visiting_locations, vehicle_type, passengers, customer_name, customer_email, customer_phone, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', CURRENT_TIMESTAMP)`,
      [finalUserId, pickup, drop, startDate, endDate, visitingLocations || '', vehicleType, passengers || 1, finalName, finalEmail, finalPhone || '']
    );

    console.log(`✅ Ride request saved (ID: ${result.lastInsertRowid}) ${finalUserId ? 'for user ' + finalUserId : 'as guest'}`);

    // Send emails to 10 drivers
    const fs = require('fs');
    const path = require('path');
    const driversData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'drivers.json'), 'utf8'));

    // Filter drivers by vehicle type and get first 10
    const filteredDrivers = driversData
      .filter(d => d.vehicleType === vehicleType && d.available)
      .slice(0, 10);

    console.log(`📧 Sending emails to ${filteredDrivers.length} drivers for ride #${result.lastInsertRowid}`);

    // Send email to each driver
    filteredDrivers.forEach(driver => {
      const acceptLink = `http://localhost:3000/api/ride-request/${result.lastInsertRowid}/accept?driverId=${driver.id}`;

      const driverEmailHTML = `
        <html>
          <body style="font-family: Arial, sans-serif; color: #333;">
            <h2 style="color: #667eea;">🚗 New Ride Request Available!</h2>
            
            <p>Hi ${driver.name},</p>
            <p>You have a new ride request matching your vehicle type. Here are the details:</p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
            
            <h3>📍 Trip Details</h3>
            <p><strong>Pickup:</strong> ${pickup}</p>
            <p><strong>Drop-off:</strong> ${drop}</p>
            <p><strong>Start Date:</strong> ${startDate}</p>
            <p><strong>End Date:</strong> ${endDate}</p>
            ${visitingLocations ? `<p><strong>Visiting Locations:</strong> ${visitingLocations}</p>` : ''}
            <p><strong>Passengers:</strong> ${passengers}</p>
            <p><strong>Vehicle Needed:</strong> ${vehicleType}</p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
            
            <h3>👤 Customer Information</h3>
            <p><strong>Name:</strong> ${finalName}</p>
            <p><strong>Email:</strong> <a href="mailto:${finalEmail}">${finalEmail}</a></p>
            <p><strong>Phone:</strong> <a href="tel:${finalPhone}">${finalPhone}</a></p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
            
            <p style="background-color: #fff9e6; padding: 15px; border-left: 4px solid #ffc107; font-size: 14px;">
              ⏰ <strong>Act Fast!</strong> Other drivers are also seeing this request. The first driver to accept will get the ride. Don't miss this opportunity!
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${acceptLink}" style="display: inline-block; background-color: #667eea; color: white; padding: 15px 50px; text-decoration: none; font-size: 16px; font-weight: bold; border-radius: 8px;">✓ ACCEPT THIS RIDE</a>
            </div>
            
            <p style="text-align: center; color: #999; font-size: 12px;">Ride ID: ${result.lastInsertRowid}</p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
            
            <p style="color: #999; font-size: 12px;">This is an automated message from Travelix. Please do not reply directly to this email.</p>
          </body>
        </html>
      `;

      transporter.sendMail({
        from: process.env.SMTP_FROM || 'Travelix <meghana.20058@gmail.com>',
        to: driver.email,
        subject: `New Ride Request: ${pickup} → ${drop}`,
        html: driverEmailHTML
      }, (err, info) => {
        if (err) {
          console.error(`❌ Email failed for ${driver.name}:`, err.message);
        } else {
          console.log(`✅ Email sent to ${driver.name} (${driver.email})`);
        }
      });
    });

    return res.json({ ok: true, rideRequestId: result.lastInsertRowid, message: 'Ride request received! Our team will process it shortly.' });

  } catch (error) {
    console.error('Ride request error:', error);
    return res.status(500).json({ error: 'Failed to create ride request' });
  }
});

// ===== ACCEPT RIDE REQUEST =====

app.get('/api/ride-request/:id/accept', async (req, res) => {
  const rideId = req.params.id;
  const driverId = req.query.driverId;

  if (!driverId) {
    return res.status(400).send('Missing driver ID');
  }

  try {
    const db = require('./database/db');
    const fs = require('fs');
    const path = require('path');

    // Get ride request details
    const ride = db.queryOne('SELECT * FROM ride_requests WHERE id = ?', [rideId]);

    if (!ride) {
      return res.status(404).send('Ride request not found');
    }

    if (ride.status !== 'pending') {
      // Ride already accepted
      return res.send(`
<!DOCTYPE html>
<html>
<head>
  <title>Ride Already Accepted</title>
  <style>
    body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .container { background: white; padding: 50px; border-radius: 15px; box-shadow: 0 10px 40px rgba(0,0,0,0.2); text-align: center; max-width: 500px; }
    .icon { font-size: 80px; margin-bottom: 20px; }
    h1 { color: #ff6b6b; margin: 0 0 20px 0; }
    p { color: #666; font-size: 18px; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">⚠️</div>
    <h1>Ride Already Accepted</h1>
    <p>Sorry, this ride has already been accepted by another driver.</p>
    <p style="margin-top: 30px; font-size: 14px; color: #999;">Thank you for your interest!</p>
  </div>
</body>
</html>
      `);
    }

    // Update ride status - store driver ID in filtered_driver_ids to avoid FK constraint
    db.run('UPDATE ride_requests SET status = ?, filtered_driver_ids = ?, accepted_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['accepted', driverId, rideId]);

    // Get driver info
    const driversData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'drivers.json'), 'utf8'));
    const acceptingDriver = driversData.find(d => d.id === driverId);

    // Send confirmation email to customer
    const customerEmail = ride.customer_email;
    const customerEmailHTML = `
  < html >
  <body style="font-family: Arial, sans-serif; color: #333;">
    <h2 style="color: #28a745;">✅ Your Ride is Confirmed!</h2>

    <p>Hi ${ride.customer_name},</p>
    <p>Great news! Your ride request has been accepted by a driver.</p>

    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">

      <h3>🚗 Driver Details</h3>
      <p><strong>Driver:</strong> ${acceptingDriver ? acceptingDriver.name : 'Driver'}</p>
      <p><strong>Vehicle:</strong> ${acceptingDriver ? acceptingDriver.vehicleName : ride.vehicle_type}</p>
      <p><strong>Car Number:</strong> ${acceptingDriver ? acceptingDriver.carNumber : 'TBD'}</p>

      <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">

        <h3>📍 Trip Details</h3>
        <p><strong>Pickup:</strong> ${ride.pickup}</p>
        <p><strong>Drop-off:</strong> ${ride.drop_location}</p>
        <p><strong>Start Date:</strong> ${ride.start_date}</p>
        <p><strong>End Date:</strong> ${ride.end_date}</p>
        <p><strong>Passengers:</strong> ${ride.passengers}</p>

        //   <p style="margin-top: 30px; padding: 15px; background-color: #d4edda; border-left: 4px solid #28a745;">
        //     Your driver will contact you shortly to confirm pickup details. Have a great trip!
        //   </p>

        <p style="color: #999; font-size: 12px; margin-top: 30px;">Ride ID: ${rideId}</p>
      </body>
    </html>
    `;

    transporter.sendMail({
      from: process.env.SMTP_FROM || 'Travelix <meghana.20058@gmail.com>',
      to: customerEmail,
      subject: `✅ Ride Confirmed - ${ride.pickup} → ${ride.drop_location}`,
      html: customerEmailHTML
    }, (err) => {
      if (err) console.error('❌ Customer confirmation email failed:', err.message);
      else console.log(`✅ Confirmation email sent to customer: ${customerEmail}`);
    });

    // Send rejection emails to other 9 drivers
    const otherDrivers = driversData.filter(d => d.vehicleType === ride.vehicle_type && d.available && d.id !== driverId).slice(0, 9);

    otherDrivers.forEach(driver => {
      const rejectionEmailHTML = `
    <html>
      <body style="font-family: Arial, sans-serif; color: #333;">
        <h2 style="color: #ff6b6b;">Ride Already Accepted</h2>

        <p>Hi ${driver.name},</p>
        <p>The ride request from <strong>${ride.pickup}</strong> to <strong>${ride.drop_location}</strong> has been accepted by another driver.</p>

        <p style="margin-top: 20px; padding: 15px; background-color: #fff3cd; border-left: 4px solid #ffc107;">
          Don't worry! More ride requests are coming your way. Stay ready for the next opportunity!
        </p>

        <p style="color: #999; font-size: 12px; margin-top: 30px;">Ride ID: ${rideId}</p>
      </body>
    </html>
    `;

      transporter.sendMail({
        from: process.env.SMTP_FROM || 'Travelix <meghana.20058@gmail.com>',
        to: driver.email,
        subject: `Ride Request Already Accepted - ${ride.pickup} → ${ride.drop_location}`,
        html: rejectionEmailHTML
      }, (err) => {
        if (err) console.error(`❌ Rejection email failed for ${driver.name}:`, err.message);
        else console.log(`✅ Rejection email sent to ${driver.name}`);
      });
    });

    // Return success page (WITHOUT customer name and phone)
    res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Ride Accepted Successfully</title>
        <style>
          body {
            font-family: Arial, sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          }
          .container {
            background: white;
          padding: 50px;
          border-radius: 15px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.2);
          text-align: center;
          max-width: 500px;
          animation: slideIn 0.5s ease-out;
          }
          @keyframes slideIn {
            from {transform: translateY(-50px); opacity: 0; }
          to {transform: translateY(0); opacity: 1; }
          }
          .checkmark {
            width: 100px;
          height: 100px;
          border-radius: 50%;
          background: #28a745;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 30px;
          animation: scaleIn 0.5s ease-out 0.2s both;
          }
          @keyframes scaleIn {
            from {transform: scale(0); }
          to {transform: scale(1); }
          }
          .checkmark svg {
            width: 60px;
          height: 60px;
          stroke: white;
          stroke-width: 4;
          fill: none;
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation: draw 0.5s ease-out 0.5s forwards;
          }
          @keyframes draw {
            to {stroke - dashoffset: 0; }
          }
          h1 {
            color: #28a745;
          margin: 0 0 20px 0;
          font-size: 32px;
          }
          p {
            color: #666;
          font-size: 18px;
          line-height: 1.6;
          margin: 10px 0;
          }
          .details {
            background: #f8f9fa;
          padding: 20px;
          border-radius: 8px;
          margin-top: 30px;
          text-align: left;
          }
          .details p {
            margin: 8px 0;
          font-size: 16px;
          }
          .details strong {
            color: #333;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="checkmark">
            <svg viewBox="0 0 52 52">
              <path d="M14 27l8 8 16-16" />
            </svg>
          </div>
          <h1>Ride Accepted!</h1>
          <p>You have successfully accepted this ride request.</p>
          <div class="details">
            <p><strong>Pickup:</strong> ${ride.pickup}</p>
            <p><strong>Drop-off:</strong> ${ride.drop_location}</p>
            <p><strong>Date:</strong> ${ride.start_date} to ${ride.end_date}</p>
            <p><strong>Passengers:</strong> ${ride.passengers}</p>
          </div>
          <p style="margin-top: 30px; font-size: 14px; color: #999;">
            The customer has been notified.
          </p>
        </div>
      </body>
    </html>
    `);

  } catch (error) {
    console.error('Accept ride error:', error);
    res.status(500).send('Error accepting ride');
  }
});


// ===== OFFERS API =====
// GET offers list
app.get('/api/offers', (req, res) => {
  const offers = readJson('offers.json');
  res.json(offers);
});

// ===== BLOG API =====
// GET blog posts
app.get('/api/blog', (req, res) => {
  const posts = readJson('blog.json');
  res.json(posts);
});

// GET single blog post by id
app.get('/api/blog/:id', (req, res) => {
  const posts = readJson('blog.json');
  const post = posts.find(p => p.id == req.params.id);
  if (!post) return res.status(404).json({ error: 'post not found' });
  res.json(post);
});

// ===== TESTIMONIALS API =====
// GET testimonials list
app.get('/api/testimonials', (req, res) => {
  const testimonials = readJson('testimonials.json');
  res.json(testimonials);
});

// ===== AGENTS API =====
// GET agents list
app.get('/api/agents', (req, res) => {
  const agents = readJson('agents.json');
  res.json(agents);
});

// ===== LISTINGS API =====
// GET listings list
app.get('/api/listings', (req, res) => {
  const listings = readJson('listings.json');
  res.json(listings);
});

// GET single listing by id
app.get('/api/listings/:id', (req, res) => {
  const listings = readJson('listings.json');
  const listing = listings.find(l => l.id == req.params.id);
  if (!listing) return res.status(404).json({ error: 'listing not found' });
  res.json(listing);
});

// ===== AGENT AUTOMATION WEBHOOK =====
// This receives data from your Google Form (via Google Apps Script)
// Allows local shops to onboard their own data without a complex login
app.post('/api/agent-submission-webhook', (req, res) => {
  const data = req.body;

  // 1. Basic Validation - now validating agentName instead of agentId
  if (!data.title || !data.price || !data.agentName) {
    console.error('❌ Webhook rejected: Missing fields', data);
    return res.status(400).json({ error: 'Missing required fields (title, price, agentName)' });
  }

  // 2. Automate Agent ID Lookup based on the selection from the Google Form dropdown
  const agents = readJson('agents.json');
  const agentProfile = agents.find(a => a.name === data.agentName);

  if (!agentProfile) {
    console.error(`❌ Webhook error: Agency "${data.agentName}" not found in agents.json`);
    return res.status(404).json({ error: 'Agency not found in our system' });
  }

  const agentId = agentProfile.id;

  // 3. Read existing listings
  let listings = readJson('listings.json');

  // ======= 🗑️ DELETE LOGIC: Agent wants to remove a listing =======
  if (data.title.toUpperCase().startsWith('DELETE') || data.title.toUpperCase().startsWith('REMOVE')) {
    // Extract the real title they want to delete (e.g. "DELETE Go Karting" -> "Go Karting")
    const titleToDelete = data.title.replace(/^(DELETE|REMOVE)\s*/i, '').trim().toLowerCase();

    console.log(`\n🗑️ DELETE REQUEST: Agent '${data.agentName}' wants to delete '${titleToDelete}'`);

    if (!titleToDelete) {
      return res.status(400).json({ error: 'Please specify title to delete (e.g. "DELETE Goa Trip")' });
    }

    // Find index of the listing that belongs to THIS agent and matches the title (fuzzy match)
    const index = listings.findIndex(t =>
      t.agentId === agentId && t.title.toLowerCase().includes(titleToDelete)
    );

    if (index !== -1) {
      const removed = listings.splice(index, 1); // Remove it
      writeJson('listings.json', listings);
      console.log(`   ✅ SUCCESSFULLY DELETED: "${removed[0].title}"`);
      return res.json({ success: true, message: `Deleted listing: ${removed[0].title}` });
    } else {
      console.log(`   ⚠️ NOT FOUND: Could not find a tour named "${titleToDelete}" for this agent.`);
      return res.status(404).json({ error: 'Tour not found. Check exact name.' });
    }
  }
  // ================================================================

  // 4. SMART IMAGE SELECTION 🖼️
  // Select an image based on destination keywords, or pick random
  const textToCheck = ((data.destination || "") + " " + data.title).toLowerCase();
  let selectedImage = "images/offer_1.jpg"; // Default fallback

  // Map keywords to specific available images in your project
  const imageMap = {
    // 1. BEACH / GOA 🏖️
    "goa": "images/listing_9.jpg",
    "beach": "images/listing_9.jpg",
    "sea": "images/listing_9.jpg",
    "ocean": "images/listing_9.jpg",
    "island": "images/listing_9.jpg",

    // 2. MYSORE / HERITAGE 🕌
    "mysore": "images/mysore_palace.jpg",   // CUSTOM USER IMAGE
    "palace": "images/mysore_palace.jpg",
    "temple": "images/mysore_palace.jpg",
    "heritage": "images/mysore_palace.jpg",

    // 3. COORG / WESTERN GHATS 🌿
    "coorg": "images/western_ghats.jpg",    // CUSTOM USER IMAGE
    "ooty": "images/western_ghats.jpg",
    "wayanad": "images/western_ghats.jpg",
    "chikmagalur": "images/western_ghats.jpg",
    "western": "images/western_ghats.jpg",
    "ghats": "images/western_ghats.jpg",
    "plantation": "images/western_ghats.jpg",

    // 4. NANDI HILLS / MOUNTAINS ⛰️
    "nandi": "images/nandi_hills.png",      // CUSTOM USER IMAGE
    "hill": "images/nandi_hills.png",
    "mountain": "images/nandi_hills.png",
    "peak": "images/nandi_hills.png",

    // 5. BANGALORE / CITY 🏙️
    "bangalore": "images/city_landscape.png", // CUSTOM USER IMAGE
    "blore": "images/city_landscape.png",
    "city": "images/city_landscape.png",
    "urban": "images/city_landscape.png",
    "metro": "images/city_landscape.png",

    // 6. NATURE / JUNGLE 🌳
    "jungle": "images/listing_2.jpg",
    "forest": "images/listing_2.jpg",
    "wild": "images/listing_2.jpg",
    "safari": "images/listing_2.jpg"
  };

  // 1. Try to find a matching keyword
  let foundMatch = false;
  let matchSource = "keyword";
  for (const [key, img] of Object.entries(imageMap)) {
    if (textToCheck.includes(key)) {
      selectedImage = img;
      foundMatch = true;
      matchSource = `keyword:${key}`;
      break;
    }
  }

  // 2. If no match found, pick a RANDOM beautiful image from your collection
  if (!foundMatch) {
    const randomImages = [
      "images/offer_1.jpg",
      "images/offer_2.jpg",
      "images/offer_3.jpg",
      "images/offer_4.jpg",
      "images/offer_5.jpg",
      "images/offer_6.jpg",
      "images/offer_7.jpg",
      "images/offer_8.jpg"
    ];
    selectedImage = randomImages[Math.floor(Math.random() * randomImages.length)];
    matchSource = "random";
  }

  console.log(`🖼️ DEBUG IMAGE SELECT: Text='${textToCheck}' -> Source='${matchSource}' -> Image='${selectedImage}'`);

  // 🧹 Normalize destination to avoid duplicates
  function normalizeDestination(dest) {
    if (!dest) return "Local Activity";

    // Common normalization rules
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

    const normalized = rules[dest.toLowerCase().trim()];
    return normalized || dest.trim(); // Return normalized or original if no rule
  }

  // 5. Create the new tour object
  const newTour = {
    id: Date.now(),
    title: data.title,
    destination: normalizeDestination(data.destination),
    price: parseInt(data.price),
    currency: "INR",
    image: selectedImage, // <--- USING SMART IMAGE HERE
    rating: 5.0,
    stars: 5,
    packageType: data.packageType || "Local Tour",
    duration: data.duration || "Contact Agent",
    description: data.description || `Special upcoming tour hosted by ${data.agentName}.`,
    availableDates: [data.dates || "Dates TBA"],
    itinerary: [
      "Departure from local agent meeting point",
      "Full day curated sightseeing tour",
      "Includes local insights and hidden gems"
    ],
    inclusions: ["Guided Experience", "Shared Transport", "Local Guidance"],
    amenities: ["Local Support", "Tour Map"],
    agentId: agentId,
    tourCompany: data.agentName,
    maxPeople: parseInt(data.maxPeople) || 15,
    location: data.destination || "Bangalore",
    gallery: [selectedImage],
    reviews: []
  };

  // 5. Save to JSON database
  listings.push(newTour);
  try {
    writeJson('listings.json', listings);
    console.log(`\n🚀 AUTOMATION: New tour hosted!`);
    console.log(`   🔸 Title: ${data.title}`);
    console.log(`   🔸 Agent: ${data.agentName} (ID: ${agentId})`);
    console.log(`   🔸 Destination: ${data.destination}\n`);

    res.json({
      success: true,
      message: 'Tour is now live on our marketplace!',
      tourId: newTour.id
    });
  } catch (err) {
    console.error('❌ Failed to save new agent tour:', err);
    res.status(500).json({ error: 'Server database error' });
  }
});

// Routes are now handled by separate router files:
// - Auth: /api/auth -> routes/auth.js
// - Bookings & Rides: /api/bookings -> routes/bookings.js

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});







