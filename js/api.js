/* Comprehensive Frontend API Module for Travelix
   - Contact form submission: POST /api/contact
   - Dynamic content loading: GET /api/blog, /api/offers, /api/listings, /api/testimonials, /api/about
   - Works on all pages
*/

$(document).ready(function () {
    'use strict';

    // ===== CONTACT FORM HANDLER =====
    function initContactForm() {
        var $form = $('#contact_form');
        if ($form.length) {
            // Prefill for booking flow via query string or sessionStorage
            (function prefillFromBooking() {
                var params = new URLSearchParams(window.location.search);
                var listing = params.get('listing');
                var range = params.get('range');
                try {
                    if (!listing && sessionStorage.getItem('selectedListing')) {
                        var sel = JSON.parse(sessionStorage.getItem('selectedListing'));
                        listing = listing || sel.id;
                        range = range || sel.dateRange;
                    }
                } catch (e) { /* ignore */ }

                if (listing && range) {
                    // Fetch listing title to prefill subject/message
                    fetch('/api/listings/' + listing)
                        .then(function (res) { return res.json(); })
                        .then(function (listingData) {
                            $('#contact_form_subject').val('Booking Request: ' + (listingData.title || listingData.destination || ''));
                            $('#contact_form_message').val('I would like to book "' + (listingData.title || listingData.destination || '') + '" for dates: ' + decodeURIComponent(range) + '. Please confirm availability.');
                        })
                        .catch(function () {
                            $('#contact_form_subject').val('Booking Request');
                            $('#contact_form_message').val('I would like to book listing #' + listing + ' for ' + decodeURIComponent(range));
                        });
                }
            })();

            $form.on('submit', function (e) {
                e.preventDefault();

                var payload = {
                    name: $('#contact_form_name').val() || '',
                    email: $('#contact_form_email').val() || '',
                    subject: $('#contact_form_subject').val() || '',
                    message: $('#contact_form_message').val() || ''
                };

                if (!payload.name || !payload.email || !payload.message) {
                    alert('Please fill in name, email and message.');
                    return;
                }

                // If booking present in query or session, send to /api/bookings
                var params = new URLSearchParams(window.location.search);
                var listing = params.get('listing');
                var range = params.get('range');
                try {
                    if (!listing && sessionStorage.getItem('selectedListing')) {
                        var sel = JSON.parse(sessionStorage.getItem('selectedListing'));
                        listing = listing || sel.id;
                        range = range || sel.dateRange;
                    }
                } catch (e) { /* ignore */ }

                if (listing && range) {
                    // Post booking
                    fetch('/api/listings/' + listing)
                        .then(function (res) { return res.json(); })
                        .then(function (listingData) {
                            var bookingPayload = {
                                listingId: listing,
                                listingTitle: listingData.title || listingData.destination,
                                dateRange: decodeURIComponent(range),
                                name: payload.name,
                                email: payload.email,
                                phone: payload.phone || '',
                                adults: payload.adults || 1,
                                children: payload.children || 0,
                                notes: payload.message
                            };

                            return fetch('/api/bookings', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(bookingPayload)
                            });
                        })
                        .then(function (res) { if (!res.ok) throw new Error('Booking failed'); return res.json(); })
                        .then(function (data) {
                            alert('Booking request sent! We have emailed a confirmation. Reference: ' + data.booking.id);
                            sessionStorage.removeItem('selectedListing');
                            $form[0].reset();
                            window.location.href = 'index.html';
                        })
                        .catch(function (err) { console.error(err); alert('Sorry, booking failed. Please try again.'); });
                    return;
                }

                // Otherwise, default contact submit
                fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                })
                    .then(function (res) {
                        if (!res.ok) throw new Error('Network response was not ok');
                        return res.json();
                    })
                    .then(function (data) {
                        alert('Message sent — thank you!');
                        $form[0].reset();
                    })
                    .catch(function (err) {
                        console.error(err);
                        alert('Sorry, there was a problem sending your message.');
                    });
            });
        }
    }

    // ===== LOAD TESTIMONIALS =====
    function loadTestimonials() {
        fetch('/api/testimonials')
            .then(function (res) { return res.json(); })
            .then(function (data) {
                console.log('Testimonials loaded:', data);
                // Find testimonial containers and populate them
                var $testContainer = $('.test_slider');
                if ($testContainer.length && data.length > 0) {
                    $testContainer.empty();
                    data.forEach(function (test) {
                        var html = `
                            <div class="owl-item">
                                <div class="test_item">
                                    <div class="test_image"><img src="${test.image}" alt=""></div>
                                    <div class="test_icon"><img src="${test.icon}" alt=""></div>
                                    <div class="test_content_container">
                                        <div class="test_content">
                                            <div class="test_item_info">
                                                <div class="test_name">${test.name}</div>
                                                <div class="test_date">${test.date}</div>
                                            </div>
                                            <div class="test_quote_title">" ${test.quote} "</div>
                                            <p class="test_quote_text">${test.text}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                        $testContainer.append(html);
                    });
                    // Reinitialize Owl Carousel if it exists
                    if ($testContainer.hasClass('owl-carousel')) {
                        $testContainer.trigger('destroy.owl.carousel');
                        $testContainer.owlCarousel({
                            loop: true,
                            nav: false,
                            dots: false,
                            smartSpeed: 1200,
                            margin: 30,
                            responsive: {
                                0: { items: 1 },
                                480: { items: 1 },
                                768: { items: 2 },
                                992: { items: 3 }
                            }
                        });
                    }
                }
            })
            .catch(function (err) { console.error('Error loading testimonials:', err); });
    }

    // ===== LOAD BLOG POSTS =====
    function loadBlogPosts() {
        // Try backend API first; if it fails (e.g., using Live Server), fall back to static data file
        fetch('/api/blog')
            .then(function (res) {
                if (!res.ok) throw new Error('API not available');
                return res.json();
            })
            .catch(function () {
                // Fallback to static JSON file when backend isn't running
                return fetch('data/blog.json').then(function (r) { return r.json(); });
            })
            .then(function (data) {
                console.log('Blog posts loaded:', data);
                var $blogContainer = $('.blog_post_container');
                if ($blogContainer.length && data.length > 0) {
                    $blogContainer.empty();
                    data.forEach(function (post) {
                        var html = `
                            <div class="blog_post">
                                <div class="blog_post_image">
                                    <img src="${post.image}" alt="">
                                    <div class="blog_post_date d-flex flex-column align-items-center justify-content-center">
                                        <div class="blog_post_day">${post.day}</div>
                                        <div class="blog_post_month">${post.month}</div>
                                    </div>
                                </div>
                                <div class="blog_post_meta">
                                    <ul>
                                        <li class="blog_post_meta_item"><a href="">by ${post.author}</a></li>
                                        <li class="blog_post_meta_item"><a href="">${post.category}</a></li>
                                        <li class="blog_post_meta_item"><a href="">${post.comments} Comments</a></li>
                                    </ul>
                                </div>
                                <div class="blog_post_title"><a href="#">${post.title}</a></div>
                                <div class="blog_post_text">
                                    <p>${post.excerpt}</p>
                                </div>
                                <div class="blog_post_link"><a href="#">read more</a></div>
                            </div>
                        `;
                        $blogContainer.append(html);
                    });
                }
            })
            .catch(function (err) { console.error('Error loading blog posts:', err); });
    }

    // ===== LOAD OFFERS =====
    function loadOffers() {
        fetch('/api/offers')
            .then(function (res) { return res.json(); })
            .then(function (data) {
                console.log('Offers loaded:', data);
                var $offersGrid = $('.offers_grid');
                if ($offersGrid.length && data.length > 0) {
                    $offersGrid.empty();
                    data.forEach(function (offer) {
                        var html = `
                                <div class="col-lg-6 offers_col">
                                    <div class="offers_item">
                                        <div class="row">
                                            <div class="col-lg-6">
                                                <div class="offers_image_container">
                                                    <div class="offers_image_background" style="background-image:url(${offer.image})"></div>
                                                    <div class="offer_name">${offer.name}</div>
                                                </div>
                                            </div>
                                            <div class="col-lg-6">
                                                <div class="offers_content">
                                                    <div class="offers_price">
                                                        <span>Starting from</span>
                                                        ${offer.currency}${offer.price}
                                                    </div>
                                                    <p class="offers_text">${offer.description}</p>
                                                    <div class="offers_actions d-flex align-items-center">
                                                        <div class="offers_link mr-3"><a href="single_listing.html?id=${offer.id}">view details</a></div>
                                                        <div class="button small_button"><a href="#">book<span></span><span></span><span></span></a></div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            `;
                        $offersGrid.append(html);
                    });
                    // Reinitialize Isotope if present
                    if (typeof jQuery.fn.isotope === 'function') {
                        $offersGrid.isotope('reloadItems').isotope();
                    }
                }
            })
            .catch(function (err) { console.error('Error loading offers:', err); });
    }

    // ===== LOAD LISTINGS =====
    function loadListings() {
        fetch('/api/listings')
            .then(function (res) { return res.json(); })
            .then(function (data) {
                console.log('Listings loaded:', data);
                // Load listings into index page intro section
                var $introItems = $('.intro_items');
                if ($introItems.length && data.length > 0) {
                    $introItems.empty();
                    data.forEach(function (listing) {
                        var html = `
                            <div class="col-lg-4 intro_col">
                                <div class="intro_item">
                                    <div class="intro_item_overlay"></div>
                                    <div class="intro_item_background" style="background-image:url(${listing.image})"></div>
                                    <div class="intro_item_content d-flex flex-column align-items-center justify-content-center">
                                        <div class="button intro_button"><div class="button_bcg"></div><a href="single_listing.html?id=${listing.id}">see more<span></span><span></span><span></span></a></div>
                                        <div class="intro_center text-center">
                                            <h1>${listing.destination}</h1>
                                            <div class="intro_price">From $${listing.price}</div>
                                            <div class="rating rating_${listing.stars}">
                                                <i class="fa fa-star"></i>
                                                <i class="fa fa-star"></i>
                                                <i class="fa fa-star"></i>
                                                <i class="fa fa-star"></i>
                                                <i class="fa fa-star"></i>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                        $introItems.append(html);
                    });
                }
            })
            .catch(function (err) { console.error('Error loading listings:', err); });
    }

    // ===== LOAD SINGLE LISTING DETAIL =====
    function loadListingDetail() {
        var urlParams = new URLSearchParams(window.location.search);
        var id = urlParams.get('id');
        if (!id) return;

        fetch('/api/listings/' + id)
            .then(function (res) { return res.json(); })
            .then(function (listing) {
                console.log('Listing detail loaded:', listing);

                // Title
                var $title = $('h1.hotel_title');
                if ($title.length) $title.text(listing.title);

                // Location
                var $loc = $('.hotel_location');
                if ($loc.length) $loc.text(listing.location || listing.destination || '');

                // Main image
                var $mainImg = $('.hotel_image img');
                if ($mainImg.length) $mainImg.attr('src', listing.image || 'images/listing_hotel.jpg');

                // Rating and reviews
                try {
                    $('.hotel_review_title').text(listing.rating >= 4.5 ? 'excellent' : 'very good');
                    $('.hotel_review_subtitle').text((listing.reviews && listing.reviews.length) ? (listing.reviews.length + ' reviews') : '0 reviews');
                    $('.hotel_review_rating').text(listing.rating ? listing.rating.toFixed(1) : '0.0');
                } catch (e) { /* ignore */ }

                // Description + itinerary + inclusions
                var $infoText = $('.hotel_info_text');
                if ($infoText.length) {
                    var html = '';
                    html += `<p>${listing.description || ''}</p>`;
                    if (listing.itinerary && listing.itinerary.length) {
                        html += '<h3>Itinerary</h3><ol>' + listing.itinerary.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ol>';
                    }
                    if (listing.inclusions && listing.inclusions.length) {
                        html += '<h3>Inclusions</h3><ul>' + listing.inclusions.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>';
                    }
                    $infoText.html(html);
                }

                // Available date ranges - insert after hotel_info_text
                try {
                    var datesHtml = '<div class="available_dates"><h3>Available Dates</h3><ul>' +
                        (listing.availableDates || []).map(function (r) { return '<li>' + r + ' <button class="button small_button book_range" data-range="' + r + '" data-id="' + listing.id + '">Book this date</button></li>'; }).join('') +
                        '</ul></div>';
                    $('.hotel_info_text').append(datesHtml);
                } catch (e) { /* ignore */ }

                // Populate gallery (owl-carousel)
                var $slider = $('.hotel_slider');
                if ($slider.length) {
                    var $carousel = $slider.find('.owl-carousel');
                    if ($carousel.length) {
                        $carousel.empty();
                        var gallery = listing.gallery && listing.gallery.length ? listing.gallery : [listing.image];
                        gallery.forEach(function (img) {
                            var item = `<div class="owl-item"><a class="colorbox cboxElement" href="${img}"><img src="${img}" alt="${listing.title}"></a></div>`;
                            $carousel.append(item);
                        });
                        // Re-init carousel/lightbox (single_listing_custom will initialize on ready, but re-trigger here)
                        try {
                            $carousel.trigger('destroy.owl.carousel');
                        } catch (e) { /* ignore */ }
                        $carousel.owlCarousel({
                            loop: true,
                            nav: false,
                            dots: false,
                            margin: 16,
                            responsive: { 0: { items: 2 }, 320: { items: 3 }, 480: { items: 4 }, 575: { items: 5 }, 768: { items: 7 }, 992: { items: 8 }, 1199: { items: 9 } }
                        });
                        // Re-init colorbox
                        try { $('.colorbox').colorbox({ rel: 'colorbox' }); } catch (e) { /* ignore */ }
                    }
                }

                // Wire booking buttons for date ranges
                $(document).off('click', '.book_range');
                $(document).on('click', '.book_range', function (e) {
                    e.preventDefault();
                    var range = $(this).data('range');
                    var lid = $(this).data('id');
                    // Store selection in sessionStorage and navigate to a booking flow or open a booking modal
                    sessionStorage.setItem('selectedListing', JSON.stringify({ id: lid, dateRange: range }));
                    // For now, navigate to contact page prefilled (or simply show alert)
                    window.location.href = 'contact.html?listing=' + lid + '&range=' + encodeURIComponent(range);
                });

            })
            .catch(function (err) { console.error('Error loading listing detail:', err); });
    }

    // ===== LOAD ABOUT CONTENT =====
    function loadAbout() {
        fetch('/api/about')
            .then(function (res) { return res.json(); })
            .then(function (about) {
                console.log('About loaded:', about);
                var $introContent = $('.intro_content');
                if ($introContent.length) {
                    var html = `
                        <div class="intro_title">${about.intro}</div>
                        <p class="intro_text">${about.description}</p>
                        <div class="button intro_button"><div class="button_bcg"></div><a href="#">explore now<span></span><span></span><span></span></a></div>
                    `;
                    $introContent.html(html);
                }
            })
            .catch(function (err) { console.error('Error loading about:', err); });
    }

    // ===== INITIALIZE ALL =====
    initContactForm();
    loadTestimonials();
    loadBlogPosts();
    // loadOffers() is disabled because offers page now displays tour packages from /api/listings
    // loadListings(); // Disabled to prevent duplicate static content on index page
    loadListingDetail();
    loadAbout();
});

