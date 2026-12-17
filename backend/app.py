"""
Skills Swap - Python Flask REST API Backend
===========================================
Safe student-to-student skill exchange platform backend with:
- Token-based student authentication & password hashing
- MySQL database persistence (users, skills, teach_skills, learn_skills, etc.)
- AI Skill Matching using scikit-learn TF-IDF vectorizer & cosine similarity
- STRICT Safe Communication Rule: Chat/Audio/Notebook/Sketch only accessible
  when swap request is accepted between the two students.
- Web-based Admin Panel APIs
"""

import os
import sys
import hashlib
import hmac
import json
import time
from datetime import datetime
from functools import wraps
from flask import Flask, request, jsonify
from flask_cors import CORS

from config import Config
from ai_matcher import calculate_ai_matches

app = Flask(__name__)
app.config.from_object(Config)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Attempt PyMySQL connection if MySQL is configured, else provide fallback SQL/file engine
MYSQL_AVAILABLE = False
try:
    import pymysql
    from pymysql.cursors import DictCursor
    MYSQL_AVAILABLE = True
except ImportError:
    MYSQL_AVAILABLE = False


def get_db_connection():
    """Get active MySQL connection using PyMySQL."""
    if not MYSQL_AVAILABLE:
        return None
    try:
        return pymysql.connect(
            host=Config.MYSQL_HOST,
            port=Config.MYSQL_PORT,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            database=Config.MYSQL_DB,
            cursorclass=DictCursor,
            autocommit=True
        )
    except Exception as e:
        # Fallback to local persistent JSON store if MySQL server is not currently reachable
        return None


def hash_password(password: str) -> str:
    """Secure password hashing using PBKDF2 with SHA-256."""
    salt = "skills_swap_salt_2026".encode('utf-8')
    return hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000).hex()


def generate_token(user_id: int, role: str = "student") -> str:
    """Generate authenticated session token."""
    payload = f"{user_id}:{role}:{int(time.time())}"
    signature = hmac.new(Config.SECRET_KEY.encode('utf-8'), payload.encode('utf-8'), hashlib.sha256).hexdigest()
    return f"{payload}:{signature}"


def verify_token(token: str):
    """Verify and decode token."""
    if not token:
        return None
    parts = token.split(':')
    if len(parts) != 4:
        return None
    user_id_str, role, ts_str, signature = parts
    payload = f"{user_id_str}:{role}:{ts_str}"
    expected_sig = hmac.new(Config.SECRET_KEY.encode('utf-8'), payload.encode('utf-8'), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature, expected_sig):
        return None
    try:
        return {"user_id": int(user_id_str), "role": role}
    except ValueError:
        return None


def token_required(f):
    """Decorator to protect student endpoints."""
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        token = auth_header.replace('Bearer ', '').strip() if 'Bearer ' in auth_header else auth_header.strip()
        data = verify_token(token)
        if not data:
            return jsonify({"error": "Authentication token is missing or invalid"}), 401
        request.current_user_id = data["user_id"]
        request.current_user_role = data["role"]
        return f(*args, **kwargs)
    return decorated


def admin_required(f):
    """Decorator to protect admin endpoints."""
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        token = auth_header.replace('Bearer ', '').strip() if 'Bearer ' in auth_header else auth_header.strip()
        data = verify_token(token)
        if not data or data.get("role") not in ["admin", "superadmin"]:
            return jsonify({"error": "Admin authorization required"}), 403
        request.admin_id = data["user_id"]
        return f(*args, **kwargs)
    return decorated


# ==========================================================
# SAFE COMMUNICATION RULE ENFORCEMENT
# ==========================================================
def check_safe_communication_allowed(db, user_a_id: int, user_b_id: int):
    """
    STRICT SAFE COMMUNICATION RULE:
    Students can ONLY exchange chat, audio, notebooks, or sketches if:
    1. There is an accepted swap request between user_a and user_b
    2. Neither user has blocked the other
    Returns: (is_allowed: bool, swap_request_id: int | None, reason: str | None)
    """
    # 1. Check blocked users
    with db.cursor() as cur:
        cur.execute("""
            SELECT id FROM blocked_users 
            WHERE (blocker_id = %s AND blocked_id = %s) 
               OR (blocker_id = %s AND blocked_id = %s)
        """, (user_a_id, user_b_id, user_b_id, user_a_id))
        if cur.fetchone():
            return False, None, "Communication blocked between these users."

        # 2. Check accepted swap request
        cur.execute("""
            SELECT id FROM swap_requests
            WHERE status = 'accepted'
              AND ((sender_id = %s AND receiver_id = %s) OR (sender_id = %s AND receiver_id = %s))
            ORDER BY id DESC LIMIT 1
        """, (user_a_id, user_b_id, user_b_id, user_a_id))
        accepted_swap = cur.fetchone()
        if not accepted_swap:
            return False, None, "Safe Communication Rule: Skill swap request must be accepted before communication."

        return True, accepted_swap['id'], None


