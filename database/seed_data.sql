-- Insert departments
INSERT INTO departments (name, description, contact_email) VALUES
                                                               ('IT Department', 'Handles technical issues and email accounts', 'it@alatoo.edu.kg'),
                                                               ('Academic Office', 'Manages academic schedules and courses', 'academic@alatoo.edu.kg'),
                                                               ('Facilities Management', 'Maintains campus buildings and equipment', 'facilities@alatoo.edu.kg'),
                                                               ('Student Affairs', 'Addresses student welfare and complaints', 'studentaffairs@alatoo.edu.kg');

-- Insert complaint categories
INSERT INTO complaint_categories (name, type, department_id) VALUES
                                                                 ('Email/Gmail Issues', 'ACADEMIC', 1),
                                                                 ('Registration System', 'ACADEMIC', 1),
                                                                 ('Class Schedule', 'ACADEMIC', 2),
                                                                 ('Teacher Related', 'ACADEMIC', 2),
                                                                 ('Computer/Lab Equipment', 'FACILITY', 1),
                                                                 ('Furniture Repair', 'FACILITY', 3),
                                                                 ('Campus Facilities', 'FACILITY', 3),
                                                                 ('Noise/Disruption', 'FACILITY', 4);

-- Insert test users (password is 'password123' encrypted)
INSERT INTO users (student_id, email, password, full_name, role) VALUES
                                                                     ('AU2023001', 'student1@alatoo.edu.kg', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBoqw6QRNdoc3C', 'Aidar Aliev', 'STUDENT'),
                                                                     ('AU2023002', 'student2@alatoo.edu.kg', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBoqw6QRNdoc3C', 'Aizhana Asanova', 'STUDENT'),
                                                                     ('ITSTAFF01', 'itstaff@alatoo.edu.kg', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBoqw6QRNdoc3C', 'IT Support Staff', 'STAFF'),
                                                                     ('FACSTAFF01', 'facstaff@alatoo.edu.kg', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBoqw6QRNdoc3C', 'Facilities Staff', 'STAFF'),
                                                                     ('ADMIN001', 'admin@alatoo.edu.kg', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBoqw6QRNdoc3C', 'System Administrator', 'ADMIN');