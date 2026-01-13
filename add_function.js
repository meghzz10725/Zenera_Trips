const fs = require('fs');

let content = fs.readFileSync('profile.html', 'utf8');

// Add cancelBooking function before "// Load profile and bookings on page load"
const marker = '        // Load profile and bookings on page load';
const cancelFunc = `        // Cancel booking function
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
                    throw new Error('Failed');
                }

                alert('✅ Cancelled successfully!');
                loadBookings();

            } catch (error) {
                console.error(error);
                alert('Failed to cancel booking');
            }
        }

        `;

content = content.replace(marker, cancelFunc + marker);

fs.writeFileSync('profile.html', content, 'utf8');

console.log('✅ Added cancelBooking function!');
