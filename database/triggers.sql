-- Database Triggers and Functions

-- Trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to complaints table
CREATE TRIGGER update_complaints_updated_at
    BEFORE UPDATE ON complaints
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate complaint priority
CREATE OR REPLACE FUNCTION calculate_complaint_priority(complaint_id INTEGER)
    RETURNS INTEGER AS $$
DECLARE
    avg_vote NUMERIC;
    vote_count INTEGER;
    base_priority INTEGER;
BEGIN
    -- Get average vote and vote count
    SELECT AVG(vote_value), COUNT(*)
    INTO avg_vote, vote_count
    FROM votes
    WHERE complaint_id = $1;

    -- Calculate priority: (average_vote * log(vote_count + 1) * 100)
    IF vote_count > 0 AND avg_vote IS NOT NULL THEN
        base_priority := ROUND(avg_vote * LN(vote_count + 1) * 100);
    ELSE
        base_priority := 10; -- Default priority for new complaints
    END IF;

    RETURN base_priority;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update priority when votes change
CREATE OR REPLACE FUNCTION update_complaint_priority()
    RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
        UPDATE complaints
        SET priority = calculate_complaint_priority(
                COALESCE(NEW.complaint_id, OLD.complaint_id)
                       )
        WHERE id = COALESCE(NEW.complaint_id, OLD.complaint_id);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to votes table
CREATE TRIGGER update_priority_on_vote
    AFTER INSERT OR UPDATE OR DELETE ON votes
    FOR EACH ROW EXECUTE FUNCTION update_complaint_priority();

-- Function to get complaint statistics
CREATE OR REPLACE FUNCTION get_complaint_stats()
    RETURNS TABLE (
                      total_complaints BIGINT,
                      new_complaints BIGINT,
                      in_progress_complaints BIGINT,
                      resolved_today BIGINT,
                      avg_resolution_hours NUMERIC
                  ) AS $$
BEGIN
    RETURN QUERY
        SELECT
            COUNT(*) as total_complaints,
            COUNT(CASE WHEN status = 'NEW' THEN 1 END) as new_complaints,
            COUNT(CASE WHEN status = 'IN_PROGRESS' THEN 1 END) as in_progress_complaints,
            COUNT(CASE WHEN status IN ('RESOLUTION_ANNOUNCED', 'CONFIRMED_BY_STUDENT', 'CLOSED')
                AND DATE(resolved_at) = CURRENT_DATE THEN 1 END) as resolved_today,
            AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600) as avg_resolution_hours
        FROM complaints;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-assign complaints based on category
CREATE OR REPLACE FUNCTION auto_assign_complaint()
    RETURNS TRIGGER AS $$
DECLARE
    staff_user_id INTEGER;
BEGIN
    -- Find a staff member from the same department as the complaint category
    SELECT u.id INTO staff_user_id
    FROM users u
             INNER JOIN complaint_categories cc ON cc.department_id =
                                                   (SELECT department_id FROM complaint_categories WHERE id = NEW.category_id)
    WHERE u.role = 'STAFF' AND u.is_active = true
    ORDER BY RANDOM()
    LIMIT 1;

    IF staff_user_id IS NOT NULL THEN
        NEW.assigned_to = staff_user_id;
        NEW.status = 'ASSIGNED';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to complaints table for auto-assignment
CREATE TRIGGER auto_assign_on_insert
    BEFORE INSERT ON complaints
    FOR EACH ROW EXECUTE FUNCTION auto_assign_complaint();

-- Function to check if student can vote (only for their own complaints)
CREATE OR REPLACE FUNCTION check_vote_permission()
    RETURNS TRIGGER AS $$
BEGIN
    -- Check if student is trying to vote on their own complaint
    IF EXISTS (
        SELECT 1 FROM complaints c
        WHERE c.id = NEW.complaint_id
          AND c.student_id = NEW.student_id
    ) THEN
        RAISE EXCEPTION 'Students cannot vote on their own complaints';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to votes table
CREATE TRIGGER check_vote_permission_trigger
    BEFORE INSERT OR UPDATE ON votes
    FOR EACH ROW EXECUTE FUNCTION check_vote_permission();

-- Function to archive old complaints
CREATE OR REPLACE FUNCTION archive_old_complaints()
    RETURNS INTEGER AS $$