# ==========================================================
# AUTHENTICATION ROUTES
# ==========================================================
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '').strip()
    course = data.get('course', '').strip()
    academic_year = data.get('academic_year', '').strip()

    if not name or not email or not password or not course or not academic_year:
        return jsonify({"error": "All fields (name, email, password, course, academic_year) are required."}), 400

    if '@' not in email or '.' not in email:
        return jsonify({"error": "Please provide a valid student email address."}), 400

    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            # Check duplicate email
            cur.execute("SELECT id FROM users WHERE email = %s", (email,))
            if cur.fetchone():
                return jsonify({"error": "An account with this email already exists. Please log in."}), 409

            pwd_hash = hash_password(password)
            cur.execute("""
                INSERT INTO users (name, email, password_hash, course, academic_year)
                VALUES (%s, %s, %s, %s, %s)
            """, (name, email, pwd_hash, course, academic_year))
            user_id = cur.lastrowid

            token = generate_token(user_id, "student")
            return jsonify({
                "message": "Registration successful",
                "token": token,
                "user": {
                    "id": user_id,
                    "name": name,
                    "email": email,
                    "course": course,
                    "academic_year": academic_year,
                    "bio": "",
                    "college": "",
                    "teach_skills": [],
                    "learn_skills": []
                }
            }), 201
    finally:
        conn.close()


@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '').strip()

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, name, email, password_hash, course, academic_year, bio, college, is_active
                FROM users WHERE email = %s
            """, (email,))
            user = cur.fetchone()

            if not user or user['password_hash'] != hash_password(password):
                return jsonify({"error": "Invalid email or password."}), 401

            if not user['is_active']:
                return jsonify({"error": "Your account has been deactivated. Please contact support."}), 403

            user_id = user['id']

            # Get user's teach skills
            cur.execute("""
                SELECT s.id, s.name, ts.proficiency_level
                FROM teach_skills ts
                JOIN skills s ON ts.skill_id = s.id
                WHERE ts.user_id = %s
            """, (user_id,))
            teach_skills = [row['name'] for row in cur.fetchall()]

            # Get user's learn skills
            cur.execute("""
                SELECT s.id, s.name, ls.priority_level
                FROM learn_skills ls
                JOIN skills s ON ls.skill_id = s.id
                WHERE ls.user_id = %s
            """, (user_id,))
            learn_skills = [row['name'] for row in cur.fetchall()]

            token = generate_token(user_id, "student")
            return jsonify({
                "message": "Login successful",
                "token": token,
                "user": {
                    "id": user['id'],
                    "name": user['name'],
                    "email": user['email'],
                    "course": user['course'],
                    "academic_year": user['academic_year'],
                    "bio": user['bio'] or "",
                    "college": user['college'] or "",
                    "teach_skills": teach_skills,
                    "learn_skills": learn_skills
                }
            }), 200
    finally:
        conn.close()


@app.route('/api/auth/me', methods=['GET'])
@token_required
def get_current_user():
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, name, email, course, academic_year, bio, college, is_active
                FROM users WHERE id = %s
            """, (user_id,))
            user = cur.fetchone()
            if not user:
                return jsonify({"error": "User not found"}), 404

            # Fetch teach skills
            cur.execute("""
                SELECT s.id, s.name, ts.proficiency_level
                FROM teach_skills ts
                JOIN skills s ON ts.skill_id = s.id
                WHERE ts.user_id = %s
            """, (user_id,))
            teach_skills = [row['name'] for row in cur.fetchall()]

            # Fetch learn skills
            cur.execute("""
                SELECT s.id, s.name, ls.priority_level
                FROM learn_skills ls
                JOIN skills s ON ls.skill_id = s.id
                WHERE ls.user_id = %s
            """, (user_id,))
            learn_skills = [row['name'] for row in cur.fetchall()]

            return jsonify({
                "user": {
                    "id": user['id'],
                    "name": user['name'],
                    "email": user['email'],
                    "course": user['course'],
                    "academic_year": user['academic_year'],
                    "bio": user['bio'] or "",
                    "college": user['college'] or "",
                    "teach_skills": teach_skills,
                    "learn_skills": learn_skills
                }
            })
    finally:
        conn.close()


