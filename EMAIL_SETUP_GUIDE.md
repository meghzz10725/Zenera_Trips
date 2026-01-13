# 📧 Email Setup & Testing Guide

## What Just Happened

Your Travelix website now **automatically sends booking inquiries to your Gmail inbox** when customers submit the contact form!

### How It Works

1. **Customer fills contact form** on http://localhost:3000/contact.html
2. **Form submits** → backend receives data
3. **Data saved** to `data/contacts.json`
4. **Email sent** to your Gmail (meghana.20058@gmail.com) with booking details in a professional HTML format
5. **You receive** booking inquiry instantly in your Gmail inbox
6. **You reply directly** to the customer to confirm booking and payment

---

## ✅ Setup Completed

These files have been created/updated:

### 1. **`.env`** (New)
- Contains your Gmail credentials securely
- **Location:** `c:\Users\Meghana\OneDrive\Desktop\travelix-master\.env`
- **Contents:**
  ```
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_USER=meghana.20058@gmail.com
  SMTP_PASS=mddk tkbb pnfo mizp
  SMTP_FROM=Travelix Bookings <meghana.20058@gmail.com>
  PORT=3000
  ```
- **⚠️ IMPORTANT:** This file is in `.gitignore` so it's never pushed to Git (keep it safe!)

### 2. **`package.json`** (Updated)
- Added `nodemailer` — sends emails via SMTP
- Added `dotenv` — reads `.env` file securely

### 3. **`server.js`** (Updated)
- Added email transporter using nodemailer
- Added `sendBookingEmail()` function with professional HTML email template
- Modified `POST /api/contact` to send email after saving to `data/contacts.json`
- Logs confirm email sent: ✅ Email sent, or ❌ Email send failed

### 4. **`.gitignore`** (Created/Updated)
- Protects `.env` file (credentials never leak)

---

## 🚀 How to Test It

### Step 1: Start the Backend
```powershell
cd 'C:\Users\Meghana\OneDrive\Desktop\travelix-master'
npm start
```

You should see:
```
✅ Email transporter ready
Server listening on http://localhost:3000
```

### Step 2: Open Contact Form
- Go to: http://localhost:3000/contact.html

### Step 3: Submit Test Inquiry
Fill in:
- **Name:** Sarah Mitchell
- **Email:** sarah@example.com
- **Subject:** Test Booking - Kashmir Hotel 2025-12-20
- **Message:** Hi, I'd like to book 2 rooms at Luxury Hotel in Kashmir for December 20-25. Please confirm availability and provide pricing. Thanks!

Click **Send** button.

### Step 4: Check Your Gmail
- Go to: https://mail.google.com
- **Inbox** should show new email from **Travelix Bookings**
- Subject: `[Travelix Booking] Test Booking - Kashmir Hotel 2025-12-20 from Sarah Mitchell`
- Email contains:
  - Customer name, email, subject, message
  - Reply-to: sarah@example.com (click Reply to contact them)
  - Professional HTML formatting with all details

### Step 5: Verify Data Saved
- Open: `data/contacts.json` in your editor
- You should see the entry with timestamp

---

## 🎯 What the Customer (Sarah) Sees

1. **After clicking Send:**
   ```
   ✅ "Message sent — thank you!"
   ```
   (Form clears)

2. **In her email** (optional, add later):
   - Automatic confirmation (currently not sent to customer, just to you)
   - You'll reply to her directly with booking details

---

## 📨 What You (Admin) Receive

**Email subject line:**
```
[Travelix Booking] Test Booking - Kashmir Hotel 2025-12-20 from Sarah Mitchell
```

**Email body (professional HTML with):**
- 🏨 Header: "New Booking Inquiry"
- 👤 Customer name
- 📧 Reply-to email (click to contact them)
- 📝 Subject/booking request
- 💬 Full message from customer
- 📌 Next steps checklist
- Timestamp of when inquiry was received

---

## ⚙️ Email Troubleshooting

### Issue: Email not sending
1. **Check server terminal for errors:**
   - Look for: `❌ Email send failed: ...`
   - Common issue: Gmail account security

2. **If you see "Less secure apps":**
   - Gmail disabled the app password
   - Solution: Go to https://myaccount.google.com/apppasswords
   - Regenerate a new app password
   - Update `.env` file with new password
   - Restart server: `npm start`

3. **If you see "Invalid credentials":**
   - Check that `.env` file has correct email and password (with spaces OK)
   - Restart server

4. **If you see "SMTP connection refused":**
   - Gmail SMTP might be blocked
   - Check firewall/antivirus (Allow port 587)
   - Or check if ISP blocks port 587

### Issue: Email goes to spam folder
- Add meghana.20058@gmail.com to contacts
- Gmail will trust future emails from Travelix
- Can also set up SPF/DKIM records (advanced, optional)

---

## 🔐 Security Notes

✅ **What's protected:**
- `.env` file is in `.gitignore` (never pushed to GitHub)
- Gmail app password is safer than main password
- Can revoke/regenerate anytime

✅ **Best practices:**
- Never commit `.env` to Git
- Never share `.env` file
- If password is exposed, regenerate at: https://myaccount.google.com/apppasswords

---

## 📋 Quick Reference

### To Test Manually
```bash
npm start
# Open http://localhost:3000/contact.html
# Fill form and submit
# Check meghana.20058@gmail.com inbox
```

### To Stop Server
```
Ctrl+C in terminal
```

### To Update Email Config Later
1. Edit `.env` file
2. Change email/password
3. Restart server: `npm start`

### To Add Customer Confirmation Email (Future)
- Create a separate email template
- Add `sendCustomerConfirmation()` function
- Call it after saving to `data/contacts.json`
- Would send auto-reply to customer

---

## 🎉 What's Next

Now every booking inquiry:
1. ✅ Saves to `data/contacts.json`
2. ✅ **Sends professional email to meghana.20058@gmail.com**
3. ✅ Shows success message to customer
4. You can reply directly to customer from Gmail
5. Close the loop: confirm booking → take payment → send confirmation

**Congratulations! Your email system is live! 🚀📧**

---

Need to add more features? I can help with:
- [ ] Send confirmation email to customer automatically
- [ ] Add email templates for different booking types
- [ ] Create admin dashboard to view/manage bookings
- [ ] Add SMS notifications (Twilio)
- [ ] Set up automated booking status updates

Let me know! 💬
