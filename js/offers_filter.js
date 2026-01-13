// INLINE AUTH FUNCTION - NO DEPENDENCY ON auth.js
function getAuthHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('authToken');
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

// Tour Package Filtering System
let allTours = [];
let allAgents = [];
let isotopeGrid = null;
let validStartDates = []; // Store all valid start dates from all tours

// Extract next available date for a single tour
function getNextAvailableDate(tour) {
    if (!tour.availableDates || tour.availableDates.length === 0) {
        return 'Dates TBA';
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentYear = today.getFullYear();

    const parsedDates = tour.availableDates.map(dateStr => {
        // Support both " to " and " - " as separators
        const parts = dateStr.split(/ to | - /);

        // Helper to parse a date string that might lack a year
        const parsePart = (str) => {
            str = str.trim();
            // If year is missing (no 4 digit number), append current year
            if (!/\d{4}/.test(str)) {
                str = str + " " + currentYear;
            }
            return new Date(str);
        };

        let start = parsePart(parts[0]);
        let end = parsePart(parts[1] || parts[0]); // Handle single date

        // Validity check
        if (isNaN(start.getTime())) return null;

        // Logic: If the date is valid but in the past, it's likely for next year
        if (start < today) {
            start.setFullYear(start.getFullYear() + 1);
            if (!isNaN(end.getTime())) end.setFullYear(end.getFullYear() + 1);
        }

        return { start, end };
    }).filter(d => d !== null); // Filter out invalid dates

    // Find the next available start date that is today or in the future
    const futureDate = parsedDates
        .map(d => d.start)
        .filter(d => d >= today)
        .sort((a, b) => a - b)[0];

    if (futureDate) {
        const day = String(futureDate.getDate()).padStart(2, '0');
        const month = String(futureDate.getMonth() + 1).padStart(2, '0');
        const year = futureDate.getFullYear();
        return `${day}-${month}-${year}`;
    }

    return 'Sold out';
}

// Extract all valid start dates from tours and restrict datepicker
function restrictDatepickers(tours) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dateSet = new Set();

    tours.forEach(tour => {
        if (!tour.availableDates) return;

        tour.availableDates.forEach(dateRange => {
            const parts = dateRange.split(/ to | - /);
            const startDate = new Date(parts[0]);
            const endDate = new Date(parts[1]);

            // Add all dates in this range to the set
            for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                if (d >= today) {
                    const day = String(d.getDate()).padStart(2, '0');
                    const month = String(d.getMonth() + 1).padStart(2, '0');
                    const year = d.getFullYear();
                    dateSet.add(`${year}-${month}-${day}`);
                }
            }
        });
    });

    validStartDates = Array.from(dateSet).sort();
    console.log('✅ Valid start dates:', validStartDates.length, 'dates available');

    // Apply date restriction to both datepickers
    const checkinInput = document.getElementById('checkin_date');
    const checkoutInput = document.getElementById('checkout_date');

    if (checkinInput) {
        checkinInput.setAttribute('min', new Date().toISOString().split('T')[0]);
        if (validStartDates.length > 0) {
            checkinInput.setAttribute('max', validStartDates[validStartDates.length - 1]);
        }
    }

    if (checkoutInput) {
        checkoutInput.setAttribute('min', new Date().toISOString().split('T')[0]);
        if (validStartDates.length > 0) {
            checkoutInput.setAttribute('max', validStartDates[validStartDates.length - 1]);
        }
    }
}

// Load tours on page load
document.addEventListener('DOMContentLoaded', function () {
    console.log('🔄 DOMContentLoaded - Starting tour load...');
    loadAgents();
    loadTours();
});

// Load all agents from the API
function loadAgents() {
    console.log('📡 Fetching agents from API...');
    fetch('/api/agents')
        .then(response => response.json())
        .then(data => {
            console.log('✅ Agents loaded:', data.length);
            allAgents = data;
            populateAgentFilter(data);
        })
        .catch(error => {
            console.error('❌ Error loading agents:', error);
        });
}

// Populate the agent filter dropdown
function populateAgentFilter(agents) {
    const filter = document.getElementById('agent_filter');
    if (!filter) return;

    agents.forEach(agent => {
        const option = document.createElement('option');
        option.value = agent.id;
        option.textContent = agent.name;
        filter.appendChild(option);
    });
}

// 🆕 Populate destination filter dynamically from actual tour data
function populateDestinationFilter(tours) {
    const filter = document.getElementById('destination_filter');
    if (!filter) return;

    // Extract unique destinations (case-insensitive)
    const destinationMap = new Map();
    tours.forEach(tour => {
        const dest = tour.destination;
        const lowerDest = dest.toLowerCase();
        if (!destinationMap.has(lowerDest)) {
            destinationMap.set(lowerDest, dest);
        }
    });
    const destinations = Array.from(destinationMap.values()).sort();

    // Clear existing options except "All Destinations"
    filter.innerHTML = '<option value="">All Destinations</option>';

    // Add each unique destination
    destinations.forEach(dest => {
        const option = document.createElement('option');
        option.value = dest;
        option.textContent = dest;
        filter.appendChild(option);
    });

    console.log('✅ Destination filter populated with:', destinations);
}

