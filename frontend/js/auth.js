// Authentication Service
const AuthService = {
    async login(studentId, password) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ studentId, password })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Login failed');
            }

            const result = await response.json();

            if (result.success) {
                const { token, user } = result.data;

                // Store authentication data
                localStorage.setItem('token', token);
                localStorage.setItem('user', JSON.stringify(user));

                return { success: true, user };
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: error.message };
        }
    },

    async register(studentId, fullName, email, password) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    studentId,
                    fullName,
                    email,
                    password
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Registration failed');
            }

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, message: error.message };
        }
    },

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.currentUser = null;
    },

    isAuthenticated() {
        return !!localStorage.getItem('token');
    },

    getCurrentUser() {
        const userData = localStorage.getItem('user');
        return userData ? JSON.parse(userData) : null;
    },

    getToken() {
        return localStorage.getItem('token');
    },

    async validateToken() {
        const token = this.getToken();
        if (!token) return false;

        try {
            const response = await fetch(`${API_BASE_URL}/auth/validate`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            return response.ok;
        } catch (error) {
            console.error('Token validation error:', error);
            return false;
        }
    }
};

// Auth middleware for API calls
const authMiddleware = {
    async get(url, options = {}) {
        const token = AuthService.getToken();
        return fetch(url, {
            ...options,
            headers: {
                ...options.headers,
                'Authorization': `Bearer ${token}`
            }
        });
    },

    async post(url, data, options = {}) {
        const token = AuthService.getToken();
        return fetch(url, {
            method: 'POST',
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
    },

    async put(url, data, options = {}) {
        const token = AuthService.getToken();
        return fetch(url, {
            method: 'PUT',
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
    },

    async delete(url, options = {}) {
        const token = AuthService.getToken();
        return fetch(url, {
            method: 'DELETE',
            ...options,
            headers: {
                ...options.headers,
                'Authorization': `Bearer ${token}`
            }
        });
    }
};