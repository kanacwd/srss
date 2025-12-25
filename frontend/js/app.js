// Configuration
const API_BASE_URL = 'http://localhost:8080/api';
let currentUser = null;
let currentView = 'dashboard';

// Utility Functions
function showLoading(show = true) {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = show ? 'flex' : 'none';
    }
}

function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `
        <span>${message}</span>
        <button class="close-alert" onclick="this.parentElement.remove()">&times;</button>
    `;

    const mainContent = document.getElementById('mainContent');
    if (mainContent) {
        mainContent.insertBefore(alertDiv, mainContent.firstChild);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (alertDiv.parentElement) {
                alertDiv.remove();
            }
        }, 5000);
    }
}

function updateNavigation() {
    const navMenu = document.getElementById('navMenu');
    const authLinks = document.getElementById('authLinks');

    if (!currentUser) {
        if (authLinks) {
            authLinks.innerHTML = `
                <li><a href="#" onclick="loadLogin()">Login</a></li>
                <li><a href="#" onclick="loadRegister()">Register</a></li>
            `;
        }
    } else {
        if (authLinks) {
            const role = currentUser.role.toLowerCase();
            let roleLinks = '';

            if (role === 'admin') {
                roleLinks = `
                    <li><a href="#" onclick="loadAdminDashboard()">Admin Panel</a></li>
                    <li><a href="#" onclick="loadStaffDashboard()">Staff Panel</a></li>
                `;
            } else if (role === 'staff') {
                roleLinks = `<li><a href="#" onclick="loadStaffDashboard()">Staff Panel</a></li>`;
            }

            authLinks.innerHTML = `
                ${roleLinks}
                <li><span class="user-info">${currentUser.fullName} (${currentUser.role})</span></li>
                <li><a href="#" onclick="logout()" class="btn btn-sm btn-danger">Logout</a></li>
            `;
        }
    }
}

function toggleMenu() {
    const navMenu = document.getElementById('navMenu');
    navMenu.classList.toggle('active');
}

// Main App Functions
async function initializeApp() {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (token && userData) {
        try {
            currentUser = JSON.parse(userData);
            updateNavigation();
            await loadDashboard();
        } catch (error) {
            console.error('Error initializing app:', error);
            loadLogin();
        }
    } else {
        loadLogin();
    }
}

