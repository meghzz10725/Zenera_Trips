const fs = require('fs');

// Read the profile.html file
let content = fs.readFileSync('profile.html', 'utf8');

// 1. Add cancel button to tour bookings display
const oldBookingStatus = `            <span class="booking-status \${statusClass}">\${booking.status}</span>`;
const newBookingStatus = `            <div style="display: flex; align-items: center; gap: 10px; margin-top: 10px;">
              <span class="booking-status \${statusClass}">\${booking.status}</span>
              \${booking.status === 'pending' ? '<button onclick="cancelBooking('+booking.id+', \\'tour\\')" style="background:#c33;color:white;border:none;padding:6px 15px;border-radius:3px;cursor:pointer;font-size:12px;font-weight:600;">Cancel Booking</button>' : ''}
            </div>`;

content = content.replace(oldBookingStatus, newBookingStatus);

// 2. Add cancel button to ride requests display  
const oldRideStatus = `            <span class="booking-status \${statusClass}">\${ride.status}</span>`;
const newRideStatus = `            <div style="display: flex; align-items: center; gap: 10px; margin-top: 10px;">
              <span class="booking-status \${statusClass}">\${ride.status}</span>
              \${ride.status === 'pending' ? '<button onclick="cancelBooking('+ride.id+', \\'ride\\')" style="background:#c33;color:white;border:none;padding:6px 15px;border-radius:3px;cursor:pointer;font-size:12px;font-weight:600;">Cancel Ride</button>' : ''}
            </div>`;

content = content.replace(oldRideStatus, newRideStatus);

// 3. Add cancelBooking function before loadProfile()
const oldLoadProfile = `        // Load profile and bookings on page load
        loadProfile();
        loadBookings();`;

const newLoadProfile = `        // Cancel booking function
        async function cancelBooking(bookingId, type) {
            if (!confirm('Are you sure you want to cancel this booking?')) {
                return;
            }

            try {
                const endpoint = type === 'tour' 
                    ? \`/api/bookings/\${bookingId}/cancel\` 
                    : \`/api/bookings/rides/\${bookingId}/cancel\`;
                
                const response = await fetch(endpoint, {
                    method: 'PATCH',
                    headers: getAuthHeaders()
                });

                if (!response.ok) {
                    throw new Error('Failed to cancel booking');
                }

                alert('✅ Booking cancelled successfully!');
                loadBookings();

            } catch (error) {
                console.error('Cancel booking error:', error);
                alert('Failed to cancel booking. Please try again.');
            }
        }

        // Load profile and bookings on page load
        loadProfile();
        loadBookings();`;

content = content.replace(oldLoadProfile, newLoadProfile);

// Write the updated content back
fs.writeFileSync('profile.html', content, 'utf8');

console.log('✅ Cancel booking feature added successfully!');
console.log('Changes made:');
console.log('  - Added cancel button to tour bookings');
console.log('  - Added cancel button to ride requests');
console.log('  - Added cancelBooking() function');
