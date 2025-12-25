// frontend/js/complaint.js
async function loadNewComplaintForm() {
    // Fetch categories from API
    const categories = await fetchCategories();

    const html = `
        <div class="complaint-form-container">
            <h2>Submit New Complaint</h2>
            <form id="complaintForm">
                <div class="form-group">
                    <label for="complaintTitle">Title *</label>
                    <input type="text" id="complaintTitle" required 
                           placeholder="Brief description of your issue">
                </div>
                
                <div class="form-group">
                    <label for="complaintType">Complaint Type *</label>
                    <select id="complaintType" required onchange="updateCategories()">
                        <option value="">Select Type</option>
                        <option value="ACADEMIC">Academic</option>
                        <option value="FACILITY">Facility</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="complaintCategory">Category *</label>
                    <select id="complaintCategory" required>
                        <option value="">Select Category</option>
                        ${categories.map(cat =>
        `<option value="${cat.id}" data-type="${cat.type}">
                                ${cat.name}
                            </option>`
    ).join('')}
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="complaintDescription">Description *</label>
                    <textarea id="complaintDescription" required 
                              placeholder="Describe your issue in detail..."></textarea>
                </div>
                
                <div class="form-group">
                    <label for="priority">Priority Level</label>
                    <select id="priority">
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

    // Attach form submit handler
    document.getElementById('complaintForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const complaintData = {
            title: document.getElementById('complaintTitle').value,
            description: document.getElementById('complaintDescription').value,
            categoryId: parseInt(document.getElementById('complaintCategory').value),
            priority: document.getElementById('priority').value
        };

        await submitComplaint(complaintData);
    });
}

function updateCategories() {
    const type = document.getElementById('complaintType').value;
    const categorySelect = document.getElementById('complaintCategory');
    const options = categorySelect.querySelectorAll('option');

    categorySelect.value = '';

    options.forEach(option => {
        if (option.value === '') return;

        if (!type || option.dataset.type === type) {
            option.style.display = 'block';
        } else {
            option.style.display = 'none';
        }
    });
}

async function fetchCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/categories`, {
            headers: auth.getAuthHeaders()
        });
        return await response.json();
    } catch (error) {
        console.error('Error fetching categories:', error);
        return [];
    }
}