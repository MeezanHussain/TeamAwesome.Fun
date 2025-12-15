-- Create the application user if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'teamawesome') THEN
    CREATE USER teamawesome WITH PASSWORD 'password123';
  END IF;
END
$$;

-- Grant necessary permissions
GRANT ALL PRIVILEGES ON DATABASE testdb TO teamawesome;
GRANT ALL PRIVILEGES ON SCHEMA public TO teamawesome;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO teamawesome;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO teamawesome;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO teamawesome;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO teamawesome;

CREATE TABLE users (
  id UUID PRIMARY KEY NOT NULL,

  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  user_name VARCHAR(50) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,

  password TEXT NOT NULL CHECK (char_length(password) >= 8),

  bio TEXT CHECK (char_length(bio) <= 1000),
  profile_picture_url TEXT CHECK (char_length(profile_picture_url) <= 500),

  is_profile_public BOOLEAN DEFAULT false,
  is_email_verified BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create OTP verification table
CREATE TABLE otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  otp_type VARCHAR(20) NOT NULL CHECK (otp_type IN ('signup', 'login')),
  expires_at TIMESTAMP NOT NULL,
  is_used BOOLEAN DEFAULT false,
  attempts INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for better OTP query performance
CREATE INDEX IF NOT EXISTS idx_otp_verifications_email ON otp_verifications(email);
CREATE INDEX IF NOT EXISTS idx_otp_verifications_user_id ON otp_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_otp_verifications_expires_at ON otp_verifications(expires_at);

-- Create login attempts table for rate limiting
CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  attempt_time TIMESTAMP NOT NULL DEFAULT NOW(),
  is_successful BOOLEAN NOT NULL DEFAULT FALSE,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for efficient rate limiting queries
CREATE INDEX IF NOT EXISTS idx_login_attempts_email_recent 
  ON login_attempts(email, attempt_time DESC) 
  WHERE is_successful = FALSE;
CREATE INDEX IF NOT EXISTS idx_login_attempts_created_at 
  ON login_attempts(created_at);

-- Function to clean up old login attempts (older than 24 hours)
CREATE OR REPLACE FUNCTION cleanup_old_login_attempts()
RETURNS void AS $$
BEGIN
  DELETE FROM login_attempts 
  WHERE attempt_time < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

CREATE TABLE user_links (
  id SERIAL PRIMARY KEY,

  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  title VARCHAR(100) NOT NULL CHECK (char_length(title) > 0),
  url TEXT NOT NULL CHECK (char_length(url) <= 500),

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE reports (
  id SERIAL PRIMARY KEY,

  reported_user UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reporter_id UUID REFERENCES users(id) ON DELETE SET NULL,

  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 10 AND 1000),

  reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  status VARCHAR(10) NOT NULL CHECK (status IN ('pending', 'resolved'))
);

CREATE TABLE follows (
  id SERIAL PRIMARY KEY,

  follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  followed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT unique_follow_pair UNIQUE (follower_id, following_id),
  CONSTRAINT no_self_follow CHECK (follower_id <> following_id)
);


CREATE TABLE follow_requests (
  id SERIAL PRIMARY KEY,

  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),

  CONSTRAINT unique_follow_request UNIQUE (requester_id, target_id),
  CONSTRAINT no_self_request CHECK (requester_id <> target_id)
);


CREATE TABLE followers_summary (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  followers_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  description TEXT CHECK (char_length(description) <= 500),
  image_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at DESC);

-- Create likes table for projects
CREATE TABLE IF NOT EXISTS project_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, project_id)
);

-- Create index for likes
CREATE INDEX IF NOT EXISTS idx_project_likes_project_id ON project_likes(project_id);
CREATE INDEX IF NOT EXISTS idx_project_likes_user_id ON project_likes(user_id);

-- Include Swinburne schema and data
-- Swinburne Student Project Template Database Schema Extensions