async function loadDashboard() {
    showLoading(true);
    currentView = 'dashboard';

    try {
        // Fetch dashboard data
        const [complaintsRes, statsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/complaints?size=5`, {
                headers: getAuthHeaders()
            }),
            fetch(`${API_BASE_URL}/stats/dashboard`, {
                headers: getAuthHeaders()
            })
        ]);

        if (!complaintsRes.ok || !statsRes.ok) {
            throw new Error('Failed to fetch dashboard data');
        }

        const complaints = await complaintsRes.json();
        const stats = await statsRes.json();

        const html = `
            <div class="dashboard">
                <div class="dashboard-header">
                    <h2>Welcome, ${currentUser.fullName}</h2>
                    <p>AIU Student Complaint Resolution System</p>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Total Complaints</h3>
                        <div class="stat-number">${stats.totalComplaints || 0}</div>
                        <div class="stat-label">All time</div>
                    </div>
                    <div class="stat-card">
                        <h3>Pending</h3>
                        <div class="stat-number">${stats.pendingComplaints || 0}</div>
                        <div class="stat-label">Awaiting resolution</div>
                    </div>
                    <div class="stat-card">
                        <h3>In Progress</h3>
                        <div class="stat-number">${stats.inProgressComplaints || 0}</div>
                        <div class="stat-label">Being resolved</div>
                    </div>
                    <div class="stat-card">
                        <h3>Resolved</h3>
                        <div class="stat-number">${stats.resolvedComplaints || 0}</div>
                        <div class="stat-label">Completed</div>
                    </div>
                </div>
                
                <div class="dashboard-section">
                    <div class="section-header">
                        <h3>Recent Complaints</h3>
                        <button class="btn btn-primary" onclick="loadComplaints()">View All</button>
                    </div>
                    
                    ${complaints.data && complaints.data.length > 0 ?
            complaints.data.map(complaint => `
                            <div class="complaint-card">
                                <div class="complaint-header">
                                    <h4>${complaint.title}</h4>
                                    <span class="status-badge status-${complaint.status.toLowerCase()}">
                                        ${complaint.status}
                                    </span>
                                </div>
                                <p class="complaint-description">${complaint.description.substring(0, 150)}...</p>
                                <div class="complaint-meta">
                                    <span>Submitted: ${formatDate(complaint.createdAt)}</span>
                                    <span>Priority: ${complaint.priority || 0}</span>
                                </div>
                            </div>
                        `).join('') :
            '<p class="no-data">No complaints found.</p>'
        }
                </div>
                
                <div class="dashboard-actions">
                    <button class="btn btn-primary btn-lg" onclick="loadNewComplaint()">
                        <i class="fas fa-plus"></i> Submit New Complaint
                    </button>
                    <button class="btn btn-secondary btn-lg" onclick="loadMyComplaints()">
                        <i class="fas fa-list"></i> View My Complaints
                    </button>
                </div>
            </div>
        `;

        document.getElementById('mainContent').innerHTML = html;
        updateNavigation();
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showAlert('Failed to load dashboard. Please try again.', 'danger');
    } finally {
        showLoading(false);
    }
}

async function loadComplaints() {
    showLoading(true);
    currentView = 'complaints';

    try {
        const response = await fetch(`${API_BASE_URL}/complaints`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to fetch complaints');

        const complaints = await response.json();

        const html = `
            <div class="complaints-page">
                <div class="page-header">
                    <h2>All Complaints</h2>
                    <div class="page-actions">
                        <button class="btn btn-primary" onclick="loadNewComplaint()">
                            <i class="fas fa-plus"></i> New Complaint
                        </button>
                        <button class="btn btn-secondary" onclick="loadDashboard()">
                            <i class="fas fa-home"></i> Dashboard
                        </button>
                    </div>
                </div>
                
                <div class="filters">
                    <select class="form-control" onchange="filterComplaints(this.value)">
                        <option value="">All Status</option>
                        <option value="NEW">New</option>
                        <option value="ASSIGNED">Assigned</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLUTION_ANNOUNCED">Resolution Announced</option>
                        <option value="CONFIRMED_BY_STUDENT">Confirmed</option>
                        <option value="CLOSED">Closed</option>
                    </select>
                </div>
                
                <div class="complaints-grid" id="complaintsList">
                    ${complaints.data && complaints.data.length > 0 ?
            complaints.data.map(complaint => `
                            <div class="complaint-card">
                                <div class="complaint-header">
                                    <h4>${complaint.title}</h4>
                                    <span class="status-badge status-${complaint.status.toLowerCase()}">
                                        ${complaint.status}
                                    </span>
                                </div>
                                <p class="complaint-description">${complaint.description}</p>
                                
                                <div class="complaint-details">
                                    <div class="detail">
                                        <strong>Category:</strong> ${complaint.category?.name || 'N/A'}
                                    </div>
                                    <div class="detail">
                                        <strong>Submitted by:</strong> ${complaint.student?.fullName || 'Unknown'}
                                    </div>
                                    <div class="detail">
                                        <strong>Priority:</strong> ${complaint.priority || 0}
                                    </div>
                                    <div class="detail">
                                        <strong>Assigned to:</strong> ${complaint.assignedTo?.fullName || 'Not assigned'}
                                    </div>
                                </div>
                                
                                <div class="complaint-footer">
                                    <small>Created: ${formatDate(complaint.createdAt)}</small>
                                    <div class="complaint-actions">
                                        <button class="btn btn-sm btn-info" onclick="viewComplaint(${complaint.id})">
                                            View
                                        </button>
                                        ${currentUser.role === 'STUDENT' ? `
                                            <button class="btn btn-sm btn-warning" onclick="voteForComplaint(${complaint.id})">
                                                Vote
                                            </button>
                                        ` : ''}
                                    </div>
                                </div>
                            </div>
                        `).join('') :
            '<p class="no-data">No complaints found.</p>'
        }
                </div>
            </div>
        `;

        document.getElementById('mainContent').innerHTML = html;
        updateNavigation();
    } catch (error) {
        console.error('Error loading complaints:', error);
        showAlert('Failed to load complaints. Please try again.', 'danger');
    } finally {
        showLoading(false);
    }
}

async function loadNewComplaint() {
    showLoading(true);
    currentView = 'new-complaint';

    try {
        // Fetch categories
        const response = await fetch(`${API_BASE_URL}/categories`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to fetch categories');

        const categories = await response.json();

        const html = `
            <div class="new-complaint-page">
                <div class="page-header">
                    <h2>Submit New Complaint</h2>
                    <button class="btn btn-secondary" onclick="loadDashboard()">
                        <i class="fas fa-arrow-left"></i> Back to Dashboard
                    </button>
                </div>
                
                <form id="complaintForm" class="complaint-form">
                    <div class="form-group">
                        <label for="title" class="form-label">Complaint Title *</label>
                        <input type="text" id="title" class="form-control" required
                               placeholder="Brief summary of your complaint">
                    </div>
                    
                    <div class="form-group">
                        <label for="category" class="form-label">Category *</label>
                        <select id="category" class="form-control" required>
                            <option value="">Select a category</option>
                            ${categories.data.map(cat => `
                                <option value="${cat.id}">${cat.name} (${cat.type})</option>
                            `).join('')}
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="description" class="form-label">Description *</label>
                        <textarea id="description" class="form-control" required
                                  placeholder="Please provide detailed information about your complaint..."
                                  rows="6"></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label for="priority" class="form-label">Priority Level</label>
                        <select id="priority" class="form-control">
                            <option value="LOW">Low</option>
                            <option value="MEDIUM" selected>Medium</option>
                            <option value="HIGH">High</option>
                            <option value="URGENT">Urgent</option>
                        </select>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="loadDashboard()">
                            Cancel
                        </button>
                        <button type="submit" class="btn btn-primary">
                            Submit Complaint
                        </button>
                    </div>
                </form>
            </div>
        `;

        document.getElementById('mainContent').innerHTML = html;

        // Add form submit handler
        document.getElementById('complaintForm').addEventListener('submit', submitComplaintForm);
        updateNavigation();
    } catch (error) {
        console.error('Error loading new complaint form:', error);
        showAlert('Failed to load complaint form. Please try again.', 'danger');
    } finally {
        showLoading(false);
    }
}

async function submitComplaintForm(event) {
    event.preventDefault();

    const title = document.getElementById('title').value;
    const categoryId = document.getElementById('category').value;
    const description = document.getElementById('description').value;
    const priority = document.getElementById('priority').value;

    try {
        const response = await fetch(`${API_BASE_URL}/complaints`, {
            method: 'POST',
            headers: {
                ...getAuthHeaders(),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title,
                categoryId,
                description,
                priority
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to submit complaint');
        }

        showAlert('Complaint submitted successfully!', 'success');
        setTimeout(() => loadDashboard(), 1500);
    } catch (error) {
        console.error('Error submitting complaint:', error);
        showAlert(`Failed to submit complaint: ${error.message}`, 'danger');
    }
}

async function voteForComplaint(complaintId) {
    const voteValue = prompt('Please rate this complaint (1-5 stars):');

    if (!voteValue || voteValue < 1 || voteValue > 5) {
        showAlert('Please enter a valid rating between 1 and 5.', 'warning');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${complaintId}/vote?voteValue=${voteValue}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to submit vote');

        showAlert('Thank you for your vote!', 'success');

        // Reload current view
        if (currentView === 'complaints') {
            loadComplaints();
        } else if (currentView === 'dashboard') {
            loadDashboard();
        }
    } catch (error) {
        console.error('Error voting:', error);
        showAlert('Failed to submit vote. Please try again.', 'danger');
    }
}

async function loadMyComplaints() {
    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/complaints/my`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to fetch your complaints');

        const complaints = await response.json();

        const html = `
            <div class="my-complaints-page">
                <div class="page-header">
                    <h2>My Complaints</h2>
                    <div class="page-actions">
                        <button class="btn btn-primary" onclick="loadNewComplaint()">
                            <i class="fas fa-plus"></i> New Complaint
                        </button>
                        <button class="btn btn-secondary" onclick="loadDashboard()">
                            <i class="fas fa-home"></i> Dashboard
                        </button>
                    </div>
                </div>
                
                <div class="complaints-list">
                    ${complaints.data && complaints.data.length > 0 ?
            complaints.data.map(complaint => `
                            <div class="complaint-card">
                                <div class="complaint-header">
                                    <h4>${complaint.title}</h4>
                                    <span class="status-badge status-${complaint.status.toLowerCase()}">
                                        ${complaint.status}
                                    </span>
                                </div>
                                
                                <div class="complaint-body">
                                    <p>${complaint.description}</p>
                                    
                                    ${complaint.resolutionNotes ? `
                                        <div class="resolution-notes">
                                            <h5>Resolution Notes:</h5>
                                            <p>${complaint.resolutionNotes}</p>
                                        </div>
                                    ` : ''}
                                </div>
                                
                                <div class="complaint-footer">
                                    <div class="complaint-info">
                                        <span><strong>Category:</strong> ${complaint.category?.name || 'N/A'}</span>
                                        <span><strong>Priority:</strong> ${complaint.priority || 0}</span>
                                        <span><strong>Assigned to:</strong> ${complaint.assignedTo?.fullName || 'Not assigned'}</span>
                                        <span><strong>Created:</strong> ${formatDate(complaint.createdAt)}</span>
                                    </div>
                                    
                                    <div class="complaint-actions">
                                        ${complaint.status === 'RESOLUTION_ANNOUNCED' && !complaint.confirmedByStudent ? `
                                            <button class="btn btn-success btn-sm" onclick="confirmResolution(${complaint.id})">
                                                Confirm Resolution
                                            </button>
                                        ` : ''}
                                        
                                        ${complaint.status === 'NEW' || complaint.status === 'ASSIGNED' ? `
                                            <button class="btn btn-warning btn-sm" onclick="voteForComplaint(${complaint.id})">
                                                Vote
                                            </button>
                                        ` : ''}
                                    </div>
                                </div>
                            </div>
                        `).join`) :

                        '<div class="no-complaints"><p>You haven\'t submitted any complaints yet.</p></div>'
                    }
                </div>
            </div>
        `;

        document.getElementById('mainContent').innerHTML = html;
        updateNavigation();
        } catch (error) {
        console.error('Error loading my complaints:', error);
        showAlert('Failed to load your complaints. Please try again.', 'danger');
    } finally {
        showLoading(false);
    }
}

async function confirmResolution(complaintId) {
    if (!confirm('Are you satisfied with the resolution? Click OK to confirm.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${complaintId}/confirm`, {
        method: 'POST',
            headers: getAuthHeaders()
    });

    if (!response.ok) throw new Error('Failed to confirm resolution');

    showAlert('Resolution confirmed successfully! The complaint is now closed.', 'success');
    setTimeout(() => loadMyComplaints(), 1000);
} catch (error) {
    console.error('Error confirming resolution:', error);
    showAlert('Failed to confirm resolution. Please try again.', 'danger');
}
}

