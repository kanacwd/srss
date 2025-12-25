// frontend/js/voting.js
async function loadVotingInterface(complaintId) {
    const complaint = await fetchComplaint(complaintId);
    const currentVote = await getUserVote(complaintId);

    const html = `
        <div class="voting-container">
            <h3>Vote for this Complaint</h3>
            <p>Your vote helps prioritize important issues</p>
            
            <div class="stars-rating">
                ${[1, 2, 3, 4, 5].map(star => `
                    <i class="fas fa-star star ${currentVote >= star ? 'active' : ''}" 
                       data-value="${star}"
                       onclick="rateComplaint(${complaintId}, ${star})"></i>
                `).join('')}
            </div>
            
            <div class="vote-stats">
                <p>Current Rating: <strong>${complaint.averageRating || 0}/5</strong></p>
                <p>Total Votes: <strong>${complaint.voteCount || 0}</strong></p>
                <p>Priority Score: <strong>${complaint.priority || 0}</strong></p>
            </div>
            
            <div class="vote-description">
                <small>
                    1 Star = Not important<br>
                    3 Stars = Moderately important<br>
                    5 Stars = Very important
                </small>
            </div>
        </div>
    `;

    return html;
}

async function rateComplaint(complaintId, rating) {
    if (!auth.isAuthenticated()) {
        alert('Please login to vote');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${complaintId}/vote?voteValue=${rating}`, {
            method: 'POST',
            headers: auth.getAuthHeaders()
        });

        if (response.ok) {
            // Update UI
            document.querySelectorAll('.star').forEach(star => {
                const value = parseInt(star.dataset.value);
                star.classList.toggle('active', value <= rating);
            });

            // Refresh complaint data
            const complaint = await fetchComplaint(complaintId);
            updateComplaintStats(complaint);
        }
    } catch (error) {
        console.error('Error voting:', error);
    }
}

function updateComplaintStats(complaint) {
    const statsContainer = document.querySelector('.vote-stats');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <p>Current Rating: <strong>${complaint.averageRating || 0}/5</strong></p>
            <p>Total Votes: <strong>${complaint.voteCount || 0}</strong></p>
            <p>Priority Score: <strong>${complaint.priority || 0}</strong></p>
        `;
    }
}