-- Create Swinburne Units reference table
CREATE TABLE IF NOT EXISTS swinburne_units (
  id SERIAL PRIMARY KEY,
  unit_code VARCHAR(10) UNIQUE NOT NULL,
  unit_name VARCHAR(200) NOT NULL,
  faculty VARCHAR(100),
  campus VARCHAR(20)[] NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Swinburne Projects table (extends base projects table)
CREATE TABLE IF NOT EXISTS swinburne_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  
  -- Course Information
  unit_code VARCHAR(10) NOT NULL,
  unit_name VARCHAR(200) NOT NULL,
  semester VARCHAR(20) NOT NULL,
  academic_year INTEGER NOT NULL,
  campus VARCHAR(20) NOT NULL CHECK (campus IN ('Hawthorn', 'Sarawak', 'Online')),
  
  -- Project Details
  project_type VARCHAR(20) NOT NULL CHECK (project_type IN ('Individual', 'Group', 'Assignment', 'Research', 'Capstone')),
  assessment_weight VARCHAR(50),
  due_date DATE,
  
  -- Collaboration Management
  collaboration_status VARCHAR(20) NOT NULL DEFAULT 'Open' CHECK (collaboration_status IN ('Open', 'Invite Only', 'Closed')),
  
  -- Lifecycle
  status VARCHAR(20) NOT NULL DEFAULT 'Not Started' CHECK (status IN ('Not Started', 'Planning', 'In Progress', 'Review', 'Completed', 'Submitted')),
  progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  
  -- Privacy
  visibility VARCHAR(20) NOT NULL DEFAULT 'Swinburne Only' CHECK (visibility IN ('Public', 'Swinburne Only', 'Team Only', 'Private')),
  instructor_code VARCHAR(50),
  
  -- Academic
  final_grade VARCHAR(10),
  
  -- Tags for project categorization
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Collaboration Invitations table
CREATE TABLE IF NOT EXISTS project_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES swinburne_projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Invitation details
  invited_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'Member' CHECK (role IN ('Owner', 'Admin', 'Member', 'Viewer')),
  status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected', 'Removed')),
  
  invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP,
  
  UNIQUE(project_id, user_id)
);

-- Create Project Milestones table
CREATE TABLE IF NOT EXISTS project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES swinburne_projects(id) ON DELETE CASCADE,
  
  title VARCHAR(200) NOT NULL,
  description TEXT,
  due_date DATE,
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP,
  completed_by UUID REFERENCES users(id),
  
  -- For milestone ordering
  order_index INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create table for storing user skills
CREATE TABLE IF NOT EXISTS public.user_skills (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL,
    skill VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_swinburne_projects_base_project_id ON swinburne_projects(base_project_id);
CREATE INDEX IF NOT EXISTS idx_swinburne_projects_unit_code ON swinburne_projects(unit_code);
CREATE INDEX IF NOT EXISTS idx_swinburne_projects_semester ON swinburne_projects(semester, academic_year);
CREATE INDEX IF NOT EXISTS idx_swinburne_projects_campus ON swinburne_projects(campus);
CREATE INDEX IF NOT EXISTS idx_swinburne_projects_status ON swinburne_projects(status);
CREATE INDEX IF NOT EXISTS idx_swinburne_projects_visibility ON swinburne_projects(visibility);
CREATE INDEX IF NOT EXISTS idx_swinburne_projects_collaboration_status ON swinburne_projects(collaboration_status);

CREATE INDEX IF NOT EXISTS idx_project_collaborators_project_id ON project_collaborators(project_id);
CREATE INDEX IF NOT EXISTS idx_project_collaborators_user_id ON project_collaborators(user_id);
CREATE INDEX IF NOT EXISTS idx_project_collaborators_status ON project_collaborators(status);

CREATE INDEX IF NOT EXISTS idx_project_milestones_project_id ON project_milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_project_milestones_due_date ON project_milestones(due_date);
CREATE INDEX IF NOT EXISTS idx_project_milestones_completed ON project_milestones(is_completed);

CREATE INDEX IF NOT EXISTS idx_swinburne_units_code ON swinburne_units(unit_code);
CREATE INDEX IF NOT EXISTS idx_swinburne_units_active ON swinburne_units(is_active);

-- Insert sample Swinburne units data
INSERT INTO swinburne_units (unit_code, unit_name, faculty, campus) VALUES
('COS10011', 'Creating Web Applications', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('TNE10006', 'Network Administration', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Sarawak']),
('COS20007', 'Object Oriented Programming', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('TNE30026', 'Network Systems Administration', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Sarawak']),
('COS30043', 'Interface Design and Development', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS30017', 'Software Development for Mobile Devices', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('ICT30017', 'Advanced Software Development Techniques', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS80001', 'Computing Project 1', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS80002', 'Computing Project 2', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('TNE80001', 'Telecommunications Project 1', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Sarawak']),
('TNE80002', 'Telecommunications Project 2', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Sarawak']),
('COS20019', 'Cloud Computing Architecture', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS30020', 'Artificial Intelligence for Games', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS30018', 'Intelligent Systems', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS30002', 'Games Programming', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS30045', 'Data Structures and Patterns', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS80013', 'Internet Technologies', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('INF30029', 'Information Technology Project Management', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS30019', 'Cloud Computing Architecture', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online']),
('COS30024', 'Numerical and Symbolic Computing', 'Science, Engineering and Technology', ARRAY['Hawthorn', 'Online'])
ON CONFLICT (unit_code) DO NOTHING;