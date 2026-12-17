import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword } from './server/db.js';
import { calculateMatches, StudentWithSkills } from './server/ai_matcher.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const SECRET_KEY = process.env.SECRET_KEY || 'skills-swap-super-secret-key-2026';

// Generous body limit for voice audio messages and sketch canvas PNG base64
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ==========================================================
// TOKEN & AUTH UTILITIES
// ==========================================================
function generateToken(userId: number, role: string = 'student'): string {
  const ts = Math.floor(Date.now() / 1000);
  const payload = `${userId}:${role}:${ts}`;
  const sig = crypto.createHmac('sha256', SECRET_KEY).update(payload).digest('hex');
  return `${payload}:${sig}`;
}

function verifyToken(token: string): { userId: number; role: string } | null {
  if (!token) return null;
  const parts = token.split(':');
  if (parts.length !== 4) return null;
  const [userIdStr, role, tsStr, sig] = parts;
  const payload = `${userIdStr}:${role}:${tsStr}`;
  const expectedSig = crypto.createHmac('sha256', SECRET_KEY).update(payload).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null;
  }
  const userId = parseInt(userIdStr, 10);
  if (isNaN(userId)) return null;
  return { userId, role };
}

interface AuthenticatedRequest extends Request {
  userId?: number;
  userRole?: string;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  const user = db.findUserById(decoded.userId);
  if (!user) {
    return res.status(401).json({ error: 'User account not found.' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'This account has been deactivated. Please contact support.' });
  }

  req.userId = user.id;
  req.userRole = decoded.role;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
  const decoded = verifyToken(token);
  if (!decoded || (decoded.role !== 'admin' && decoded.role !== 'superadmin')) {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  req.userId = decoded.userId;
  req.userRole = decoded.role;
  next();
}

function getStudentProfile(user: any) {
  const teachSkills = db.getTeachSkills(user.id).map(s => s.name);
  const learnSkills = db.getLearnSkills(user.id).map(s => s.name);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    course: user.course,
    academic_year: user.academic_year,
    bio: user.bio || '',
    college: user.college || '',
    avatar: user.avatar || '',
    teach_skills: teachSkills,
    learn_skills: learnSkills,
    created_at: user.created_at
  };
}

// ==========================================================
// AUTHENTICATION ROUTES
// ==========================================================
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { name, email, password, course, academic_year } = req.body;

  if (!name?.trim() || !email?.trim() || !password?.trim() || !course?.trim() || !academic_year?.trim()) {
    return res.status(400).json({ error: 'All fields (name, email, password, course, academic_year) are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return res.status(400).json({ error: 'Please enter a valid student email address.' });
  }

  if (password.trim().length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const existing = db.findUserByEmail(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
  }

  const newUser = db.createUser({
    name: name.trim(),
    email: cleanEmail,
    password_hash: hashPassword(password.trim()),
    course: course.trim(),
    academic_year: academic_year.trim(),
    bio: '',
    college: ''
  });

  const token = generateToken(newUser.id, 'student');
  const profile = getStudentProfile(newUser);

  // Send welcome notification
  db.createNotification(newUser.id, undefined, 'welcome', 'Welcome to Skills Swap!', 'Add the skills you can teach and what you want to learn to get matched with peers.');

  res.status(201).json({
    message: 'Registration successful',
    token,
    user: profile
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password?.trim()) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const user = db.findUserByEmail(cleanEmail);

  if (!user || user.password_hash !== hashPassword(password.trim())) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (!user.is_active) {
    return res.status(403).json({ error: 'Your account has been deactivated. Please contact support.' });
  }

  const token = generateToken(user.id, 'student');
  const profile = getStudentProfile(user);

  res.json({
    message: 'Login successful',
    token,
    user: profile
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = db.findUserById(req.userId!);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: getStudentProfile(user) });
});

// ==========================================================
// PROFILE & SKILLS ROUTES
// ==========================================================
app.get('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = db.findUserById(req.userId!);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: getStudentProfile(user) });
});

app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { name, course, academic_year, bio, college } = req.body;
  const updated = db.updateUser(req.userId!, {
    ...(name && { name: name.trim() }),
    ...(course && { course: course.trim() }),
    ...(academic_year && { academic_year: academic_year.trim() }),
    ...(bio !== undefined && { bio: bio.trim() }),
    ...(college !== undefined && { college: college.trim() })
  });

  if (!updated) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'Profile updated successfully', user: getStudentProfile(updated) });
});