async function viewComplaint(complaintId) {
    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${complaintId}`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to fetch complaint details');

        const complaint = await response.json();

        const html = `
            <div class="complaint-details-page">
                <div class="page-header">
                    <h2>Complaint Details</h2>
                    <div class="page-actions">
                        <button class="btn btn-secondary" onclick="loadDashboard()">
                            <i class="fas fa-arrow-left"></i> Back
                        </button>
                    </div>
                </div>
                
                <div class="complaint-detail-card">
                    <div class="complaint-header">
                        <h3>${complaint.data.title}</h3>
                        <span class="status-badge status-${complaint.data.status.toLowerCase()}">
                            ${complaint.data.status}
                        </span>
                    </div>
                    
                    <div class="complaint-section">
                        <h4>Description</h4>
                        <p>${complaint.data.description}</p>
                    </div>
                    
                    <div class="complaint-info-grid">
                        <div class="info-item">
                            <strong>Category:</strong>
                            <span>${complaint.data.category?.name || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <strong>Type:</strong>
                            <span>${complaint.data.category?.type || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <strong>Priority:</strong>
                            <span>${complaint.data.priority || 0}</span>
                        </div>
                        <div class="info-item">
                            <strong>Submitted by:</strong>
                            <span>${complaint.data.student?.fullName || 'Unknown'}</span>
                        </div>
                        <div class="info-item">
                            <strong>Student ID:</strong>
                            <span>${complaint.data.student?.studentId || 'N/A'}</span>
                        </div>
                        <div class="info-item">
                            <strong>Assigned to:</strong>
                            <span>${complaint.data.assignedTo?.fullName || 'Not assigned'}</span>
                        </div>
                        <div class="info-item">
                            <strong>Created:</strong>
                            <span>${formatDateTime(complaint.data.createdAt)}</span>
                        </div>
                        <div class="info-item">
                            <strong>Last Updated:</strong>
                            <span>${formatDateTime(complaint.data.updatedAt)}</span>
                        </div>
                    </div>
                    
                    ${complaint.data.resolutionNotes ? `
                        <div class="complaint-section">
                            <h4>Resolution Notes</h4>
                            <p>${complaint.data.resolutionNotes}</p>
                            ${complaint.data.resolvedAt ? `
                                <small><strong>Resolved on:</strong> ${formatDateTime(complaint.data.resolvedAt)}</small>
                            ` : ''}
                        </div>
                    ` : ''}
                    
                    ${currentUser.role === 'STUDENT' &&
        (complaint.data.status === 'NEW' || complaint.data.status === 'ASSIGNED') ? `
                        <div class="complaint-section">
                            <h4>Vote for this Complaint</h4>
                            <p>Your vote helps prioritize important issues</p>
                            <div class="voting-section">
                                <div class="voting-stars" id="votingStars">
                                    ${[1, 2, 3, 4, 5].map(star => `
                                        <i class="far fa-star star" data-value="${star}"
                                           onclick="submitVote(${complaint.data.id}, ${star})"></i>
                                    `).join('')}
                                </div>
                                <small>Click on stars to vote (1 = Not important, 5 = Very important)</small>
                            </div>
                        </div>
                    ` : ''}
                    
                    ${currentUser.role === 'STAFF' || currentUser.role === 'ADMIN' ? `
                        <div class="staff-actions">
                            <h4>Staff Actions</h4>
                            <div class="action-buttons">
                                ${complaint.data.status === 'NEW' || complaint.data.status === 'ASSIGNED' ? `
                                    <button class="btn btn-info" onclick="updateComplaintStatus(${complaint.data.id}, 'IN_PROGRESS')">
                                        Mark as In Progress
                                    </button>
                                ` : ''}
                                
                                ${complaint.data.status === 'IN_PROGRESS' ? `
                                    <button class="btn btn-success" onclick="announceResolution(${complaint.data.id})">
                                        Announce Resolution
                                    </button>
                                ` : ''}
                                
                                <button class="btn btn-warning" onclick="reassignComplaint(${complaint.data.id})">
                                    Reassign
                                </button>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;

        document.getElementById('mainContent').innerHTML = html;
        updateNavigation();
    } catch (error) {
        console.error('Error viewing complaint:', error);
        showAlert('Failed to load complaint details. Please try again.', 'danger');
    } finally {
        showLoading(false);
    }
}

async function submitVote(complaintId, rating) {
    try {
        const response = await fetch(`${API_BASE_URL}/complaints/${complaintId}/vote?voteValue=${rating}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to submit vote');

        // Update stars UI
        const stars = document.querySelectorAll('#votingStars .star');
        stars.forEach((star, index) => {
            if (index < rating) {
                star.className = 'fas fa-star star';
            } else {
                star.className = 'far fa-star star';
            }
        });

        showAlert('Thank you for your vote!', 'success');
    } catch (error) {
        console.error('Error submitting vote:', error);
        showAlert('Failed to submit vote. Please try again.', 'danger');
    }
}

// Staff Functions
async function loadStaffDashboard() {
    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/staff/dashboard`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to fetch staff dashboard');

        const dashboardData = await response.json();

        const html = `
            <div class="staff-dashboard">
                <div class="page-header">
                    <h2>Staff Dashboard</h2>
                    <p>Welcome, ${currentUser.fullName}</p>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Assigned to Me</h3>
                        <div class="stat-number">${dashboardData.data.assignedToMe || 0}</div>
                        <div class="stat-label">Complaints</div>
                    </div>
                    <div class="stat-card">
                        <h3>In Progress</h3>
                        <div class="stat-number">${dashboardData.data.inProgress || 0}</div>
                        <div class="stat-label">Complaints</div>
                    </div>
                    <div class="stat-card">
                        <h3>Resolved Today</h3>
                        <div class="stat-number">${dashboardData.data.resolvedToday || 0}</div>
                        <div class="stat-label">Complaints</div>
                    </div>
                    <div class="stat-card">
                        <h3>Avg. Resolution Time</h3>
                        <div class="stat-number">${dashboardData.data.avgResolutionTime || 0}</div>
                        <div class="stat-label">Hours</div>
                    </div>
                </div>
                
                <div class="dashboard-sections">
                    <div class="section">
                        <h3>My Assigned Complaints</h3>
                        ${dashboardData.data.myComplaints && dashboardData.data.myComplaints.length > 0 ?
            dashboardData.data.myComplaints.map(complaint => `
                                <div class="assigned-complaint">
                                    <div class="complaint-summary">
                                        <h4>${complaint.title}</h4>
                                        <span class="status-badge status-${complaint.status.toLowerCase()}">
                                            ${complaint.status}
                                        </span>
                                    </div>
                                    <div class="complaint-info">
                                        <small>Priority: ${complaint.priority}</small>
                                        <small>Created: ${formatDate(complaint.createdAt)}</small>
                                    </div>
                                    <div class="complaint-actions">
                                        <button class="btn btn-sm btn-info" onclick="viewComplaint(${complaint.id})">
                                            View Details
                                        </button>
                                    </div>
                                </div>
                            `).join('') :
            '<p class="no-data">No complaints assigned to you.</p>'
        }
                    </div>
                    
                    <div class="section">
                        <h3>Quick Actions</h3>
                        <div class="quick-actions">
                            <button class="btn btn-primary" onclick="loadAllComplaints()">
                                <i class="fas fa-list"></i> View All Complaints
                            </button>
                            <button class="btn btn-success" onclick="loadUnassignedComplaints()">
                                <i class="fas fa-tasks"></i> Unassigned Complaints
                            </button>
                            <button class="btn btn-info" onclick="loadPerformanceReport()">
                                <i class="fas fa-chart-bar"></i> Performance Report
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('mainContent').innerHTML = html;
        updateNavigation();
    } catch (error) {
        console.error('Error loading staff dashboard:', error);
        showAlert('Failed to load staff dashboard. Please try again.', 'danger');
    } finally {
        showLoading(false);
    }
}

async function updateComplaintStatus(complaintId, status) {
    const notes = prompt('Please add any notes for this status change (optional):');

    try {
        const response = await fetch(
            `${API_BASE_URL}/complaints/${complaintId}/status?status=${status}&notes=${encodeURIComponent(notes || '')}`,
            {
                method: 'PUT',
                headers: getAuthHeaders()
            }
        );

        if (!response.ok) throw new Error('Failed to update status');

        showAlert('Status updated successfully!', 'success');
        setTimeout(() => viewComplaint(complaintId), 1000);
    } catch (error) {
        console.error('Error updating status:', error);
        showAlert('Failed to update status. Please try again.', 'danger');
    }
}

async function announceResolution(complaintId) {
    const resolutionNotes = prompt('Please provide details of the resolution:');

    if (!resolutionNotes) {
        showAlert('Resolution notes are required.', 'warning');
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/complaints/${complaintId}/status?status=RESOLUTION_ANNOUNCED&notes=${encodeURIComponent(resolutionNotes)}`,
            {
                method: 'PUT',
                headers: getAuthHeaders()
            }
        );

        if (!response.ok) throw new Error('Failed to announce resolution');

        showAlert('Resolution announced successfully! The student will now review it.', 'success');
        setTimeout(() => viewComplaint(complaintId), 1000);
    } catch (error) {
        console.error('Error announcing resolution:', error);
        showAlert('Failed to announce resolution. Please try again.', 'danger');
    }
}

// Admin Functions
async function loadAdminDashboard() {
    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error('Failed to fetch admin dashboard');

        const dashboardData = await response.json();

        const html = `
            <div class="admin-dashboard">
                <div class="page-header">
                    <h2>Admin Dashboard</h2>
                    <p>Welcome, ${currentUser.fullName}</p>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Total Users</h3>
                        <div class="stat-number">${dashboardData.data.totalUsers || 0}</div>
                        <div class="stat-label">Students: ${dashboardData.data.studentCount || 0}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Active Complaints</h3>
                        <div class="stat-number">${dashboardData.data.activeComplaints || 0}</div>
                        <div class="stat-label">New: ${dashboardData.data.newComplaints || 0}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Resolved This Month</h3>
                        <div class="stat-number">${dashboardData.data.resolvedThisMonth || 0}</div>
                        <div class="stat-label">Complaints</div>
                    </div>
                    <div class="stat-card">
                        <h3>System Uptime</h3>
                        <div class="stat-number">${dashboardData.data.uptime || '100%'}</div>
                        <div class="stat-label">Availability</div>
                    </div>
                </div>
                
                <div class="admin-sections">
                    <div class="section">
                        <h3>System Management</h3>
                        <div class="management-actions">
                            <button class="btn btn-primary" onclick="manageUsers()">
                                <i class="fas fa-users"></i> Manage Users
                            </button>
                            <button class="btn btn-success" onclick="manageDepartments()">
                                <i class="fas fa-building"></i> Manage Departments
                            </button>
                            <button class="btn btn-info" onclick="manageCategories()">
                                <i class="fas fa-tags"></i> Manage Categories
                            </button>
                            <button class="btn btn-warning" onclick="viewSystemLogs()">
                                <i class="fas fa-file-alt"></i> System Logs
                            </button>
                            <button class="btn btn-danger" onclick="backupSystem()">
                                <i class="fas fa-database"></i> Backup System
                            </button>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>Recent Activity</h3>
                        <div class="activity-log">
                            ${dashboardData.data.recentActivity && dashboardData.data.recentActivity.length > 0 ?
            dashboardData.data.recentActivity.map(activity => `
                                    <div class="activity-item">
                                        <div class="activity-icon">
                                            <i class="fas fa-${getActivityIcon(activity.type)}"></i>
                                        </div>
                                        <div class="activity-content">
                                            <p>${activity.description}</p>
                                            <small>${formatDateTime(activity.timestamp)}</small>
                                        </div>
                                    </div>
                                `).join('') :
            '<p class="no-data">No recent activity</p>'
        }
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('mainContent').innerHTML = html;
        updateNavigation();
    } catch (error) {
        console.error('Error loading admin dashboard:', error);
        showAlert('Failed to load admin dashboard. Please try again.', 'danger');
    } finally {
        showLoading(false);
    }
}

// Helper Functions
function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getActivityIcon(activityType) {
    const icons = {
        'COMPLAINT_CREATED': 'exclamation-circle',
        'COMPLAINT_UPDATED': 'edit',
        'COMPLAINT_RESOLVED': 'check-circle',
        'USER_REGISTERED': 'user-plus',
        'USER_LOGIN': 'sign-in-alt',
        'SYSTEM_BACKUP': 'database'
    };
    return icons[activityType] || 'info-circle';
}

// Authentication functions from auth.js
function loadLogin() {
    document.getElementById('mainContent').innerHTML = `
        <div class="auth-page">
            <div class="auth-card">
                <h2>Login to AIU Complaint System</h2>
                <form id="loginForm">
                    <div class="form-group">
                        <label for="studentId" class="form-label">Student ID</label>
                        <input type="text" id="studentId" class="form-control" required
                               placeholder="Enter your student ID">
                    </div>
                    <div class="form-group">
                        <label for="password" class="form-label">Password</label>
                        <input type="password" id="password" class="form-control" required
                               placeholder="Enter your password">
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary btn-block">Login</button>
                    </div>
                </form>
                <p class="auth-link">
                    Don't have an account? <a href="#" onclick="loadRegister()">Register here</a>
                </p>
            </div>
        </div>
    `;

    document.getElementById('loginForm').addEventListener('submit', handleLogin);
}

function loadRegister() {
    document.getElementById('mainContent').innerHTML = `
        <div class="auth-page">
            <div class="auth-card">
                <h2>Register for AIU Complaint System</h2>
                <form id="registerForm">
                    <div class="form-group">
                        <label for="regStudentId" class="form-label">Student ID *</label>
                        <input type="text" id="regStudentId" class="form-control" required
                               placeholder="AU2023001">
                    </div>
                    <div class="form-group">
                        <label for="regFullName" class="form-label">Full Name *</label>
                        <input type="text" id="regFullName" class="form-control" required
                               placeholder="John Doe">
                    </div>
                    <div class="form-group">
                        <label for="regEmail" class="form-label">Email *</label>
                        <input type="email" id="regEmail" class="form-control" required
                               placeholder="student@alatoo.edu.kg">
                    </div>
                    <div class="form-group">
                        <label for="regPassword" class="form-label">Password *</label>
                        <input type="password" id="regPassword" class="form-control" required
                               placeholder="Create a password">
                    </div>
                    <div class="form-group">
                        <label for="regConfirmPassword" class="form-label">Confirm Password *</label>
                        <input type="password" id="regConfirmPassword" class="form-control" required
                               placeholder="Confirm your password">
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary btn-block">Register</button>
                    </div>
                </form>
                <p class="auth-link">
                    Already have an account? <a href="#" onclick="loadLogin()">Login here</a>
                </p>
            </div>
        </div>
    `;

    document.getElementById('registerForm').addEventListener('submit', handleRegister);
}

async function handleLogin(event) {
    event.preventDefault();

    const studentId = document.getElementById('studentId').value;
    const password = document.getElementById('password').value;

    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId, password })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Login failed');
        }

        const result = await response.json();

        if (result.success) {
            const { token, user } = result.data;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            currentUser = user;

            showAlert('Login successful!', 'success');
            setTimeout(() => loadDashboard(), 1000);
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert(`Login failed: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

async function handleRegister(event) {
    event.preventDefault();

    const studentId = document.getElementById('regStudentId').value;
    const fullName = document.getElementById('regFullName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    if (password !== confirmPassword) {
        showAlert('Passwords do not match!', 'danger');
        return;
    }

    if (!email.endsWith('@alatoo.edu.kg')) {
        showAlert('Please use your AIU email address (@alatoo.edu.kg)', 'warning');
        return;
    }

    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId, fullName, email, password })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Registration failed');
        }

        const result = await response.json();

        if (result.success) {
            showAlert('Registration successful! Please login.', 'success');
            setTimeout(() => loadLogin(), 1500);
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('Registration error:', error);
        showAlert(`Registration failed: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        currentUser = null;
        showAlert('Logged out successfully!', 'success');
        setTimeout(() => loadLogin(), 1000);
    }
}

// Export functions for use in HTML
window.loadDashboard = loadDashboard;
window.loadComplaints = loadComplaints;
window.loadNewComplaint = loadNewComplaint;
window.loadMyComplaints = loadMyComplaints;
window.loadStaffDashboard = loadStaffDashboard;
window.loadAdminDashboard = loadAdminDashboard;
window.loadLogin = loadLogin;
window.loadRegister = loadRegister;
window.logout = logout;
window.viewComplaint = viewComplaint;
window.voteForComplaint = voteForComplaint;
window.confirmResolution = confirmResolution;
window.updateComplaintStatus = updateComplaintStatus;
window.announceResolution = announceResolution;
window.toggleMenu = toggleMenu;
