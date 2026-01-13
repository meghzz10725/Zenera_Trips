// Car Rental Search & Filtering Logic

// Car rental data with seat counts and types
const carRentals = [
    { id: 1, name: 'Economy Car', type: 'Economy Car', seats: 4, price: 12, image: 'images/car1.jpg', description: 'Perfect for solo travelers and couples. Fuel-efficient and easy to navigate.' },
    { id: 2, name: 'SUV', type: 'SUV', seats: 7, price: 14, image: 'images/car2.jpg', description: 'Spacious and comfortable for family trips. Great visibility and powerful engine.' },
    { id: 3, name: 'Sedan Premium', type: 'Sedan Premium', seats: 5, price: 16, image: 'images/car3.jpg', description: 'Luxury and comfort combined. Premium interiors with advanced features.' },
    { id: 4, name: 'Hatchback', type: 'Hatchback', seats: 10, price: 18, image: 'images/car4.jpg', description: 'Compact and agile. Perfect for city exploration with excellent mileage.' },
    { id: 5, name: 'Minivan', type: 'Minivan', seats: 6, price: 13, image: 'images/car5.jpg', description: 'Perfect for large groups. Spacious with ample luggage space.' },
    { id: 6, name: 'Luxury Sedan', type: 'Luxury Sedan', seats: 5, price: 17, image: 'images/car6.jpg', description: 'Premium experience with top-tier comfort and features.' }
];

// Initialize event listeners
document.addEventListener('DOMContentLoaded', function () {
    const searchBtn = document.getElementById('car_search_btn');
    const resetBtn = document.getElementById('car_reset_btn');

    if (searchBtn) {
        searchBtn.addEventListener('click', performCarRentalSearch);
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', resetCarRentalSearch);
    }

    // Load all cars by default on page load
    displayAllCars();
});

// Display all cars on initial page load
function displayAllCars() {
    const defaultSearchData = {
        pickup: '',
        drop: '',
        startDate: '',
        endDate: '',
        visitingLocations: '',
        vehicleType: '',
        numberOfPeople: 0
    };
    displaySearchResults(carRentals, defaultSearchData);
}

// Perform car rental search and filtering
function performCarRentalSearch() {
    // Collect form data
    const searchData = {
        pickup: document.getElementById('pickup_location').value,
        drop: document.getElementById('drop_location').value,
        startDate: document.getElementById('start_date').value,
        endDate: document.getElementById('end_date').value,
        visitingLocations: document.getElementById('visiting_locations').value,
        vehicleType: document.getElementById('vehicle_type').value,
        numberOfPeople: parseInt(document.getElementById('number_of_people').value) || 0
    };

    // Validate inputs
    if (!searchData.pickup || !searchData.drop || !searchData.startDate || !searchData.endDate) {
        alert('Please fill in all required fields (Pickup, Drop, Start Date, End Date)');
        return;
    }

    if (searchData.numberOfPeople <= 0) {
        alert('Please enter number of people');
        return;
    }

    // Filter cars based on criteria
    const filteredCars = filterAvailableCars(searchData);

    if (filteredCars.length === 0) {
        alert('No vehicles available matching your criteria. Please adjust your search.');
        displaySearchResults([], searchData);
        return;
    }

    // Display results
    alert(`Found ${filteredCars.length} available vehicles for your search!`);
    displaySearchResults(filteredCars, searchData);

    // Display filtered cars
    displayCars(filteredCars, searchData);
}

// Filter available cars based on search criteria
function filterAvailableCars(searchData) {
    return carRentals.filter(car => {
        // Filter by number of seats
        if (searchData.numberOfPeople > 0 && car.seats < searchData.numberOfPeople) {
            return false;
        }

        // Filter by vehicle type (if selected)
        if (searchData.vehicleType && car.type !== searchData.vehicleType) {
            return false;
        }

        return true;
    });
}

