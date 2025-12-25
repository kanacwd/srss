// frontend/js/staff.js
async function loadStaffDashboard() {
    if (auth.getUserRole() !== 'STAFF' && auth.getUserRole() !== 'ADMIN') {
        loadDashboard();
        return;
    }

    // Fetch assigned complaints
    const response = await fetch(`${API_BASE_URL}/complaints/assigned`, {
        headers: auth.getAuthHeaders()
    });

    const complaints = await response.json();

    const html = `
        <div class="staff-dashboard">
            <h2>Staff Dashboard</h2>
            <p>Welcome, ${auth.user.fullName} (${auth.user.role})</p>
            
            <div class="staff-actions">
                <button class="btn btn-primary" onclick="loadAssignedComplaints()">
                    My Assigned Tasks (${complaints.length})
                </button>
                <button class="btn btn-secondary" onclick="loadAllComplaints()">
                    All Complaints
                </button>
                <button class="btn btn-success" onclick="loadPerformanceReport()">
                    Performance Report
                </button>
            </div>
            
            <div id="staffContent">
                ${await loadAssignedComplaintsView(complaints)}
            </div>
        </div>
    `;

    document.getElementById('mainContent').innerHTML = html;
}

async function loadAssignedComplaintsView(complaints) {
    let html = `
        <h3>My Assigned Complaints</h3>
        <div class="complaints-table">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Title</th>
                        <th>Student</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;

    complaints.forEach(complaint => {
        html += `
            <tr>
                <td>${complaint.id}</td>
                <td>${complaint.title}</td>
                <td>${complaint.student.fullName}</td>
                <td><span class="priority-${complaint.priority > 300 ? 'high' : complaint.priority > 100 ? 'medium' : 'low'}">
                    ${complaint.priority}
                </span></td>
                <td>
                    <select class="status-select" data-id="${complaint.id}" 
                            onchange="updateComplaintStatus(${complaint.id}, this.value)">
                        <option value="NEW" ${complaint.status === 'NEW' ? 'selected' : ''}>New</option>
                        <option value="ASSIGNED" ${complaint.status === 'ASSIGNED' ? 'selected' : ''}>Assigned</option>
                        <option value="IN_PROGRESS" ${complaint.status === 'IN_PROGRESS' ? 'selected' : ''}>In Progress</option>
                        <option value="RESOLUTION_ANNOUNCED" ${complaint.status === 'RESOLUTION_ANNOUNCED' ? 'selected' : ''}>Resolution Announced</option>
                        <option value="CONFIRMED_BY_STUDENT" ${complaint.status === 'CONFIRMED_BY_STUDENT' ? 'selected' : ''}>Confirmed</option>
                        <option value="CLOSED" ${complaint.status === 'CLOSED' ? 'selected' : ''}>Closed</option>
                    </select>
                </td>
                <td>${new Date(complaint.createdAt).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="viewComplaintDetails(${complaint.id})">
                        View
                    </button>
                    <button class="btn btn-sm btn-warning" onclick="addResolutionNotes(${complaint.id})">
                        Add Notes
                    </button>
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    return html;
}

async function updateComplaintStatus(complaintId, newStatus) {
    const notes = prompt('Add notes for status change (optional):');

    try {
        const response = await fetch(
            `${API_BASE_URL}/complaints/${complaintId}/status?status=${newStatus}&notes=${encodeURIComponent(notes || '')}`,
            {
                method: 'PUT',
                headers: auth.getAuthHeaders()
            }
        );

        if (response.ok) {
            alert('Status updated successfully');
            loadStaffDashboard();
        }
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Failed to update status');
    }
}