app.get('/api/skills/catalog', (req: Request, res: Response) => {
  res.json({ skills: db.listSkills() });
});

// Teach Skills
app.get('/api/skills/teach', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ skills: db.getTeachSkills(req.userId!) });
});

app.post('/api/skills/teach', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { skill, proficiency } = req.body;
  if (!skill?.trim()) {
    return res.status(400).json({ error: 'Skill name is required' });
  }
  const result = db.addTeachSkill(req.userId!, skill.trim(), proficiency || 'Intermediate');
  res.status(201).json({ message: 'Teach skill added', skill: result.name });
});

app.delete('/api/skills/teach/:skillName', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const skillName = decodeURIComponent(req.params.skillName);
  const removed = db.removeTeachSkill(req.userId!, skillName);
  res.json({ message: removed ? 'Teach skill removed' : 'Skill not found in your profile' });
});

// Learn Skills
app.get('/api/skills/learn', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ skills: db.getLearnSkills(req.userId!) });
});

app.post('/api/skills/learn', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { skill, priority } = req.body;
  if (!skill?.trim()) {
    return res.status(400).json({ error: 'Skill name is required' });
  }
  const result = db.addLearnSkill(req.userId!, skill.trim(), priority || 'Normal');
  res.status(201).json({ message: 'Learn skill added', skill: result.name });
});

app.delete('/api/skills/learn/:skillName', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const skillName = decodeURIComponent(req.params.skillName);
  const removed = db.removeLearnSkill(req.userId!, skillName);
  res.json({ message: removed ? 'Learn skill removed' : 'Skill not found in your profile' });
});

// ==========================================================
// AI SKILL MATCHING
// ==========================================================
app.get('/api/matches', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const currentUserId = req.userId!;
  const currentUser = db.findUserById(currentUserId);
  if (!currentUser) return res.status(404).json({ error: 'User not found' });

  const currentStudentWithSkills: StudentWithSkills = {
    id: currentUser.id,
    name: currentUser.name,
    course: currentUser.course,
    academic_year: currentUser.academic_year,
    college: currentUser.college,
    bio: currentUser.bio,
    teach_skills: db.getTeachSkills(currentUser.id).map(s => s.name),
    learn_skills: db.getLearnSkills(currentUser.id).map(s => s.name)
  };

  const allUsers = db.listUsers();
  const candidates: StudentWithSkills[] = [];

  for (const u of allUsers) {
    if (u.id === currentUserId || !u.is_active) continue;
    if (db.isPairBlocked(currentUserId, u.id)) continue;

    const teachSkills = db.getTeachSkills(u.id).map(s => s.name);
    const learnSkills = db.getLearnSkills(u.id).map(s => s.name);
    const swapReq = db.findSwapRequest(currentUserId, u.id);

    candidates.push({
      id: u.id,
      name: u.name,
      course: u.course,
      academic_year: u.academic_year,
      college: u.college,
      bio: u.bio,
      teach_skills: teachSkills,
      learn_skills: learnSkills,
      swap_status: swapReq?.status || null,
      swap_id: swapReq?.id || null,
      is_sender: swapReq?.sender_id === currentUserId
    });
  }

  const matches = calculateMatches(currentStudentWithSkills, candidates);
  res.json({ matches });
});

// ==========================================================
// SEARCH STUDENTS AND SKILLS
// ==========================================================
app.get('/api/search', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const currentUserId = req.userId!;
  const query = (req.query.q as string || '').trim().toLowerCase();

  const allUsers = db.listUsers().filter(u => u.id !== currentUserId && u.is_active && !db.isPairBlocked(currentUserId, u.id));

  const results = allUsers.map(u => {
    const teachSkills = db.getTeachSkills(u.id).map(s => s.name);
    const learnSkills = db.getLearnSkills(u.id).map(s => s.name);
    const swapReq = db.findSwapRequest(currentUserId, u.id);

    return {
      id: u.id,
      name: u.name,
      course: u.course,
      academic_year: u.academic_year,
      college: u.college || '',
      bio: u.bio || '',
      teach_skills: teachSkills,
      learn_skills: learnSkills,
      swap_status: swapReq?.status || null,
      swap_id: swapReq?.id || null,
      is_sender: swapReq?.sender_id === currentUserId
    };
  }).filter(student => {
    if (!query) return true;
    const nameMatch = student.name.toLowerCase().includes(query);
    const courseMatch = student.course.toLowerCase().includes(query);
    const teachMatch = student.teach_skills.some(s => s.toLowerCase().includes(query));
    const learnMatch = student.learn_skills.some(s => s.toLowerCase().includes(query));
    return nameMatch || courseMatch || teachMatch || learnMatch;
  });

  res.json({ students: results });
});