// Load all tours from the API
function loadTours() {
    console.log('📡 Fetching tours from API...');
    fetch('/api/listings')
        .then(response => {
            console.log('✅ API response received:', response.status);
            return response.json();
        })
        .then(data => {
            console.log('✅ Tours loaded from API:', data.length, 'tours');
            allTours = data;
            populateDestinationFilter(data); // 🆕 Dynamic dropdown
            restrictDatepickers(allTours);
            displayTours(allTours);
        })
        .catch(error => {
            console.warn('⚠️ API failed, trying local JSON...');
            // Fallback to local JSON
            fetch('data/listings.json')
                .then(response => response.json())
                .then(data => {
                    console.log('✅ Tours loaded from local JSON:', data.length, 'tours');
                    allTours = data;
                    populateDestinationFilter(data); // 🆕 Dynamic dropdown
                    restrictDatepickers(allTours);
                    displayTours(allTours);
                })
                .catch(error => {
                    console.error('❌ Error loading tours:', error);
                    displayNoResults();
                });
        });
}

// Filter tours based on search criteria
function filterTours() {
    const destination = document.getElementById('destination_filter').value.toLowerCase();
    const checkinDate = document.getElementById('checkin_date').value;
    const checkoutDate = document.getElementById('checkout_date').value;
    const priceRange = document.getElementById('price_filter').value;

    console.log('🔍 Filtering:', { destination, checkinDate, checkoutDate, priceRange });

    let filtered = allTours.filter(tour => {
        // Filter by destination
        if (destination && !tour.destination.toLowerCase().includes(destination)) {
            return false;
        }

        // Filter by date availability
        if (checkinDate || checkoutDate) {
            const tourDates = tour.availableDates || [];
            const dateMatch = tourDates.some(dateRange => {
                const [startDate, endDate] = dateRange.split(' to ');

                // If only check-in date is provided
                if (checkinDate && !checkoutDate) {
                    return new Date(checkinDate) >= new Date(startDate) &&
                        new Date(checkinDate) <= new Date(endDate);
                }

                // If only check-out date is provided
                if (checkoutDate && !checkinDate) {
                    return new Date(checkoutDate) >= new Date(startDate) &&
                        new Date(checkoutDate) <= new Date(endDate);
                }

                // If both dates are provided
                if (checkinDate && checkoutDate) {
                    return new Date(checkinDate) >= new Date(startDate) &&
                        new Date(checkoutDate) <= new Date(endDate);
                }

                return true;
            });

            if (!dateMatch) {
                return false;
            }
        }

        // Filter by price range
        if (priceRange) {
            const [minPrice, maxPrice] = priceRange.split('-').map(p => parseInt(p));
            if (tour.price < minPrice || tour.price > maxPrice) {
                return false;
            }
        }

        return true;
    });

    console.log('✅ Filter results:', filtered.length, 'tours found');
    displayTours(filtered);
}

// Reset all filters
function resetFilters() {
    console.log('🔄 Resetting all filters');
    document.getElementById('destination_filter').value = '';
    document.getElementById('checkin_date').value = '';
    document.getElementById('checkout_date').value = '';
    document.getElementById('price_filter').value = '';
    console.log('✅ Showing all', allTours.length, 'tours');
    displayTours(allTours);
}

