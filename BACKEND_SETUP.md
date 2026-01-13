# Travelix Backend Setup & Usage Guide

## Overview
This project now has a **full backend integration** using Node.js + Express. All pages are wired to fetch and display dynamic content from the API. The backend stores data in JSON files for easy local development and testing.

## What's Connected

### Pages Wired to Backend:
- **index.html** — loads listings (destinations) and testimonials dynamically
- **about.html** — loads about page content and testimonials
- **offers.html** — loads offers/room types dynamically
- **blog.html** — loads blog posts dynamically
- **contact.html** — contact form POSTs submissions to backend
- **single_listing.html** — loads individual listing details via URL parameter (`?id=1`)
- **elements.html** — includes API support (can be used for other dynamic content)

### API Endpoints:

#### Contact (POST)
```
POST /api/contact
Body: { name, email, subject, message }
Response: { ok: true, entry: { id, name, email, subject, message, receivedAt } }
Stored in: data/contacts.json
```

#### Offers (GET)
```
GET /api/offers
Response: Array of offers with { id, name, price, currency, description, image }
Source: data/offers.json
```

#### Blog (GET)
```
GET /api/blog
Response: Array of blog posts with { id, title, author, date, image, content, excerpt, slug }
Source: data/blog.json

GET /api/blog/:id
Response: Single blog post by ID
```

#### Listings (GET)
```
GET /api/listings
Response: Array of listings with { id, title, destination, price, image, rating, description, amenities, reviews }
Source: data/listings.json

GET /api/listings/:id
Response: Single listing detail by ID (used for single_listing.html?id=X)
```

#### Testimonials (GET)
```
GET /api/testimonials
Response: Array of testimonials with { id, name, date, quote, text, image, icon }
Source: data/testimonials.json
```

#### About (GET)
```
GET /api/about
Response: About page content with { title, intro, description, image, stats }
Source: data/about.json
```

## Setup & Run Instructions

### Prerequisites
- **Node.js** installed (v14 or higher) — [Download here](https://nodejs.org)
- This project folder with all files

### Step 1: Install Dependencies
Open PowerShell in the project directory and run:
```powershell
npm install
```

This installs Express.js (the only dependency).

### Step 2: Start the Server
```powershell
npm start
```

You should see:
```
Server listening on http://localhost:3000
```

### Step 3: Open in Browser
Navigate to:
```
http://localhost:3000
```

All pages will now load with **dynamic content from the backend**:
- Homepage shows Kashmir, Goa, Kerala listings (from `/api/listings`)
- Testimonials slider populated from `/api/testimonials`
- Blog page shows posts from `/api/blog`
- Offers page shows room types from `/api/offers`
- Click "see more" on a listing → opens `single_listing.html?id=1` (detail from `/api/listings/1`)
- Submit contact form → data saved to `data/contacts.json`

### Step 4: View Saved Data
Once you submit a contact form, open:
```
data/contacts.json
```
You'll see your submission stored there!

## Project Structure

```
travelix-master/
├── server.js                 # Express server (main backend)
├── package.json              # Node dependencies
├── data/                     # JSON data storage
│   ├── contacts.json         # Contact submissions (created on first submit)
│   ├── offers.json           # Room/offer types
│   ├── blog.json             # Blog posts
│   ├── listings.json         # Travel destinations/listings
│   ├── testimonials.json     # User testimonials
│   └── about.json            # About page content
├── js/
│   ├── api.js                # Frontend API client (calls backend endpoints)
│   ├── custom.js             # Index page JS
│   ├── about_custom.js       # About page JS
│   ├── offers_custom.js      # Offers page JS
│   ├── blog_custom.js        # Blog page JS
│   ├── contact_custom.js     # Contact page JS
│   ├── single_listing_custom.js  # Listing detail page JS
│   └── elements_custom.js    # Elements page JS
├── index.html, about.html, blog.html, etc.  # Frontend pages
└── styles/, images/, plugins/  # CSS and assets
```

## Frontend API Integration (`js/api.js`)

The `api.js` file automatically:

1. **On page load**, fetches data from the backend and populates HTML elements:
   - Testimonials slider
   - Blog posts
   - Offers grid
   - Listings
   - About content

2. **On contact form submit**, POSTs the message to `/api/contact` and shows success/error alert

3. **On single listing page**, reads the URL query param `?id=X` and loads that listing detail

**Example**: When `blog.html` loads, `api.js` automatically:
```javascript
fetch('/api/blog')
  .then(res => res.json())
  .then(data => {
    // Renders data into .blog_post_container
  })
```

## Customizing Data

All data is stored in JSON files in the `data/` folder:

### Edit Offers
Open `data/offers.json` and modify:
```json
[
  {
    "id": 1,
    "name": "Infinity Pool",
    "price": 5000,
    "currency": "INR",
    "description": "...",
    "image": "images/offer_1.jpg"
  },
  ...
]
```

### Edit Blog Posts
Open `data/blog.json` and add/modify posts. Format:
```json
{
  "id": 1,
  "title": "My Post",
  "author": "John Doe",
  "date": "2017-12-01",
  "image": "images/blog_1.jpg",
  "content": "Full post content...",
  "slug": "my-post"
}
```

### Add More Listings
Open `data/listings.json` and add entries:
```json
{
  "id": 4,
  "title": "New Destination",
  "destination": "Bali",
  "price": 1200,
  "image": "images/new_listing.jpg",
  "rating": 4.7,
  "stars": 5,
  "amenities": ["WiFi", "Pool"],
  "description": "..."
}
```

After editing, **refresh the browser** — the frontend will fetch the updated data!

## View Submissions

### Contact Form Submissions
After submitting the contact form, open `data/contacts.json` to see all messages:
```json
[
  {
    "id": 1731519456123,
    "name": "John",
    "email": "john@example.com",
    "subject": "Inquiry",
    "message": "I want to book a tour",
    "receivedAt": "2025-11-14T10:30:56.123Z"
  }
]
```

## Troubleshooting

### Server won't start
- **Error**: `npm: command not found`
  - Solution: Install Node.js from https://nodejs.org
  
- **Error**: `Port 3000 is already in use`
  - Solution: Change port in `server.js` line 4: `const PORT = process.env.PORT || 3001;`
  - Or kill the existing process using port 3000

### Pages show no data
- Check browser console (F12 → Console tab) for errors
- Ensure server is running: `npm start`
- Verify data files exist in `data/` folder

### Contact form doesn't submit
- Check browser console for network errors
- Ensure server is running
- Check `data/contacts.json` was created (first submit creates it)

## Next Steps / Future Enhancements

### Short-term (Easy):
1. **Add SQLite database** — Replace JSON files with SQLite for better scalability
2. **Admin dashboard** — Simple password-protected admin panel to view/manage submissions
3. **Email notifications** — Send email when contact form is submitted
4. **Image upload** — Allow uploading listing images instead of static paths

### Medium-term:
1. **User authentication** — Login/register system
2. **Booking system** — Allow users to book listings with dates and payment
3. **Search & filter** — Backend search/filter for listings by price, rating, etc.

### Long-term:
1. **Database migration** — Move to PostgreSQL/MongoDB
2. **Deployment** — Deploy to Heroku, AWS, or your own server
3. **Mobile app** — React Native or Flutter app using the same API

## Support

If you encounter issues:
1. Check the **Troubleshooting** section above
2. Verify all files are in place (`server.js`, `package.json`, `data/` folder)
3. Check Node.js version: `node --version` (should be v14+)
4. Restart the server: `npm start`

---

**Happy coding! 🚀**
