// frontend/js/tracking.js
async function loadMyComplaints() {
    const response = await fetch(`${API_BASE_URL}/complaints/my-complaints`, {
        headers: auth.getAuthHeaders()
    });

    const complaints = await response.json();

    let html = `
        <h2>My Complaints</h2>
        <div class="status-filters">
            <button class="btn btn-sm ${!currentFilter ? 'active' : ''}" 
                    onclick="filterMyComplaints(null)">All (${complaints.length})</button>
            <button class="btn btn-sm btn-warning" 
                    onclick="filterMyComplaints('NEW')">New (${complaints.filter(c => c.status === 'NEW').length})</button>
            <button class="btn btn-sm btn-info" 
                    onclick="filterMyComplaints('IN_PROGRESS')">In Progress (${complaints.filter(c => c.status === 'IN_PROGRESS').length})</button>
            <button class="btn btn-sm btn-success" 
                    onclick="filterMyComplaints('RESOLUTION_ANNOUNCED')">Resolved (${complaints.filter(c => c.status === 'RESOLUTION_ANNOUNCED').length})</button>
            <button class="btn btn-sm btn-secondary" 
                    onclick="filterMyComplaints('CLOSED')">Closed (${complaints.filter(c => c.status === 'CLOSED').length})</button>
        </div>
        
        <div class="my-complaints-list">
    `;

    if (complaints.length === 0) {
        html += `<div class="empty-state">You haven't submitted any complaints yet.</div>`;
    } else {
        complaints.forEach(complaint => {
            html += generateComplaintCard(complaint);
        });
    }

    html += `</div>`;

    document.getElementById('mainContent').innerHTML = html;
}

function generateComplaintCard(complaint) {
    const statusIcons = {
        'NEW': 'fas fa-plus-circle',
        'ASSIGNED': 'fas fa-user-check',
        'IN_PROGRESS': 'fas fa-spinner fa-spin',
        'RESOLUTION_ANNOUNCED': 'fas fa-check-circle',
        'CONFIRMED_BY_STUDENT': 'fas fa-user-check',
        'CLOSED': 'fas fa-archive'
    };

    return `
        <div class="complaint-card ${complaint.status.toLowerCase().replace('_', '-')}">
            <div class="complaint-card-header">
                <div class="complaint-title-section">
                    <i class="${statusIcons[complaint.status] || 'fas fa-file-alt'}"></i>
                    <div>
                        <h4>${complaint.title}</h4>
                        <small class="text-muted">ID: ${complaint.id} | Submitted: ${new Date(complaint.createdAt).toLocaleDateString()}</small>
                    </div>
                </div>
                <div class="complaint-status-section">
                    <span class="status-badge status-${complaint.status.toLowerCase()}">
                        ${complaint.status.replace('_', ' ')}
                    </span>
                    ${complaint.assignedTo ? `
                        <small>Assigned to: ${complaint.assignedTo.fullName}</small>
                    ` : ''}
                </div>
            </div>
            
            <div class="complaint-card-body">
                <p>${complaint.description}</p>
                
                ${complaint.resolutionNotes ? `
                    <div class="resolution-notes">
                        <strong>Resolution Notes:</strong>
                        <p>${complaint.resolutionNotes}</p>
                        <small>Resolved on: ${new Date(complaint.resolvedAt).toLocaleDateString()}</small>
                    </div>
                ` : ''}
                
                <div class="complaint-stats">
                    <div class="stat">
                        <i class="fas fa-star"></i>
                        <span>${complaint.averageRating || 0}/5 (${complaint.voteCount || 0} votes)</span>
                    </div>
                    <div class="stat">
                        <i class="fas fa-chart-line"></i>
                        <span>Priority: ${complaint.priority || 0}</span>
                    </div>
                    <div class="stat">
                        <i class="fas fa-clock"></i>
                        <span>Last updated: ${new Date(complaint.updatedAt).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
            
            <div class="complaint-card-footer">
                ${complaint.status === 'RESOLUTION_ANNOUNCED' && !complaint.confirmedByStudent ? `
                    <button class="btn btn-success" onclick="confirmResolution(${complaint.id})">
                        <i class="fas fa-check"></i> Confirm Resolution
                    </button>
                    <button class="btn btn-danger" onclick="reopenComplaint(${complaint.id})">
                        <i class="fas fa-redo"></i> Reopen Complaint
                    </button>
                ` : ''}
                
                <button class="btn btn-info" onclick="viewComplaintDetails(${complaint.id})">
                    <i class="fas fa-eye"></i> View Details
                </button>
                
                ${complaint.status === 'NEW' || complaint.status === 'ASSIGNED' ? `
                    <button class="btn btn-warning" onclick="loadVotingForComplaint(${complaint.id})">
                        <i class="fas fa-star"></i> Vote
                    </button>
                ` : ''}
            </div>
        </div>
    `;
}