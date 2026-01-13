// Carrentals Ride-Sharing Search & Booking

let searchCache = {
    pickup: '',
    drop: '',
    startDate: '',
    endDate: '',
    visitingLocations: '',
    vehicleType: '',
    passengers: 0
};

let availableDrivers = [];

function searchRides() {
    const pickup = document.getElementById('pickup_location')?.value;
    const drop = document.getElementById('drop_location')?.value;
    const startDate = document.getElementById('start_date')?.value;
    const endDate = document.getElementById('end_date')?.value;
    const visitingLocations = document.getElementById('visiting_locations')?.value || '';
    const vehicleType = document.getElementById('vehicle_type')?.value || '';
    const passengers = parseInt(document.getElementById('number_of_people')?.value || '1');

    if (!pickup || !drop || !startDate || !endDate) {
        alert('Please fill in all required fields');
        return;
    }

    try {
        // Fetch all drivers
        fetch('/api/drivers')
            .then(res => res.json())
            .then(data => {
                // Filter drivers based on criteria
                const filtered = data.filter(d =>
                    (vehicleType === '' || d.vehicleType === vehicleType) &&
                    d.maxSeats >= passengers &&
                    d.available
                );

                if (filtered.length === 0) {
                    alert('No drivers available for your criteria');
                    return;
                }

                // Cache search details for later booking
                searchCache = {
                    pickup,
                    drop,
                    startDate,
                    endDate,
                    visitingLocations,
                    vehicleType,
                    passengers
                };

                availableDrivers = filtered;
                displayFilteredByCategory(filtered);
                alert(`Found ${filtered.length} available driver(s)!`);
            })
            .catch(err => {
                console.error('Error fetching drivers:', err);
                alert('Error loading drivers');
            });
    } catch (e) {
        console.error('Search failed:', e);
        alert('Search failed. Please try again.');
    }
}

// Car rental static data for display purposes
const carRentalsData = {
    'Economy Car': {
        image: 'images/car1.jpg',
        description: 'Perfect for solo travelers and couples. Fuel-efficient and easy to navigate.',
        price: 1500
    },
    'SUV': {
        image: 'images/car2.jpg',
        description: 'Spacious and comfortable for family trips. Great visibility and powerful engine.',
        price: 3000
    },
    'Sedan Premium': {
        image: 'images/car3.jpg',
        description: 'Luxury and comfort combined. Premium interiors with advanced features.',
        price: 2000
    },
    'Hatchback': {
        image: 'images/car4.jpg',
        description: 'Compact and agile. Perfect for city exploration with excellent mileage.',
        price: 1200
    }
};