// ==========================================================
// SWAP REQUESTS
// ==========================================================
app.get('/api/swap-requests', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const requests = db.listSwapRequests(req.userId!);
  res.json({ requests });
});

app.post('/api/swap-requests', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const senderId = req.userId!;
  const { receiver_id, offered_skill, requested_skill, message } = req.body;

  if (!receiver_id || !offered_skill?.trim() || !requested_skill?.trim()) {
    return res.status(400).json({ error: 'Receiver ID, offered skill, and requested skill are required.' });
  }

  const receiverIdNum = parseInt(receiver_id, 10);
  if (senderId === receiverIdNum) {
    return res.status(400).json({ error: 'You cannot send a swap request to yourself.' });
  }

  const receiver = db.findUserById(receiverIdNum);
  if (!receiver || !receiver.is_active) {
    return res.status(404).json({ error: 'Student not found or inactive.' });
  }

  if (db.isPairBlocked(senderId, receiverIdNum)) {
    return res.status(403).json({ error: 'Cannot interact with this student.' });
  }

  const existing = db.findSwapRequest(senderId, receiverIdNum);
  if (existing) {
    return res.status(409).json({ error: `A swap request between you and this student already exists (${existing.status}).` });
  }

  const request = db.createSwapRequest(senderId, receiverIdNum, offered_skill.trim(), requested_skill.trim(), message?.trim());

  const sender = db.findUserById(senderId);
  db.createNotification(
    receiverIdNum,
    senderId,
    'swap_request',
    'New Skill Swap Request',
    `${sender?.name || 'A student'} wants to swap skills: ${offered_skill} ⇄ ${requested_skill}`,
    '/requests'
  );

  res.status(201).json({ message: 'Swap request sent successfully', request });
});

app.put('/api/swap-requests/:id/respond', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const reqId = parseInt(req.params.id, 10);
  const { action } = req.body;

  if (action !== 'accept' && action !== 'reject') {
    return res.status(400).json({ error: "Action must be 'accept' or 'reject'" });
  }

  const swapReq = db.findSwapRequestById(reqId);
  if (!swapReq) {
    return res.status(404).json({ error: 'Swap request not found' });
  }

  if (swapReq.receiver_id !== req.userId!) {
    return res.status(403).json({ error: 'Only the recipient student can accept or reject this request.' });
  }

  const status = action === 'accept' ? 'accepted' : 'rejected';
  const updated = db.updateSwapStatus(reqId, status);

  const receiver = db.findUserById(req.userId!);
  const title = action === 'accept' ? 'Swap Request Accepted! 🎉' : 'Swap Request Update';
  const notifMsg = action === 'accept'
    ? `${receiver?.name || 'Student'} accepted your skill swap request! Safe chat, audio learning, notebook, and sketch pad are now unlocked.`
    : `${receiver?.name || 'Student'} declined the skill swap request.`;

  db.createNotification(swapReq.sender_id, req.userId!, `swap_${status}`, title, notifMsg, '/requests');

  res.json({ message: `Swap request ${status}`, request: updated });
});

// ==========================================================
// SAFE COMMUNICATION SPACE (CHAT, AUDIO, NOTEBOOK, SKETCH)
// BACKEND RULE: ONLY ALLOWED IF ACCEPTED SWAP REQUEST EXISTS
// ==========================================================

