-- ==========================================================
-- Skills Swap - Complete MySQL Database Schema
-- Database Name: skills_swap
-- ==========================================================

CREATE DATABASE IF NOT EXISTS skills_swap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE skills_swap;

-- 1. Users Table (Students)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    course VARCHAR(120) NOT NULL,
    academic_year VARCHAR(50) NOT NULL,
    bio TEXT NULL,
    college VARCHAR(160) NULL,
    avatar VARCHAR(255) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Master Skills Catalog
CREATE TABLE IF NOT EXISTS skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(60) DEFAULT 'General',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_skill_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Teach Skills (What students can teach)
CREATE TABLE IF NOT EXISTS teach_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    skill_id INT NOT NULL,
    proficiency_level VARCHAR(50) DEFAULT 'Intermediate', -- Beginner, Intermediate, Advanced, Expert
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
    UNIQUE KEY uq_user_teach (user_id, skill_id),
    INDEX idx_teach_user (user_id),
    INDEX idx_teach_skill (skill_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Learn Skills (What students want to learn)
CREATE TABLE IF NOT EXISTS learn_skills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    skill_id INT NOT NULL,
    priority_level VARCHAR(50) DEFAULT 'Normal', -- High, Normal, Low
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
    UNIQUE KEY uq_user_learn (user_id, skill_id),
    INDEX idx_learn_user (user_id),
    INDEX idx_learn_skill (skill_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Swap Requests
CREATE TABLE IF NOT EXISTS swap_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    offered_skill VARCHAR(100) NOT NULL,
    requested_skill VARCHAR(100) NOT NULL,
    message TEXT NULL,
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    responded_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_swap_sender (sender_id),
    INDEX idx_swap_receiver (receiver_id),
    INDEX idx_swap_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Safe Chat Messages (Only for accepted swaps)
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    swap_request_id INT NOT NULL,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (swap_request_id) REFERENCES swap_requests(id) ON DELETE CASCADE,
    INDEX idx_msg_swap (swap_request_id),
    INDEX idx_msg_users (sender_id, receiver_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Audio Learning Messages
CREATE TABLE IF NOT EXISTS audio_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    swap_request_id INT NOT NULL,
    audio_data MEDIUMTEXT NOT NULL, -- base64 data url or file storage uri
    duration_seconds INT DEFAULT 0,
    mime_type VARCHAR(50) DEFAULT 'audio/webm',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (swap_request_id) REFERENCES swap_requests(id) ON DELETE CASCADE,
    INDEX idx_audio_swap (swap_request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Collaborative Digital Notebooks
CREATE TABLE IF NOT EXISTS notebooks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    creator_id INT NOT NULL,
    partner_id INT NOT NULL,
    swap_request_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    content LONGTEXT NOT NULL,
    tags VARCHAR(255) NULL,
    updated_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (partner_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (swap_request_id) REFERENCES swap_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_nb_swap (swap_request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Digital Sketches
CREATE TABLE IF NOT EXISTS sketches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    creator_id INT NOT NULL,
    partner_id INT NOT NULL,
    swap_request_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    image_data LONGTEXT NOT NULL, -- base64 PNG data
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (partner_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (swap_request_id) REFERENCES swap_requests(id) ON DELETE CASCADE,
    INDEX idx_sketch_swap (swap_request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. Reports
CREATE TABLE IF NOT EXISTS reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reporter_id INT NOT NULL,
    reported_user_id INT NOT NULL,
    reason VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('pending', 'investigating', 'resolved', 'dismissed') DEFAULT 'pending',
    admin_notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reported_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_report_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. Blocked Users
CREATE TABLE IF NOT EXISTS blocked_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    blocker_id INT NOT NULL,
    blocked_id INT NOT NULL,
    reason VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_block_pair (blocker_id, blocked_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12. Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    sender_id INT NULL,
    type VARCHAR(50) NOT NULL, -- 'swap_request', 'swap_accepted', 'swap_rejected', 'new_message', 'audio_message', 'notebook_update', 'sketch_shared'
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    link VARCHAR(255) NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_notif_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 13. Admins
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed default skills catalog if empty
INSERT IGNORE INTO skills (name, category) VALUES
('Java', 'Programming'),
('Python', 'Programming'),
('JavaScript', 'Web Development'),
('TypeScript', 'Web Development'),
('React', 'Web Development'),
('Node.js', 'Backend Development'),
('HTML', 'Web Development'),
('CSS', 'Web Development'),
('Tailwind CSS', 'Web Development'),
('SQL', 'Databases'),
('MySQL', 'Databases'),
('MongoDB', 'Databases'),
('Machine Learning', 'Artificial Intelligence'),
('Deep Learning', 'Artificial Intelligence'),
('Data Structures', 'Computer Science'),
('Algorithms', 'Computer Science'),
('Git & GitHub', 'DevOps & Tools'),
('Docker', 'DevOps & Tools'),
('Salesforce', 'Enterprise Software'),
('C++', 'Programming'),
('C#', 'Programming'),
('Flutter', 'Mobile Development'),
('Android Studio', 'Mobile Development'),
('Cybersecurity', 'Security'),
('Data Science', 'Data Analytics');

-- Seed default admin account (Password: Admin@123)
-- Hash generated using SHA-256 with salt: 1fa8b532d849fa81f8ee96f4b6fa72e729a99fe4b93b4a45ebaa3d1c4475e5be
INSERT IGNORE INTO admins (name, email, password_hash, role) VALUES
('System Administrator', 'admin@skillsswap.edu', '1fa8b532d849fa81f8ee96f4b6fa72e729a99fe4b93b4a45ebaa3d1c4475e5be', 'superadmin');