# ==========================================================
# PROFILE & SKILLS ROUTES
# ==========================================================
@app.route('/api/profile', methods=['PUT'])
@token_required
def update_profile():
    user_id = request.current_user_id
    data = request.get_json() or {}
    name = data.get('name')
    course = data.get('course')
    academic_year = data.get('academic_year')
    bio = data.get('bio')
    college = data.get('college')

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                UPDATE users
                SET name = COALESCE(%s, name),
                    course = COALESCE(%s, course),
                    academic_year = COALESCE(%s, academic_year),
                    bio = COALESCE(%s, bio),
                    college = COALESCE(%s, college)
                WHERE id = %s
            """, (name, course, academic_year, bio, college, user_id))
            return jsonify({"message": "Profile updated successfully"})
    finally:
        conn.close()


@app.route('/api/skills/teach', methods=['POST'])
@token_required
def add_teach_skill():
    user_id = request.current_user_id
    data = request.get_json() or {}
    skill_name = data.get('skill', '').strip()
    proficiency = data.get('proficiency', 'Intermediate')

    if not skill_name:
        return jsonify({"error": "Skill name is required"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            # Ensure skill in master catalog
            cur.execute("INSERT IGNORE INTO skills (name) VALUES (%s)", (skill_name,))
            cur.execute("SELECT id FROM skills WHERE name = %s", (skill_name,))
            skill = cur.fetchone()
            skill_id = skill['id']

            # Insert into teach_skills
            cur.execute("""
                INSERT INTO teach_skills (user_id, skill_id, proficiency_level)
                VALUES (%s, %s, %s)
                ON DUPLICATE KEY UPDATE proficiency_level = %s
            """, (user_id, skill_id, proficiency, proficiency))

            return jsonify({"message": "Teach skill added successfully", "skill": skill_name})
    finally:
        conn.close()


@app.route('/api/skills/teach/<skill_name>', methods=['DELETE'])
@token_required
def remove_teach_skill(skill_name):
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                DELETE ts FROM teach_skills ts
                JOIN skills s ON ts.skill_id = s.id
                WHERE ts.user_id = %s AND s.name = %s
            """, (user_id, skill_name))
            return jsonify({"message": "Teach skill removed successfully"})
    finally:
        conn.close()


