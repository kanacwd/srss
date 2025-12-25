// frontend/js/realtime.js
let eventSource = null;

function setupRealTimeUpdates() {
    if (eventSource) {
        eventSource.close();
    }

    // Connect to Server-Sent Events endpoint
    eventSource = new EventSource(`${API_BASE_URL}/events?token=${auth.token}`);

    eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleRealTimeUpdate(data);
    };

    eventSource.onerror = (error) => {
        console.error('SSE Error:', error);
        // Attempt to reconnect after 5 seconds
        setTimeout(setupRealTimeUpdates, 5000);
    };
}

function handleRealTimeUpdate(update) {
    switch(update.type) {
        case 'COMPLAINT_UPDATED':
            updateComplaintInUI(update.data);
            break;
        case 'NEW_COMPLAINT':
            if (currentView === 'all-complaints' ||
                (auth.getUserRole() === 'STAFF' && currentView === 'staff-dashboard')) {
                addNewComplaintToUI(update.data);
            }
            break;
        case 'VOTE_ADDED':
            updateVoteStats(update.data);
            break;
        case 'STATUS_CHANGED':
            showStatusNotification(update.data);
            break;
    }
}

function showStatusNotification(data) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <strong>Status Update:</strong> Complaint #${data.complaintId} changed from 
        ${data.oldStatus} to ${data.newStatus}
    `;

    document.body.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}
