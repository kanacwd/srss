-- Users table
CREATE TABLE IF NOT EXISTS users (
                                     id SERIAL PRIMARY KEY,
                                     student_id VARCHAR(20) UNIQUE NOT NULL,
                                     email VARCHAR(100) UNIQUE NOT NULL,
                                     password VARCHAR(255) NOT NULL,
                                     full_name VARCHAR(100) NOT NULL,
                                     role VARCHAR(20) NOT NULL DEFAULT 'STUDENT',
                                     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                     is_active BOOLEAN DEFAULT true
);

-- Departments table
CREATE TABLE IF NOT EXISTS departments (
                                           id SERIAL PRIMARY KEY,
                                           name VARCHAR(100) NOT NULL,
                                           description TEXT,
                                           contact_email VARCHAR(100)
);

-- Complaint categories table
CREATE TABLE IF NOT EXISTS complaint_categories (
                                                    id SERIAL PRIMARY KEY,
                                                    name VARCHAR(100) NOT NULL,
                                                    type VARCHAR(20) NOT NULL,
                                                    department_id INTEGER REFERENCES departments(id)
);

-- Complaints table
CREATE TABLE IF NOT EXISTS complaints (
                                          id SERIAL PRIMARY KEY,
                                          title VARCHAR(200) NOT NULL,
                                          description TEXT NOT NULL,
                                          category_id INTEGER REFERENCES complaint_categories(id),
                                          student_id INTEGER REFERENCES users(id),
                                          status VARCHAR(30) DEFAULT 'NEW',
                                          priority INTEGER DEFAULT 0,
                                          assigned_to INTEGER REFERENCES users(id),
                                          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                          resolution_notes TEXT,
                                          resolved_at TIMESTAMP,
                                          confirmed_by_student BOOLEAN DEFAULT false
);

-- Votes table
CREATE TABLE IF NOT EXISTS votes (
                                     id SERIAL PRIMARY KEY,
                                     complaint_id INTEGER REFERENCES complaints(id),
                                     student_id INTEGER REFERENCES users(id),
                                     vote_value INTEGER CHECK (vote_value BETWEEN 1 AND 5),
                                     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                     UNIQUE(complaint_id, student_id)
);

-- Status history table
CREATE TABLE IF NOT EXISTS status_history (
                                              id SERIAL PRIMARY KEY,
                                              complaint_id INTEGER REFERENCES complaints(id),
                                              old_status VARCHAR(30),
                                              new_status VARCHAR(30),
                                              changed_by INTEGER REFERENCES users(id),
                                              notes TEXT,
                                              changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);