# Skills Swap - Backend & MySQL Setup Guide

Skills Swap is a student-to-student skill exchange platform.
This folder contains the complete Python Flask REST API and MySQL database configuration.

---

## 1. Prerequisites
- Python 3.10+
- MySQL 8.0+
- pip

---

## 2. MySQL Setup Steps

1. Start your local MySQL service:
   ```bash
   sudo service mysql start
   # or: brew services start mysql
   ```

2. Log into MySQL:
   ```bash
   mysql -u root -p
   ```

3. Run the database initialization script:
   ```sql
   SOURCE /path/to/backend/database.sql;
   ```
   Or from bash:
   ```bash
   mysql -u root -p < database.sql
   ```

This will automatically create:
- Database: `skills_swap`
- Tables: `users`, `skills`, `teach_skills`, `learn_skills`, `swap_requests`, `messages`, `audio_messages`, `notebooks`, `sketches`, `reports`, `blocked_users`, `notifications`, `admins`
- Initial master skills catalog (Java, Python, React, SQL, etc.)
- Default administrator: `admin@skillsswap.edu` / `Admin@123`

---

## 3. Python Flask Setup

1. Create a virtual environment and activate it:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Configure environment variables in `.env` (or set them in shell):
   ```env
   SECRET_KEY=your_secret_key
   MYSQL_HOST=localhost
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_mysql_password
   MYSQL_DB=skills_swap
   PORT=5000
   ```

4. Run the Flask server:
   ```bash
   python app.py
   ```
   The REST API will be available at `http://localhost:5000/api`.

---

## 4. AI Skill Matching
The AI matching module (`ai_matcher.py`) uses scikit-learn's `TfidfVectorizer` and `cosine_similarity` to calculate bidirectional skill affinities between students (what student A teaches vs what student B wants to learn, plus reciprocal exchange bonuses).
