// Utility functions for the application

const Utils = {
    // Format date to readable string
    formatDate(dateString) {
        if (!dateString) return 'N/A';

        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

        // If less than 24 hours, show relative time
        if (diffHours < 24) {
            if (diffHours < 1) {
                const diffMinutes = Math.floor(diffMs / (1000 * 60));
                return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
            }
            return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
        }

        // Otherwise, show date
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },

    // Format date and time
    formatDateTime(dateString) {
        if (!dateString) return 'N/A';

        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Truncate text with ellipsis
    truncateText(text, maxLength = 100) {
        if (!text) return '';
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    },

    // Debounce function for performance
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Generate unique ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Validate email format
    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // Validate AIU student ID format
    isValidStudentId(studentId) {
        const re = /^AU\d{6,}$/i;
        return re.test(studentId);
    },

    // Get priority color based on value
    getPriorityColor(priority) {
        if (priority >= 300) return '#dc3545'; // Red for high
        if (priority >= 150) return '#ffc107'; // Yellow for medium
        return '#28a745'; // Green for low
    },

    // Get status icon
    getStatusIcon(status) {
        const icons = {
            'NEW': 'fas fa-plus-circle',
            'ASSIGNED': 'fas fa-user-check',
            'IN_PROGRESS': 'fas fa-spinner fa-spin',
            'RESOLUTION_ANNOUNCED': 'fas fa-check-circle',
            'CONFIRMED_BY_STUDENT': 'fas fa-user-check',
            'CLOSED': 'fas fa-archive'
        };
        return icons[status] || 'fas fa-file-alt';
    },

    // Get status color
    getStatusColor(status) {
        const colors = {
            'NEW': '#007bff',
            'ASSIGNED': '#6c757d',
            'IN_PROGRESS': '#ffc107',
            'RESOLUTION_ANNOUNCED': '#17a2b8',
            'CONFIRMED_BY_STUDENT': '#28a745',
            'CLOSED': '#dc3545'
        };
        return colors[status] || '#6c757d';
    },

    // Format file size
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },

    // Download file
    downloadFile(content, fileName, contentType) {
        const a = document.createElement('a');
        const file = new Blob([content], { type: contentType });
        a.href = URL.createObjectURL(file);
        a.download = fileName;
        a.click();
    },

    // Copy text to clipboard
    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(
            () => showAlert('Copied to clipboard!', 'success'),
            (err) => showAlert('Failed to copy: ' + err, 'danger')
        );
    },

    // Parse query parameters
    getQueryParams() {
        const params = {};
        const queryString = window.location.search.substring(1);
        const pairs = queryString.split('&');

        for (let pair of pairs) {
            if (!pair) continue;
            const [key, value] = pair.split('=');
            params[decodeURIComponent(key)] = decodeURIComponent(value || '');
        }

        return params;
    },

    // Generate random color
    getRandomColor() {
        const letters = '0123456789ABCDEF';
        let color = '#';
        for (let i = 0; i < 6; i++) {
            color += letters[Math.floor(Math.random() * 16)];
        }
        return color;
    }
};

// Global utility functions
window.formatDate = Utils.formatDate;
window.formatDateTime = Utils.formatDateTime;
window.truncateText = Utils.truncateText;
window.isValidEmail = Utils.isValidEmail;
window.isValidStudentId = Utils.isValidStudentId;

// Initialize utility functions
document.addEventListener('DOMContentLoaded', function() {
    // Add global error handler
    window.onerror = function(message, source, lineno, colno, error) {
        console.error('Global error:', { message, source, lineno, colno, error });
        showAlert('An unexpected error occurred. Please try again.', 'danger');
        return true;
    };

    // Add offline/online detection
    window.addEventListener('online', () => {
        showAlert('You are back online!', 'success');
    });

    window.addEventListener('offline', () => {
        showAlert('You are offline. Some features may not work.', 'warning');
    });
});