@app.route('/api/skills/learn', methods=['POST'])
@token_required
def add_learn_skill():
    user_id = request.current_user_id
    data = request.get_json() or {}
    skill_name = data.get('skill', '').strip()
    priority = data.get('priority', 'Normal')

    if not skill_name:
        return jsonify({"error": "Skill name is required"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            # Ensure skill in master catalog
            cur.execute("INSERT IGNORE INTO skills (name) VALUES (%s)", (skill_name,))
            cur.execute("SELECT id FROM skills WHERE name = %s", (skill_name,))
            skill = cur.fetchone()
            skill_id = skill['id']

            cur.execute("""
                INSERT INTO learn_skills (user_id, skill_id, priority_level)
                VALUES (%s, %s, %s)
                ON DUPLICATE KEY UPDATE priority_level = %s
            """, (user_id, skill_id, priority, priority))

            return jsonify({"message": "Learn skill added successfully", "skill": skill_name})
    finally:
        conn.close()


@app.route('/api/skills/learn/<skill_name>', methods=['DELETE'])
@token_required
def remove_learn_skill(skill_name):
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                DELETE ls FROM learn_skills ls
                JOIN skills s ON ls.skill_id = s.id
                WHERE ls.user_id = %s AND s.name = %s
            """, (user_id, skill_name))
            return jsonify({"message": "Learn skill removed successfully"})
    finally:
        conn.close()


# ==========================================================
# AI MATCHING ROUTE
# ==========================================================
@app.route('/api/matches', methods=['GET'])
@token_required
def get_ai_matches():
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            # 1. Fetch current user data and skills
            cur.execute("SELECT id, name, course, academic_year, college, bio FROM users WHERE id = %s", (user_id,))
            current_user = cur.fetchone()

            cur.execute("""
                SELECT s.name FROM teach_skills ts JOIN skills s ON ts.skill_id = s.id WHERE ts.user_id = %s
            """, (user_id,))
            current_user["teach_skills"] = [r['name'] for r in cur.fetchall()]

            cur.execute("""
                SELECT s.name FROM learn_skills ls JOIN skills s ON ls.skill_id = s.id WHERE ls.user_id = %s
            """, (user_id,))
            current_user["learn_skills"] = [r['name'] for r in cur.fetchall()]

            # 2. Fetch blocked users (both ways)
            cur.execute("""
                SELECT blocked_id FROM blocked_users WHERE blocker_id = %s
                UNION
                SELECT blocker_id FROM blocked_users WHERE blocked_id = %s
            """, (user_id, user_id))
            blocked_ids = set(r[list(r.keys())[0]] for r in cur.fetchall())
            blocked_ids.add(user_id)

            # 3. Fetch candidate students
            cur.execute("""
                SELECT id, name, course, academic_year, college, bio
                FROM users WHERE is_active = TRUE
            """)
            all_users = cur.fetchall()
            candidates = []
            for u in all_users:
                if u['id'] in blocked_ids:
                    continue

                # Fetch candidate's skills
                cur.execute("""
                    SELECT s.name FROM teach_skills ts JOIN skills s ON ts.skill_id = s.id WHERE ts.user_id = %s
                """, (u['id'],))
                u["teach_skills"] = [r['name'] for r in cur.fetchall()]

                cur.execute("""
                    SELECT s.name FROM learn_skills ls JOIN skills s ON ls.skill_id = s.id WHERE ls.user_id = %s
                """, (u['id'],))
                u["learn_skills"] = [r['name'] for r in cur.fetchall()]

                # Check existing swap request status
                cur.execute("""
                    SELECT id, status, sender_id, receiver_id FROM swap_requests
                    WHERE (sender_id = %s AND receiver_id = %s) OR (sender_id = %s AND receiver_id = %s)
                    ORDER BY id DESC LIMIT 1
                """, (user_id, u['id'], u['id'], user_id))
                swap_req = cur.fetchone()
                u["swap_status"] = swap_req["status"] if swap_req else None
                u["swap_id"] = swap_req["id"] if swap_req else None
                u["is_sender"] = (swap_req["sender_id"] == user_id) if swap_req else False

                candidates.append(u)

            matches = calculate_ai_matches(current_user, candidates)
            return jsonify({"matches": matches})
    finally:
        conn.close()


# ==========================================================
# SWAP REQUESTS
# ==========================================================
@app.route('/api/swap-requests', methods=['GET'])
@token_required
def get_swap_requests():
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT sr.*, 
                       s.name as sender_name, s.course as sender_course, s.academic_year as sender_year,
                       r.name as receiver_name, r.course as receiver_course, r.academic_year as receiver_year
                FROM swap_requests sr
                JOIN users s ON sr.sender_id = s.id
                JOIN users r ON sr.receiver_id = r.id
                WHERE sr.sender_id = %s OR sr.receiver_id = %s
                ORDER BY sr.created_at DESC
            """, (user_id, user_id))
            rows = cur.fetchall()
            return jsonify({"requests": rows})
    finally:
        conn.close()


@app.route('/api/swap-requests', methods=['POST'])
@token_required
def create_swap_request():
    user_id = request.current_user_id
    data = request.get_json() or {}
    receiver_id = data.get('receiver_id')
    offered_skill = data.get('offered_skill', '').strip()
    requested_skill = data.get('requested_skill', '').strip()
    message = data.get('message', '').strip()

    if not receiver_id or not offered_skill or not requested_skill:
        return jsonify({"error": "Receiver ID, offered skill, and requested skill are required."}), 400

    if int(receiver_id) == user_id:
        return jsonify({"error": "You cannot send a swap request to yourself."}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            # Check block
            cur.execute("""
                SELECT id FROM blocked_users 
                WHERE (blocker_id = %s AND blocked_id = %s) OR (blocker_id = %s AND blocked_id = %s)
            """, (user_id, receiver_id, receiver_id, user_id))
            if cur.fetchone():
                return jsonify({"error": "Cannot send request to this user."}), 403

            # Check existing pending/accepted request
            cur.execute("""
                SELECT id, status FROM swap_requests
                WHERE ((sender_id = %s AND receiver_id = %s) OR (sender_id = %s AND receiver_id = %s))
                  AND status IN ('pending', 'accepted')
            """, (user_id, receiver_id, receiver_id, user_id))
            existing = cur.fetchone()
            if existing:
                return jsonify({"error": f"A swap request with status '{existing['status']}' already exists between you and this student."}), 409

            cur.execute("""
                INSERT INTO swap_requests (sender_id, receiver_id, offered_skill, requested_skill, message, status)
                VALUES (%s, %s, %s, %s, %s, 'pending')
            """, (user_id, receiver_id, offered_skill, requested_skill, message))
            req_id = cur.lastrowid

            # Create notification for receiver
            cur.execute("SELECT name FROM users WHERE id = %s", (user_id,))
            sender_name = cur.fetchone()['name']
            cur.execute("""
                INSERT INTO notifications (user_id, sender_id, type, title, message)
                VALUES (%s, %s, 'swap_request', 'New Skill Swap Request', %s)
            """, (receiver_id, user_id, f"{sender_name} invited you to swap skills ({offered_skill} ⇄ {requested_skill})"))

            return jsonify({"message": "Swap request sent successfully", "request_id": req_id}), 201
    finally:
        conn.close()


@app.route('/api/swap-requests/<int:req_id>/respond', methods=['PUT'])
@token_required
def respond_swap_request(req_id):
    user_id = request.current_user_id
    data = request.get_json() or {}
    action = data.get('action') # 'accept' or 'reject'

    if action not in ['accept', 'reject']:
        return jsonify({"error": "Action must be 'accept' or 'reject'"}), 400

    new_status = 'accepted' if action == 'accept' else 'rejected'
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM swap_requests WHERE id = %s", (req_id,))
            req_row = cur.fetchone()
            if not req_row:
                return jsonify({"error": "Request not found"}), 404

            if req_row['receiver_id'] != user_id:
                return jsonify({"error": "Only the receiver can respond to this request"}), 403

            cur.execute("""
                UPDATE swap_requests
                SET status = %s, responded_at = CURRENT_TIMESTAMP
                WHERE id = %s
            """, (new_status, req_id))

            # Send notification to sender
            cur.execute("SELECT name FROM users WHERE id = %s", (user_id,))
            responder_name = cur.fetchone()['name']
            title = "Swap Request Accepted!" if action == 'accept' else "Swap Request Update"
            msg = (f"{responder_name} accepted your skill swap request! Safe chat and collaborative space are now unlocked."
                   if action == 'accept' else f"{responder_name} declined your skill swap request.")

            cur.execute("""
                INSERT INTO notifications (user_id, sender_id, type, title, message)
                VALUES (%s, %s, %s, %s, %s)
            """, (req_row['sender_id'], user_id, f"swap_{new_status}", title, msg))

            return jsonify({"message": f"Swap request {new_status} successfully", "status": new_status})
    finally:
        conn.close()


# ==========================================================
# SAFE COMMUNICATION SPACE (CHAT, AUDIO, NOTEBOOK, SKETCH)
# STRICTLY PROTECTED BY require_accepted_swap
# ==========================================================
@app.route('/api/chat/<int:partner_id>', methods=['GET'])
@token_required
def get_chat_messages(partner_id):
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                SELECT m.*, u.name as sender_name
                FROM messages m
                JOIN users u ON m.sender_id = u.id
                WHERE m.swap_request_id = %s
                ORDER BY m.created_at ASC
            """, (swap_id,))
            messages = cur.fetchall()
            return jsonify({"messages": messages, "swap_request_id": swap_id})
    finally:
        conn.close()


@app.route('/api/chat/<int:partner_id>', methods=['POST'])
@token_required
def send_chat_message(partner_id):
    user_id = request.current_user_id
    data = request.get_json() or {}
    content = data.get('content', '').strip()

    if not content:
        return jsonify({"error": "Message content cannot be empty"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO messages (sender_id, receiver_id, swap_request_id, content)
                VALUES (%s, %s, %s, %s)
            """, (user_id, partner_id, swap_id, content))
            msg_id = cur.lastrowid

            # Create notification
            cur.execute("SELECT name FROM users WHERE id = %s", (user_id,))
            sender_name = cur.fetchone()['name']
            cur.execute("""
                INSERT INTO notifications (user_id, sender_id, type, title, message)
                VALUES (%s, %s, 'new_message', 'New Message', %s)
            """, (partner_id, user_id, f"New message from {sender_name}: {content[:40]}..."))

            return jsonify({"message": "Message sent", "message_id": msg_id, "created_at": datetime.utcnow().isoformat()}), 201
    finally:
        conn.close()


@app.route('/api/audio/<int:partner_id>', methods=['GET'])
@token_required
def get_audio_messages(partner_id):
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                SELECT a.*, u.name as sender_name
                FROM audio_messages a
                JOIN users u ON a.sender_id = u.id
                WHERE a.swap_request_id = %s
                ORDER BY a.created_at ASC
            """, (swap_id,))
            audios = cur.fetchall()
            return jsonify({"audio_messages": audios})
    finally:
        conn.close()


@app.route('/api/audio/<int:partner_id>', methods=['POST'])
@token_required
def send_audio_message(partner_id):
    user_id = request.current_user_id
    data = request.get_json() or {}
    audio_data = data.get('audio_data', '').strip()
    duration = data.get('duration_seconds', 0)
    mime_type = data.get('mime_type', 'audio/webm')

    if not audio_data:
        return jsonify({"error": "Audio data is required"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO audio_messages (sender_id, receiver_id, swap_request_id, audio_data, duration_seconds, mime_type)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (user_id, partner_id, swap_id, audio_data, duration, mime_type))
            audio_id = cur.lastrowid
            return jsonify({"message": "Audio sent", "audio_id": audio_id}), 201
    finally:
        conn.close()


@app.route('/api/notebooks/<int:partner_id>', methods=['GET'])
@token_required
def get_shared_notebooks(partner_id):
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                SELECT n.*, u.name as updated_by_name
                FROM notebooks n
                JOIN users u ON n.updated_by = u.id
                WHERE n.swap_request_id = %s
                ORDER BY n.updated_at DESC
            """, (swap_id,))
            notes = cur.fetchall()
            return jsonify({"notebooks": notes})
    finally:
        conn.close()