DECLARE
    archived_count INTEGER;
BEGIN
    -- Archive complaints closed more than 1 year ago
    WITH archived AS (
        INSERT INTO complaints_archive
            SELECT *, CURRENT_TIMESTAMP as archived_at
            FROM complaints
            WHERE status = 'CLOSED'
              AND updated_at < CURRENT_TIMESTAMP - INTERVAL '1 year'
            RETURNING id
    )
    DELETE FROM complaints WHERE id IN (SELECT id FROM archived);

    GET DIAGNOSTICS archived_count = ROW_COUNT;
    RETURN archived_count;
END;
$$ LANGUAGE plpgsql;

-- Create archive table if it doesn't exist
CREATE TABLE IF NOT EXISTS complaints_archive (
                                                  id INTEGER PRIMARY KEY,
                                                  title VARCHAR(200) NOT NULL,
                                                  description TEXT NOT NULL,
                                                  category_id INTEGER,
                                                  student_id INTEGER,
                                                  status VARCHAR(30),
                                                  priority INTEGER DEFAULT 0,
                                                  assigned_to INTEGER,
                                                  created_at TIMESTAMP,
                                                  updated_at TIMESTAMP,
                                                  resolution_notes TEXT,
                                                  resolved_at TIMESTAMP,
                                                  confirmed_by_student BOOLEAN DEFAULT false,
                                                  archived_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_student ON complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_assigned ON complaints(assigned_to);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category_id);
CREATE INDEX IF NOT EXISTS idx_votes_complaint ON votes(complaint_id);
CREATE INDEX IF NOT EXISTS idx_votes_student ON votes(student_id);
CREATE INDEX IF NOT EXISTS idx_status_history_complaint ON status_history(complaint_id);
CREATE INDEX IF NOT EXISTS idx_users_student_id ON users(student_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- View for complaint statistics
CREATE OR REPLACE VIEW complaint_statistics AS
SELECT
    DATE_TRUNC('day', created_at) as date,
    COUNT(*) as total,
    COUNT(CASE WHEN status = 'NEW' THEN 1 END) as new,
    COUNT(CASE WHEN status = 'ASSIGNED' THEN 1 END) as assigned,
    COUNT(CASE WHEN status = 'IN_PROGRESS' THEN 1 END) as in_progress,
    COUNT(CASE WHEN status = 'RESOLUTION_ANNOUNCED' THEN 1 END) as resolved,
    COUNT(CASE WHEN status = 'CLOSED' THEN 1 END) as closed
FROM complaints
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY date DESC;

-- View for staff performance
CREATE OR REPLACE VIEW staff_performance AS
SELECT
    u.id as staff_id,
    u.full_name as staff_name,
    COUNT(c.id) as total_assigned,
    COUNT(CASE WHEN c.status = 'CLOSED' THEN 1 END) as resolved,
    AVG(EXTRACT(EPOCH FROM (c.resolved_at - c.assigned_at))/3600) as avg_resolution_hours,
    AVG(c.priority) as avg_priority
FROM users u
         LEFT JOIN complaints c ON u.id = c.assigned_to
WHERE u.role = 'STAFF' AND u.is_active = true
GROUP BY u.id, u.full_name
ORDER BY resolved DESC;

-- Materialized view for dashboard stats (refreshed daily)
CREATE MATERIALIZED VIEW dashboard_statistics AS
SELECT
    (SELECT COUNT(*) FROM complaints) as total_complaints,
    (SELECT COUNT(*) FROM complaints WHERE status = 'NEW') as new_complaints,
    (SELECT COUNT(*) FROM complaints WHERE status = 'IN_PROGRESS') as in_progress_complaints,
    (SELECT COUNT(*) FROM complaints WHERE status IN ('RESOLUTION_ANNOUNCED', 'CONFIRMED_BY_STUDENT', 'CLOSED')
                                       AND DATE(resolved_at) = CURRENT_DATE) as resolved_today,
    (SELECT AVG(priority) FROM complaints) as avg_priority,
    (SELECT COUNT(DISTINCT student_id) FROM complaints) as unique_complainers
WITH NO DATA;

-- Refresh function for materialized view
CREATE OR REPLACE FUNCTION refresh_dashboard_statistics()
    RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW dashboard_statistics;
END;
$$ LANGUAGE plpgsql;