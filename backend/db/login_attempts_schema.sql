-- Schema for tracking failed login attempts
-- This table tracks login attempts to implement rate limiting

CREATE TABLE IF NOT EXISTS login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    attempt_time TIMESTAMP NOT NULL DEFAULT NOW(),
    is_successful BOOLEAN NOT NULL DEFAULT FALSE,
    ip_address VARCHAR(45), -- Optional: stores IPv4 or IPv6
    user_agent TEXT, -- Optional: stores browser/device info
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Index for efficient querying by email and time
    CONSTRAINT idx_login_attempts_email_time 
        UNIQUE (email, attempt_time)
);

-- Index for fast lookups of recent attempts by email
CREATE INDEX IF NOT EXISTS idx_login_attempts_email_recent 
    ON login_attempts(email, attempt_time DESC) 
    WHERE is_successful = FALSE;

-- Index for cleanup of old records
CREATE INDEX IF NOT EXISTS idx_login_attempts_created_at 
    ON login_attempts(created_at);

-- Optional: Function to automatically clean up old login attempts (older than 24 hours)
CREATE OR REPLACE FUNCTION cleanup_old_login_attempts()
RETURNS void AS $$
BEGIN
    DELETE FROM login_attempts 
    WHERE attempt_time < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

-- Note: You can set up a cron job or scheduled task to run cleanup_old_login_attempts() periodically