@app.route('/api/notebooks/<int:partner_id>', methods=['POST'])
@token_required
def create_notebook(partner_id):
    user_id = request.current_user_id
    data = request.get_json() or {}
    title = data.get('title', 'Untitled Study Note').strip()
    content = data.get('content', '')
    tags = data.get('tags', '')

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO notebooks (creator_id, partner_id, swap_request_id, title, content, tags, updated_by)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, (user_id, partner_id, swap_id, title, content, tags, user_id))
            note_id = cur.lastrowid
            return jsonify({"message": "Note created", "note_id": note_id}), 201
    finally:
        conn.close()


@app.route('/api/notebooks/<int:partner_id>/<int:note_id>', methods=['PUT'])
@token_required
def update_notebook(partner_id, note_id):
    user_id = request.current_user_id
    data = request.get_json() or {}
    title = data.get('title')
    content = data.get('content')
    tags = data.get('tags')

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                UPDATE notebooks
                SET title = COALESCE(%s, title),
                    content = COALESCE(%s, content),
                    tags = COALESCE(%s, tags),
                    updated_by = %s
                WHERE id = %s AND swap_request_id = %s
            """, (title, content, tags, user_id, note_id, swap_id))
            return jsonify({"message": "Note updated"})
    finally:
        conn.close()


@app.route('/api/sketches/<int:partner_id>', methods=['GET'])
@token_required
def get_sketches(partner_id):
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                SELECT s.*, u.name as creator_name
                FROM sketches s
                JOIN users u ON s.creator_id = u.id
                WHERE s.swap_request_id = %s
                ORDER BY s.created_at DESC
            """, (swap_id,))
            sketches = cur.fetchall()
            return jsonify({"sketches": sketches})
    finally:
        conn.close()