// Middleware for safe communication check
function checkSafeComm(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const partnerId = parseInt(req.params.partnerId, 10);
  if (isNaN(partnerId)) {
    return res.status(400).json({ error: 'Invalid partner ID' });
  }

  const check = db.isCommunicationAllowed(req.userId!, partnerId);
  if (!check.allowed) {
    return res.status(403).json({
      error: check.reason,
      safe_communication_locked: true,
      partner_id: partnerId
    });
  }

  (req as any).swapRequestId = check.swapId;
  (req as any).partnerId = partnerId;
  next();
}

// 1. Chat
app.get('/api/chat/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const swapId = (req as any).swapRequestId;
  const messages = db.getMessages(swapId);
  res.json({ messages, swap_request_id: swapId });
});

app.post('/api/chat/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const { content } = req.body;
  if (!content?.trim()) {
    return res.status(400).json({ error: 'Message content cannot be empty' });
  }

  const swapId = (req as any).swapRequestId;
  const partnerId = (req as any).partnerId;
  const msg = db.addMessage(req.userId!, partnerId, swapId, content.trim());

  const sender = db.findUserById(req.userId!);
  db.createNotification(
    partnerId,
    req.userId!,
    'chat',
    'New Chat Message',
    `${sender?.name || 'Partner'}: ${content.trim().substring(0, 45)}...`,
    `/learning-space/${partnerId}`
  );

  res.status(201).json({ message: 'Message sent', data: msg });
});

// 2. Audio Messages
app.get('/api/audio/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const swapId = (req as any).swapRequestId;
  const audioMessages = db.getAudioMessages(swapId);
  res.json({ audio_messages: audioMessages });
});

app.post('/api/audio/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const { audio_data, duration_seconds, mime_type } = req.body;
  if (!audio_data) {
    return res.status(400).json({ error: 'Audio data is required' });
  }

  const swapId = (req as any).swapRequestId;
  const partnerId = (req as any).partnerId;
  const audio = db.addAudioMessage(
    req.userId!,
    partnerId,
    swapId,
    audio_data,
    duration_seconds || 0,
    mime_type || 'audio/webm'
  );

  const sender = db.findUserById(req.userId!);
  db.createNotification(
    partnerId,
    req.userId!,
    'audio',
    'New Audio Learning Message 🎙️',
    `${sender?.name || 'Partner'} sent a voice note (${duration_seconds || 0}s).`,
    `/learning-space/${partnerId}`
  );

  res.status(201).json({ message: 'Audio message sent', data: audio });
});

// 3. Collaborative Notebooks
app.get('/api/notebooks/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const swapId = (req as any).swapRequestId;
  const notebooks = db.getNotebooks(swapId);
  res.json({ notebooks });
});

app.post('/api/notebooks/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const { title, content, tags } = req.body;
  const swapId = (req as any).swapRequestId;
  const partnerId = (req as any).partnerId;

  const notebook = db.createNotebook(
    req.userId!,
    partnerId,
    swapId,
    title?.trim() || 'Untitled Study Note',
    content || '',
    tags || ''
  );

  res.status(201).json({ message: 'Note created', data: notebook });
});

app.put('/api/notebooks/:partnerId/:noteId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const noteId = parseInt(req.params.noteId, 10);
  const swapId = (req as any).swapRequestId;
  const { title, content, tags } = req.body;

  const updated = db.updateNotebook(noteId, swapId, req.userId!, { title, content, tags });
  if (!updated) return res.status(404).json({ error: 'Note not found' });

  res.json({ message: 'Note saved', data: updated });
});

// 4. Digital Sketch Pad
app.get('/api/sketches/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const swapId = (req as any).swapRequestId;
  const sketches = db.getSketches(swapId);
  res.json({ sketches });
});

app.post('/api/sketches/:partnerId', requireAuth, checkSafeComm, (req: AuthenticatedRequest, res: Response) => {
  const { title, image_data } = req.body;
  if (!image_data) {
    return res.status(400).json({ error: 'Image sketch data is required' });
  }

  const swapId = (req as any).swapRequestId;
  const partnerId = (req as any).partnerId;

  const sketch = db.addSketch(
    req.userId!,
    partnerId,
    swapId,
    title?.trim() || 'Study Diagram',
    image_data
  );

  const sender = db.findUserById(req.userId!);
  db.createNotification(
    partnerId,
    req.userId!,
    'sketch',
    'New Sketch Shared 🎨',
    `${sender?.name || 'Partner'} shared a drawing: "${sketch.title}"`,
    `/learning-space/${partnerId}`
  );

  res.status(201).json({ message: 'Sketch saved and shared', data: sketch });
});