// Display filtered search results
function displaySearchResults(filteredCars, searchData) {
    const resultsContainer = document.querySelector('.offers_grid');

    if (!resultsContainer) {
        console.log('No results container found');
        return;
    }

    // Clear existing content
    resultsContainer.innerHTML = '';

    if (filteredCars.length === 0) {
        resultsContainer.innerHTML = '<div style="grid-column: 1/-1; padding: 40px; text-align: center; color: #666;"><p>No vehicles found. Please adjust your search or browse all vehicles.</p></div>';
        return;
    }

    // Display each filtered car
    filteredCars.forEach(car => {
        const dateRange = searchData.startDate && searchData.endDate ? `${searchData.startDate} to ${searchData.endDate}` : 'Select dates';
        const route = searchData.pickup && searchData.drop ? `${searchData.pickup} → ${searchData.drop}` : 'Add locations';

        const carHTML = `
            <div class="offers_item">
                <div class="row">
                    <div class="col-lg-1 temp_col"></div>
                    <div class="col-lg-3 col-1680-4">
                        <div class="offers_image_container" style="position:relative;">
                            <div class="offers_image_background" style="background-image:url(${car.image})"></div>
                            <div class="offer_name"><a href="#">${car.name}</a></div>
                        </div>
                    </div>
                    <div class="col-lg-8">
                        <div class="offers_content">
                            <div class="offers_price">₹${car.price.toLocaleString()}<span>per km</span></div>
                            <p class="offers_text">${car.description}</p>
                            <div class="offers_icons">
                                <ul class="offers_icons_list">
                                    <li class="offers_icons_item"><i class="fa fa-car"></i> ${car.type}</li>
                                    <li class="offers_icons_item"><i class="fa fa-users"></i> ${car.seats} Seats</li>
                                    <li class="offers_icons_item"><i class="fa fa-calendar"></i> ${dateRange}</li>
                                    <li class="offers_icons_item"><i class="fa fa-map-marker"></i> ${route}</li>
                                </ul>
                            </div>
                            <div class="d-flex">
                                <div class="button book_button mr-2"><a href="#">view details<span></span><span></span><span></span></a></div>
                                <div class="button car_book_now_button"><a href="#" class="quick_book_btn_search" data-car='${JSON.stringify({ ...car, searchData })}'>book now<span></span><span></span><span></span></a></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        resultsContainer.innerHTML += carHTML;
    });

    // Wire up book now buttons
    document.querySelectorAll('.quick_book_btn_search').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            const data = JSON.parse(this.getAttribute('data-car'));
            handleCarBooking(data);
        });
    });
}

// Handle car booking
function handleCarBooking(data) {
    const searchData = data.searchData;

    if (!searchData.pickup || !searchData.drop || !searchData.startDate || !searchData.endDate) {
        alert('Please fill in search details first before booking!');
        return;
    }

    sendRideRequestToBackend(searchData);
}

// Send ride request to backend (to 10 drivers)
function sendRideRequestToBackend(searchData) {
    // Get user info from auth if logged in
    const userData = typeof getUser === 'function' ? getUser() : null;

    const rideData = {
        pickup: searchData.pickup,
        drop: searchData.drop,
        startDate: searchData.startDate,
        endDate: searchData.endDate,
        visitingLocations: searchData.visitingLocations,
        vehicleType: searchData.vehicleType,
        passengers: searchData.numberOfPeople,
        // Add customer data (from user if logged in, else prompt)
        customerName: userData ? userData.name : (prompt('Enter your name:') || 'Guest'),
        customerEmail: userData ? userData.email : (prompt('Enter your email:') || ''),
        customerPhone: userData ? userData.phone : (prompt('Enter your phone:') || '')
    };

    fetch('/api/ride-request', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(localStorage.getItem('authToken') ? { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } : {})
        },
        body: JSON.stringify(rideData)
    })
        .then(response => response.json())
        .then(data => {
            if (data.ok && data.rideRequestId) {
                alert(`✅ Booking request sent! Reference: ${data.rideRequestId}\n\nView your booking in your profile dashboard.`);
            } else {
                alert('✅ Ride request received! Our team will process it shortly.');
            }
        })
        .catch(error => {
            console.error('Error sending ride request:', error);
            alert('❌ Failed to send ride request. Please try again.');
        });
}

// Reset search form
function resetCarRentalSearch() {
    document.getElementById('pickup_location').value = '';
    document.getElementById('drop_location').value = '';
    document.getElementById('start_date').value = '';
    document.getElementById('end_date').value = '';
    document.getElementById('visiting_locations').value = '';
    document.getElementById('vehicle_type').value = '';
    document.getElementById('number_of_people').value = '';

    // Display all cars
    displayAllCars();
}