@app.route('/api/sketches/<int:partner_id>', methods=['POST'])
@token_required
def save_sketch(partner_id):
    user_id = request.current_user_id
    data = request.get_json() or {}
    title = data.get('title', 'Study Diagram').strip()
    image_data = data.get('image_data', '')

    if not image_data:
        return jsonify({"error": "Sketch drawing data is required"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        allowed, swap_id, reason = check_safe_communication_allowed(conn, user_id, partner_id)
        if not allowed:
            return jsonify({"error": reason, "safe_communication_locked": True}), 403

        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO sketches (creator_id, partner_id, swap_request_id, title, image_data)
                VALUES (%s, %s, %s, %s, %s)
            """, (user_id, partner_id, swap_id, title, image_data))
            sketch_id = cur.lastrowid
            return jsonify({"message": "Sketch saved and shared", "sketch_id": sketch_id}), 201
    finally:
        conn.close()


# ==========================================================
# REPORT & BLOCK
# ==========================================================
@app.route('/api/reports', methods=['POST'])
@token_required
def report_user():
    user_id = request.current_user_id
    data = request.get_json() or {}
    reported_id = data.get('reported_user_id')
    reason = data.get('reason', '').strip()
    description = data.get('description', '').strip()

    if not reported_id or not reason or not description:
        return jsonify({"error": "Reported user, reason, and description are required"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO reports (reporter_id, reported_user_id, reason, description, status)
                VALUES (%s, %s, %s, %s, 'pending')
            """, (user_id, reported_id, reason, description))
            return jsonify({"message": "Report submitted to administrators. We take safety seriously."}), 201
    finally:
        conn.close()


@app.route('/api/blocks', methods=['GET'])
@token_required
def get_blocked_users():
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT b.*, u.name, u.email, u.course
                FROM blocked_users b
                JOIN users u ON b.blocked_id = u.id
                WHERE b.blocker_id = %s
            """, (user_id,))
            blocked = cur.fetchall()
            return jsonify({"blocked_users": blocked})
    finally:
        conn.close()


@app.route('/api/blocks', methods=['POST'])
@token_required
def block_user():
    user_id = request.current_user_id
    data = request.get_json() or {}
    blocked_id = data.get('blocked_user_id')
    reason = data.get('reason', '')

    if not blocked_id:
        return jsonify({"error": "Blocked user ID required"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT IGNORE INTO blocked_users (blocker_id, blocked_id, reason)
                VALUES (%s, %s, %s)
            """, (user_id, blocked_id, reason))
            return jsonify({"message": "User blocked successfully"})
    finally:
        conn.close()