// ==========================================================
// REPORTS & BLOCKS
// ==========================================================
app.post('/api/reports', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { reported_user_id, reason, description } = req.body;
  if (!reported_user_id || !reason?.trim() || !description?.trim()) {
    return res.status(400).json({ error: 'Reported student, reason, and detailed description are required.' });
  }

  const reportedId = parseInt(reported_user_id, 10);
  if (req.userId! === reportedId) {
    return res.status(400).json({ error: 'You cannot report yourself.' });
  }

  const report = db.createReport(req.userId!, reportedId, reason.trim(), description.trim());
  res.status(201).json({ message: 'Report submitted. Our moderation team reviews all reports carefully.', report });
});

app.get('/api/blocks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const blocked = db.getBlockedUsers(req.userId!);
  res.json({ blocked_users: blocked });
});

app.post('/api/blocks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { blocked_user_id, reason } = req.body;
  if (!blocked_user_id) return res.status(400).json({ error: 'Target user ID required' });

  const targetId = parseInt(blocked_user_id, 10);
  if (req.userId! === targetId) return res.status(400).json({ error: 'You cannot block yourself' });

  const blocked = db.blockUser(req.userId!, targetId, reason || '');
  res.json({ message: blocked ? 'Student blocked' : 'Student was already blocked' });
});

app.delete('/api/blocks/:userId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const targetId = parseInt(req.params.userId, 10);
  const unblocked = db.unblockUser(req.userId!, targetId);
  res.json({ message: unblocked ? 'Student unblocked' : 'Student was not in your block list' });
});

// ==========================================================
// NOTIFICATIONS
// ==========================================================
app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const notifications = db.getNotifications(req.userId!);
  res.json({ notifications });
});

app.put('/api/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const notifId = parseInt(req.params.id, 10);
  const success = db.markNotificationRead(notifId, req.userId!);
  res.json({ message: success ? 'Marked read' : 'Notification not found' });
});

app.put('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  db.markAllNotificationsRead(req.userId!);
  res.json({ message: 'All notifications marked as read' });
});

// ==========================================================
// ADMIN PANEL ROUTES
// ==========================================================
app.post('/api/admin/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email?.trim() || !password?.trim()) {
    return res.status(400).json({ error: 'Admin email and password required.' });
  }

  const admin = db.findAdminByEmail(email.trim().toLowerCase());
  if (!admin || admin.password_hash !== hashPassword(password.trim())) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const token = generateToken(admin.id, admin.role);
  res.json({
    message: 'Admin authenticated',
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role
    }
  });
});

app.get('/api/admin/stats', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  res.json({ stats: db.getStats() });
});

app.get('/api/admin/students', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const students = db.listUsers().map(u => ({
    ...getStudentProfile(u),
    is_active: u.is_active
  }));
  res.json({ students });
});

app.put('/api/admin/students/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const studentId = parseInt(req.params.id, 10);
  const { is_active } = req.body;
  const user = db.findUserById(studentId);
  if (!user) return res.status(404).json({ error: 'Student not found' });

  db.updateUser(studentId, { is_active: Boolean(is_active) });
  res.json({ message: `Student status updated to ${is_active ? 'active' : 'suspended'}` });
});

app.get('/api/admin/reports', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  res.json({ reports: db.listReports() });
});

app.put('/api/admin/reports/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const reportId = parseInt(req.params.id, 10);
  const { status, admin_notes } = req.body;
  const updated = db.updateReportStatus(reportId, status, admin_notes);
  if (!updated) return res.status(404).json({ error: 'Report not found' });
  res.json({ message: 'Report status updated', report: updated });
});

app.get('/api/admin/requests', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  res.json({ requests: db.getAllSwapRequests() });
});

app.get('/api/admin/skills', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  res.json({ skills: db.listSkills() });
});

app.post('/api/admin/skills', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { name, category } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Skill name required' });
  const skill = db.findOrCreateSkill(name.trim(), category?.trim() || 'General');
  res.status(201).json({ message: 'Skill added to catalog', skill });
});

// ==========================================================
// START SERVER & VITE INTEGRATION
// ==========================================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Skills Swap] Full-stack Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
