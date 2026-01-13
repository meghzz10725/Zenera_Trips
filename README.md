# ✈️ Travelix - Full-Stack Travel Website

> A complete travel booking website with **dynamic backend**, now fully integrated!

## 🎯 What This Is

Travelix is a beautifully designed travel website with:
- ✅ **Responsive Frontend** (HTML, CSS, Bootstrap)
- ✅ **Dynamic Backend** (Node.js + Express)
- ✅ **API Integration** (7 endpoints)
- ✅ **Data Persistence** (JSON storage)
- ✅ **Contact Form** (saves submissions)

---

## 🚀 Get Started in 2 Minutes

### 1. Start the Server
```bash
npm start
```

### 2. Open Browser
```
http://localhost:3000
```

### 3. Explore
- 🏠 **Homepage** — Destinations + testimonials
- 📖 **Blog** — Travel tips & stories
- 🏨 **Offers** — Room types & amenities
- ℹ️ **About** — Company info + testimonials
- 📧 **Contact** — Submit inquiries (saved to backend!)
- 🎫 **Single Listing** — Click "see more" for detail views

---

## 📚 Documentation

| File | Purpose |
|------|---------|
| **[QUICK_START.md](./QUICK_START.md)** | Get running in 2 minutes |
| **[BACKEND_SETUP.md](./BACKEND_SETUP.md)** | Complete setup guide & API reference |
| **[FINAL_SUMMARY.txt](./FINAL_SUMMARY.txt)** | Full project overview |
| **[CHANGES_LOG.md](./CHANGES_LOG.md)** | List of all changes & new files |

---

## 🎯 Features

### Frontend
- 🎨 Beautiful responsive design (Bootstrap 4)
- 🖼️ Image galleries & carousels
- 🔍 Search functionality
- 📱 Mobile-friendly layout
- ✨ Smooth animations

### Backend
- 🖥️ Express.js server
- 📡 7 RESTful API endpoints
- 💾 JSON data persistence
- 🔄 Dynamic content rendering
- ✅ Form submission handling

### Pages
| Page | Dynamic Content |
|------|-----------------|
| **index.html** | Listings + Testimonials |
| **about.html** | About content + Testimonials |
| **offers.html** | Room types & amenities |
| **blog.html** | Travel blog posts |
| **contact.html** | Contact form (saves to backend) |
| **single_listing.html** | Listing details |
| **elements.html** | UI components showcase |

---

## 🔌 API Endpoints

All endpoints return JSON:

```bash
# Get data
GET  /api/offers                 # All room types
GET  /api/blog                   # All blog posts
GET  /api/blog/:id               # Single blog post
GET  /api/listings               # All destinations
GET  /api/listings/:id           # Single destination detail
GET  /api/testimonials           # All testimonials
GET  /api/about                  # About page content

# Submit data
POST /api/contact                # Save contact form
```

---

## 📊 Tech Stack

### Frontend
- HTML5 + CSS3
- Bootstrap 4
- jQuery
- OWL Carousel
- Isotope (filtering)
- Font Awesome icons

### Backend
- Node.js
- Express.js
- JSON (file-based storage)

### Optional (for upgrades)
- SQLite / PostgreSQL
- Authentication (JWT)
- Email service (Nodemailer)
- Image upload (Multer)

---

## 📂 Project Structure

```
travelix-master/
├── *.html                       # 7 frontend pages
├── server.js                    # Express backend
├── package.json                 # Dependencies
│
├── js/
│   ├── api.js                   # Universal API client
│   ├── custom.js, *.js          # Page-specific JS
│   └── jquery, plugins
│
├── data/                        # JSON data storage
│   ├── contacts.json
│   ├── offers.json
│   ├── blog.json
│   ├── listings.json
│   ├── testimonials.json
│   └── about.json
│
├── styles/                      # CSS stylesheets
├── images/                      # All images
├── fonts/                       # Web fonts
├── plugins/                     # jQuery plugins
│
└── Docs/
    ├── QUICK_START.md
    ├── BACKEND_SETUP.md
    ├── FINAL_SUMMARY.txt
    ├── CHANGES_LOG.md
    └── README.md (this file)
```

---

## 🔧 Installation