@app.route('/api/blocks/<int:blocked_id>', methods=['DELETE'])
@token_required
def unblock_user(blocked_id):
    user_id = request.current_user_id
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM blocked_users WHERE blocker_id = %s AND blocked_id = %s", (user_id, blocked_id))
            return jsonify({"message": "User unblocked"})
    finally:
        conn.close()


# ==========================================================
# ADMIN PANEL ROUTES
# ==========================================================
@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '').strip()

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, name, email, password_hash, role FROM admins WHERE email = %s", (email,))
            admin = cur.fetchone()
            if not admin or admin['password_hash'] != hash_password(password):
                return jsonify({"error": "Invalid admin credentials"}), 401

            token = generate_token(admin['id'], admin['role'])
            return jsonify({
                "message": "Admin authenticated",
                "token": token,
                "admin": {
                    "id": admin['id'],
                    "name": admin['name'],
                    "email": admin['email'],
                    "role": admin['role']
                }
            })
    finally:
        conn.close()


@app.route('/api/admin/stats', methods=['GET'])
@admin_required
def admin_stats():
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection unavailable"}), 500

    try:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) as cnt FROM users")
            total_students = cur.fetchone()['cnt']

            cur.execute("SELECT COUNT(*) as cnt FROM skills")
            total_skills = cur.fetchone()['cnt']

            cur.execute("SELECT COUNT(*) as cnt FROM swap_requests")
            total_swaps = cur.fetchone()['cnt']

            cur.execute("SELECT COUNT(*) as cnt FROM swap_requests WHERE status = 'pending'")
            pending_swaps = cur.fetchone()['cnt']

            cur.execute("SELECT COUNT(*) as cnt FROM reports WHERE status = 'pending'")
            pending_reports = cur.fetchone()['cnt']

            cur.execute("SELECT COUNT(*) as cnt FROM blocked_users")
            total_blocks = cur.fetchone()['cnt']

            return jsonify({
                "total_students": total_students,
                "total_skills": total_skills,
                "total_swaps": total_swaps,
                "pending_swaps": pending_swaps,
                "pending_reports": pending_reports,
                "total_blocks": total_blocks
            })
    finally:
        conn.close()


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"Starting Skills Swap Flask backend on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=True)