// Display tours in the grid
function displayTours(tours) {
    const grid = document.getElementById('offers_grid');

    if (tours.length === 0) {
        displayNoResults();
        return;
    }

    // Get rating class
    const getRatingClass = (rating) => {
        if (rating >= 4.7) return 'rating_5';
        if (rating >= 4.3) return 'rating_4';
        if (rating >= 4.0) return 'rating_3';
        return 'rating_3';
    };

    console.log('Displaying', tours.length, 'tours');

    // Create HTML for each tour
    grid.innerHTML = tours.map(tour => {
        // SIMPLIFIED IMAGE LOGIC: Trust the backend!
        const tourImage = tour.image || 'images/offer_1.jpg';

        // Get next available date for this tour
        const nextAvailableDate = getNextAvailableDate(tour);

        // Create star rating HTML
        let starsHTML = '';
        for (let i = 0; i < 5; i++) {
            starsHTML += '<i></i>';
        }

        // Get first review count
        const reviewCount = tour.reviews && tour.reviews.length > 0 ? tour.reviews.length : 0;

        // Find agent info
        const agent = allAgents.find(a => a.id === tour.agentId);
        const agentName = agent ? agent.name : (tour.tourCompany || 'Local Agent');

        return `
            <div class="offers_item ${getRatingClass(tour.rating)}">
                <div class="row">
                    <div class="col-lg-1 temp_col"></div>
                    <div class="col-lg-3 col-1680-4">
                        <div class="offers_image_container" style="position:relative;">
                            <div class="offers_image_background" style="background-image:url(${tourImage})"></div>
                            <div style="position:absolute; top:12px; left:12px; z-index:5;">
                                <a href="#" class="quick_book_btn" data-id="${tour.id}" style="background:#e67e22;color:#fff;padding:6px 10px;border-radius:4px;font-weight:700;text-decoration:none;">BOOK NOW</a>
                            </div>
                            <div class="offer_name"><a href="single_listing.html?id=${tour.id}">${tour.title}</a></div>
                        </div>
                    </div>
                    <div class="col-lg-8">
                        <div class="offers_content">
                            <div class="offers_price">₹${tour.price.toLocaleString()}<span>per package</span></div>
                            <div class="rating_r rating_r_${Math.floor(tour.rating)} offers_rating" data-rating="${Math.floor(tour.rating)}">
                                ${starsHTML}
                            </div>
                            <p class="offers_text">${tour.description}</p>
                            <div class="offers_icons">
                                <ul class="offers_icons_list">
                                    <li class="offers_icons_item" title="Duration"><i class="fa fa-clock-o"></i> ${tour.duration}</li>
                                    <li class="offers_icons_item" title="Location"><i class="fa fa-map-marker"></i> ${tour.destination}</li>
                                    <li class="offers_icons_item" title="Local Agent Provider"><i class="fa fa-briefcase" style="color: #667eea;"></i> <span style="font-weight: 700; color: #667eea;">Agent:</span> <span style="color: #2d2c2c;">${agentName}</span></li>
                                    <li class="offers_icons_item" title="Max People"><i class="fa fa-users"></i> Max ${tour.maxPeople}</li>
                                    <li class="offers_icons_item" title="Next Available Date"><i class="fa fa-calendar"></i> <strong style="color: #e67e22;">Next: ${nextAvailableDate}</strong></li>
                                </ul>
                            </div>
                            <div class="d-flex">
                                <div class="button book_button mr-2"><a href="single_listing.html?id=${tour.id}">view details<span></span><span></span><span></span></a></div>
                                <div class="button book_now_button"><a href="#" class="quick_book_btn" data-id="${tour.id}">book now<span></span><span></span><span></span></a></div>
                            </div>
                            <div class="offer_reviews">
                                <div class="offer_reviews_content">
                                    <div class="offer_reviews_title">excellent</div>
                                    <div class="offer_reviews_subtitle">${reviewCount} reviews</div>
                                </div>
                                <div class="offer_reviews_rating text-center">${tour.rating.toFixed(1)}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Reinitialize Isotope if available (destroy previous instance first)
    try {
        if (window.jQuery && window.jQuery.fn && window.jQuery.fn.isotope) {
            console.log('🔄 Reinitializing Isotope after render');
            const $grid = window.jQuery('.offers_grid');
            // destroy existing instance to avoid duplicates
            try { $grid.isotope('destroy'); } catch (err) { /* ignore if not initialized */ }
            $grid.isotope({
                itemSelector: '.offers_item',
                getSortData: {
                    price: function (itemElement) {
                        const priceEle = window.jQuery(itemElement).find('.offers_price').text().replace('₹', '').replace(/,/g, '');
                        return parseFloat(priceEle) || 0;
                    },
                    name: '.offer_name',
                    stars: function (itemElement) {
                        const starsEle = window.jQuery(itemElement).find('.offers_rating');
                        return parseInt(starsEle.attr('data-rating')) || 0;
                    }
                },
                animationOptions: {
                    duration: 750,
                    easing: 'linear',
                    queue: false
                }
            });
            console.log('✅ Isotope reinitialized after render');
        }
    } catch (e) {
        console.warn('Isotope reinit failed:', e);
    }

    // DEBUG: show a visible banner with number of tours rendered and titles (only on offers.html)
    try {
        // Only show debug banner on offers.html, not on carrentals.html
        const currentPage = window.location.pathname;
        if (currentPage.includes('offers.html') || currentPage === '/' || currentPage.endsWith('/')) {
            const debugId = 'offers_render_debug_banner';
            // remove existing debug banner if present
            const existing = document.getElementById(debugId);
            if (existing) existing.remove();

            const debugDiv = document.createElement('div');
            debugDiv.id = debugId;
            debugDiv.style.cssText = 'background:#fff3cd;border:2px solid #ffeeba;padding:10px;margin:10px 0;border-radius:6px;color:#856404;font-weight:600;';
            const titles = tours.map(t => t.title).join(' • ');
            debugDiv.innerText = `Rendered ${tours.length} tour(s): ${titles}`;
            // insert debug banner before grid content
            grid.parentNode.insertBefore(debugDiv, grid);
        }
    } catch (e) {
        console.warn('Debug banner failed:', e);
    }

    // Wire quick-book button handlers (delegate)
    try {
        document.querySelectorAll('.quick_book_btn').forEach(btn => btn.addEventListener('click', function (e) {
            e.preventDefault();
            const id = this.getAttribute('data-id');
            openQuickBookModal(id);
        }));
    } catch (e) {
        console.warn('Quick book binding failed:', e);
    }
}

// Display no results message
function displayNoResults() {
    const grid = document.getElementById('offers_grid');
    grid.innerHTML = `
        <div style="text-align: center; padding: 60px 20px; width: 100%;">
            <h2 style="color: #666;">No tours found matching your criteria</h2>
            <p style="color: #999; margin-top: 10px;">Try adjusting your filters and search again</p>
            <button type="button" class="button" onclick="resetFilters()" style="margin-top: 20px;">
                Clear Filters
                <span></span><span></span><span></span>
            </button>
        </div>
    `;
}

// Open quick book modal and populate fields
function openQuickBookModal(listingId) {
    if (!listingId) return;
    // Fetch listing details
    fetch('/api/listings/' + listingId)
        .then(res => res.json())
        .then(listing => {
            // Title
            document.getElementById('qb_listing_title').value = listing.title || listing.destination || '';

            // Populate date ranges
            const dateSelect = document.getElementById('qb_date_range');
            dateSelect.innerHTML = '';
            const today = new Date(); today.setHours(0, 0, 0, 0);
            let defaultIndex = 0;
            (listing.availableDates || []).forEach((r, idx) => {
                const opt = document.createElement('option');
                opt.value = r;
                opt.text = r;
                dateSelect.appendChild(opt);
                // choose first future range as default
                const start = new Date(r.split(' to ')[0]);
                if (start >= today && defaultIndex === 0) defaultIndex = idx;
            });
            if (dateSelect.options.length > 0) dateSelect.selectedIndex = defaultIndex;

            // Clear personal fields
            ['qb_name', 'qb_email', 'qb_phone', 'qb_notes'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });

            // store listing id on the form for submit
            const form = document.getElementById('quickBookForm');
            form.setAttribute('data-listing-id', listingId);

            // show modal (bootstrap)
            try { $('#quickBookModal').modal('show'); } catch (e) { alert('Ready to book: ' + listing.title); }
        })
        .catch(err => { console.error('Failed to load listing for booking', err); alert('Could not load listing details'); });
}

// Handle quick book form submission
document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('quickBookForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const listingId = form.getAttribute('data-listing-id');
        const listingTitle = document.getElementById('qb_listing_title').value;
        const dateRange = document.getElementById('qb_date_range').value;
        const name = document.getElementById('qb_name').value;
        const email = document.getElementById('qb_email').value;
        const phone = document.getElementById('qb_phone').value;
        const adults = document.getElementById('qb_adults').value;
        const children = document.getElementById('qb_children').value;
        const notes = document.getElementById('qb_notes').value;

        if (!listingId || !dateRange || !name || !email) {
            alert('Please complete the required fields.');
            return;
        }

        const payload = {
            listingId: listingId,
            listingTitle: listingTitle,
            dateRange: dateRange,
            name: name,
            email: email,
            phone: phone,
            adults: adults,
            children: children,
            notes: notes
        };

        fetch('/api/bookings', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        })
            .then(res => { if (!res.ok) throw new Error('Booking failed'); return res.json(); })
            .then(data => {
                alert('✅ Booking request sent! Reference: ' + data.booking.id + '\\n\\nView your booking in your profile dashboard.');
                try { $('#quickBookModal').modal('hide'); } catch (e) { }
            })
            .catch(err => { console.error(err); alert('Booking failed, please try again later.'); });
    });
});

// 🆕 Counter functions for Adults/Children increment/decrement buttons
function incrementCounter(fieldId) {
    const input = document.getElementById(fieldId);
    if (!input) return;
    const currentValue = parseInt(input.value) || 0;
    const maxValue = parseInt(input.getAttribute('max')) || 50;
    if (currentValue < maxValue) {
        input.value = currentValue + 1;
    }
}

function decrementCounter(fieldId) {
    const input = document.getElementById(fieldId);
    if (!input) return;
    const currentValue = parseInt(input.value) || 0;
    const minValue = parseInt(input.getAttribute('min')) || 0;
    if (currentValue > minValue) {
        input.value = currentValue - 1;
    }
}