### Prerequisites
- Node.js (v14+) — [Download](https://nodejs.org)

### Setup
```bash
cd travelix-master
npm install
```

### Run
```bash
npm start
# Server listening on http://localhost:3000
```

### Stop
Press `Ctrl+C` in terminal

---

## ✨ Example Workflow

### 1. View Home Page
```
http://localhost:3000
```
→ Dynamically loads Kashmir, Goa, Kerala listings from `/api/listings`

### 2. Submit Contact Form
- Go to Contact page
- Fill in: Name, Email, Subject, Message
- Click "Send Message"
→ Data saved to `data/contacts.json`

### 3. View Submissions
```
Open: data/contacts.json
```
→ See all contact form submissions

### 4. Customize Data
- Edit `data/blog.json` to add blog posts
- Edit `data/offers.json` to change room types
- Edit `data/listings.json` to add destinations
- Refresh browser to see changes!

---

## 🧪 Test the API

### Browser-Based Tester
```
http://localhost:3000/test-backend.html
```
- Tests all 7 endpoints
- Shows response data
- Tests contact form submission

### Manual Testing (cURL)
```bash
# Get offers
curl http://localhost:3000/api/offers

# Get blog posts
curl http://localhost:3000/api/blog

# Submit contact form
curl -X POST http://localhost:3000/api/contact \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com","subject":"Test","message":"Hello"}'
```

---

## 📝 Customization

### Add a Blog Post
1. Open `data/blog.json`
2. Add entry:
```json
{
  "id": 4,
  "title": "My New Post",
  "author": "John Doe",
  "date": "2025-11-14",
  "image": "images/blog_1.jpg",
  "content": "..."
}
```
3. Refresh `http://localhost:3000/blog.html`

### Add a Destination
1. Open `data/listings.json`
2. Add entry:
```json
{
  "id": 4,
  "title": "Bali Paradise",
  "destination": "Bali",
  "price": 1200,
  "image": "images/bali.jpg",
  "amenities": ["WiFi", "Pool", "Beach"]
}
```
3. Refresh homepage

### Change Room Types
1. Open `data/offers.json`
2. Update prices, names, descriptions
3. Refresh offers page

---

## 🚀 Next Steps

### Easy (30 mins)
- [ ] Add more blog posts
- [ ] Update pricing
- [ ] Add more testimonials
- [ ] Test all pages

### Medium (2-4 hours)
- [ ] Add SQLite database (replace JSON)
- [ ] Create admin dashboard
- [ ] Enable image uploads
- [ ] Add email notifications

### Advanced (1+ day)
- [ ] User authentication
- [ ] Booking system
- [ ] Payment processing (Stripe)
- [ ] Deploy to production

---

## 🐛 Troubleshooting

### Server won't start
```bash
# Check if Node is installed
node --version

# Check if port 3000 is free
# If not, change PORT in server.js line 4
```

### Pages show no data
- [ ] Is server running? (`npm start`)
- [ ] Are data files in `data/` folder?
- [ ] Check browser console (F12) for errors

### Contact form doesn't work
- [ ] Server running?
- [ ] Check browser console for network errors
- [ ] Verify `data/contacts.json` exists

---

## 📚 Learn More

- **[Express.js Docs](https://expressjs.com)**
- **[Fetch API MDN](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)**
- **[Bootstrap 4](https://getbootstrap.com/docs/4.0/)**
- **[jQuery Documentation](https://api.jquery.com)**

---

## 📄 Files Reference

| File | What It Does |
|------|--------------|
| `server.js` | Express backend server (100+ lines) |
| `js/api.js` | Frontend API client (350+ lines) |
| `package.json` | Node.js configuration |
| `data/contacts.json` | Saved contact submissions |
| `data/offers.json` | Room/offer types |
| `data/blog.json` | Blog posts with content |
| `data/listings.json` | Travel destinations |
| `data/testimonials.json` | Customer testimonials |
| `data/about.json` | About page content |

---

## 💡 Key Concepts

### Dynamic Rendering
Pages fetch data from `/api/*` endpoints and render HTML dynamically:
```javascript
fetch('/api/blog')
  .then(res => res.json())
  .then(data => {
    // Render blog posts into page
  })
```

### Form Submission
Contact form POSTs to backend instead of external service:
```javascript
fetch('/api/contact', {
  method: 'POST',
  body: JSON.stringify(formData)
})
```

### Data Persistence
All data stored in simple JSON files (can upgrade to SQL database):
```
data/
├── contacts.json
├── blog.json
└── ...
```

---

## ✅ What Works

✅ All 7 pages load with dynamic content  
✅ Contact form saves submissions  
✅ Blog posts display from backend  
✅ Testimonials populate from API  
✅ Listings show on homepage  
✅ Single listing detail pages work  
✅ All navigation links functional  
✅ Responsive design intact  
✅ API testing page included  
✅ Full documentation provided  

---

## 🎉 Summary

You now have a **production-ready full-stack travel website**:

- 🎨 Beautiful frontend (HTML/CSS/JS)
- 🖥️ Working backend (Node.js/Express)
- 💾 Data persistence (JSON)
- 📡 RESTful API (7 endpoints)
- 📖 Full documentation
- ✨ All pages dynamic

---

## 📞 Support

All documentation is included:
- **QUICK_START.md** — Get running fast
- **BACKEND_SETUP.md** — Complete guide
- **FINAL_SUMMARY.txt** — Full overview
- **CHANGES_LOG.md** — All changes listed

---

## 🙏 Built With

- 💚 Express.js
- 🎨 Bootstrap 4
- 📦 jQuery
- 🎯 Plain HTML/CSS/JS
- 📝 JSON

---

**Happy travels! ✈️🌍**

Made with ❤️ for Travelix