function displayFilteredByCategory(drivers) {
    const grid = document.getElementById('offers_grid');
    if (!grid) return;

    grid.innerHTML = '';

    if (!drivers || drivers.length === 0) {
        grid.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #999;">
                <h3>No drivers available for your criteria</h3>
                <p>Try adjusting vehicle type or passenger count</p>
            </div>
        `;
        return;
    }

    // Group drivers by vehicle type
    const groupedByType = {};
    drivers.forEach(driver => {
        if (!groupedByType[driver.vehicleType]) {
            groupedByType[driver.vehicleType] = [];
        }
        groupedByType[driver.vehicleType].push(driver);
    });

    // Display one card per vehicle category using the original list layout
    Object.entries(groupedByType).forEach(([vehicleType, driversOfType]) => {
        const staticData = carRentalsData[vehicleType] || {
            image: 'images/offer_1.jpg',
            description: 'Reliable and comfortable transportation.',
            price: 0
        };

        const driverCount = driversOfType.length;
        const avgRating = (driversOfType.reduce((sum, d) => sum + d.avgRating, 0) / driverCount).toFixed(1);
        const maxSeats = driversOfType[0].maxSeats;

        // Use current search criteria for display, or defaults if not searching
        const displayPickup = searchCache.pickup || 'Any';
        const displayDrop = searchCache.drop || 'Any';
        const displayDate = (searchCache.startDate && searchCache.endDate) ? `${searchCache.startDate} to ${searchCache.endDate}` : 'Flexible Dates';

        const card = document.createElement('div');
        card.className = 'offers_item rating_4';

        card.innerHTML = `
            <div class="row">
                <div class="col-lg-1 temp_col"></div>
                <div class="col-lg-3 col-1680-4">
                    <div class="offers_image_container">
                        <div class="offers_image_background" style="background-image:url(${staticData.image})"></div>
                        <div class="offer_name"><a href="#">${vehicleType}</a></div>
                    </div>
                </div>
                <div class="col-lg-8">
                    <div class="offers_content">
                        <div class="offers_price">₹${staticData.price.toLocaleString()}<span>per day</span></div>
                        <div class="rating_r rating_r_4 offers_rating" data-rating="4">
                            <i></i><i></i><i></i><i></i><i></i>
                        </div>
                        <p class="offers_text">${staticData.description}</p>
                        <div class="offers_icons">
                            <ul class="offers_icons_list">
                                <li class="offers_icons_item"><i class="fa fa-car"></i> ${driverCount} Driver(s)</li>
                                <li class="offers_icons_item"><i class="fa fa-users"></i> ${maxSeats} Seats</li>
                                <li class="offers_icons_item"><i class="fa fa-calendar"></i> ${displayDate}</li>
                                <li class="offers_icons_item"><i class="fa fa-map-marker"></i> ${displayPickup} → ${displayDrop}</li>
                            </ul>
                        </div>
                        <div class="button book_button"><a href="javascript:bookVehicleCategory('${vehicleType}')">book now<span></span><span></span><span></span></a></div>
                    </div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

async function bookVehicleCategory(vehicleType) {
    // Ensure search criteria are present
    if (!searchCache.pickup || !searchCache.drop || !searchCache.startDate) {
        alert('Please enter your travel details (Pickup, Drop, Dates) and click Search before booking.');
        return;
    }

    // Get customer details when booking
    const customerName = prompt('Enter your name:');
    if (!customerName) return;

    const customerEmail = prompt('Enter your email:');
    if (!customerEmail) return;

    const customerPhone = prompt('Enter your phone number:');
    if (!customerPhone) return;

    try {
        // Get all drivers of this vehicle category
        const driversOfCategory = availableDrivers.filter(d => d.vehicleType === vehicleType);

        if (driversOfCategory.length === 0) {
            alert('No drivers available for this category');
            return;
        }

        // Send ride request to backend with vehicle category
        const res = await fetch('/api/ride-request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                pickup: searchCache.pickup,
                drop: searchCache.drop,
                startDate: searchCache.startDate,
                endDate: searchCache.endDate,
                visitingLocations: searchCache.visitingLocations,
                vehicleType: vehicleType,
                passengers: searchCache.passengers,
                customerName,
                customerEmail,
                customerPhone
            })
        });

        const data = await res.json();

        if (!res.ok) {
            alert('Error: ' + (data.error || 'Failed to create ride request'));
            return;
        }

        alert(`✓ Booking request sent!\n\n${data.filteredDriverCount} ${vehicleType} driver(s) have been notified.\n\nYou will receive a confirmation email when a driver accepts your ride.`);
    } catch (e) {
        console.error('Booking failed:', e);
        alert('Booking failed. Please try again.');
    }
}

function resetSearch() {
    document.getElementById('pickup_location').value = '';
    document.getElementById('drop_location').value = '';
    document.getElementById('start_date').value = '';
    document.getElementById('end_date').value = '';
    document.getElementById('visiting_locations').value = '';
    document.getElementById('vehicle_type').value = '';
    document.getElementById('number_of_people').value = '1';

    loadAllDrivers();
}

// On page load, setup event listeners and load all drivers
document.addEventListener('DOMContentLoaded', () => {
    // Setup search button click handler
    const searchBtn = document.getElementById('car_search_btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', searchRides);
    }

    // Setup reset button click handler
    const resetBtn = document.getElementById('car_reset_btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', resetSearch);
    }

    // Load all drivers initially
    loadAllDrivers();
});

function loadAllDrivers() {
    const grid = document.getElementById('offers_grid');
    if (!grid) return;

    // Show loading state
    grid.innerHTML = '<div style="text-align: center; padding: 40px;"><p>Loading available vehicles...</p></div>';

    fetch('/api/drivers')
        .then(res => res.json())
        .then(data => {
            availableDrivers = data.filter(d => d.available);

            if (availableDrivers.length === 0) {
                grid.innerHTML = `
                    <div style="text-align: center; padding: 40px; color: #999;">
                        <h3>No vehicles currently available</h3>
                    </div>
                `;
                return;
            }

            displayFilteredByCategory(availableDrivers);
        })
        .catch(err => {
            console.error('Error loading initial drivers:', err);
            grid.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #999;">
                    <h3>Enter your travel details to find available drivers</h3>
                </div>
            `;
        });
}
