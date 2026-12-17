import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { DatabaseSchema, User, Skill, TeachSkill, LearnSkill, SwapRequest, Message, AudioMessage, Notebook, Sketch, Report, BlockedUser, Notification, Admin } from './types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'skills_swap_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function hashPassword(password: string): string {
  const salt = 'skills_swap_salt_2026';
  return crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
}

function getInitialDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  
  // Default skills catalog
  const defaultSkills = [
    'Java', 'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 
    'HTML', 'CSS', 'Tailwind CSS', 'SQL', 'MySQL', 'MongoDB', 
    'Machine Learning', 'Deep Learning', 'Data Structures', 'Algorithms', 
    'Git & GitHub', 'Docker', 'Salesforce', 'C++', 'C#', 'Flutter', 
    'Android Studio', 'Cybersecurity', 'Data Science'
  ];

  const skills: Skill[] = defaultSkills.map((name, index) => ({
    id: index + 1,
    name,
    category: 'Computer Science & Software',
    created_at: now
  }));

  // Initial demo students (Rahul and Priya) to demonstrate immediate AI matching
  const initialUsers: User[] = [
    {
      id: 1,
      name: 'Rahul Sharma',
      email: 'rahul@student.edu',
      password_hash: hashPassword('Rahul@123'),
      course: 'Computer Science & Engineering',
      academic_year: '3rd Year',
      bio: 'Enthusiastic about backend development and algorithms. Looking to build modern web frontends!',
      college: 'National Institute of Technology',
      is_active: true,
      created_at: now,
      updated_at: now
    },
    {
      id: 2,
      name: 'Priya Patel',
      email: 'priya@student.edu',
      password_hash: hashPassword('Priya@123'),
      course: 'Information Technology',
      academic_year: '3rd Year',
      bio: 'Frontend enthusiast working with React & UI design. Eager to master Java and Data Structures.',
      college: 'Institute of Engineering & Tech',
      is_active: true,
      created_at: now,
      updated_at: now
    }
  ];

  // Rahul teaches Java, Python; wants to learn React
  const teachSkills: TeachSkill[] = [
    { id: 1, user_id: 1, skill_id: 1, proficiency_level: 'Advanced', created_at: now }, // Java
    { id: 2, user_id: 1, skill_id: 2, proficiency_level: 'Advanced', created_at: now }, // Python
    { id: 3, user_id: 2, skill_id: 5, proficiency_level: 'Intermediate', created_at: now }, // React
    { id: 4, user_id: 2, skill_id: 7, proficiency_level: 'Advanced', created_at: now }  // HTML
  ];

  const learnSkills: LearnSkill[] = [
    { id: 1, user_id: 1, skill_id: 5, priority_level: 'High', created_at: now }, // React
    { id: 2, user_id: 2, skill_id: 1, priority_level: 'High', created_at: now }  // Java
  ];

  const initialAdmins: Admin[] = [
    {
      id: 1,
      name: 'Platform Administrator',
      email: 'admin@skillsswap.edu',
      password_hash: hashPassword('Admin@123'),
      role: 'superadmin',
      created_at: now
    }
  ];

  const initialSwaps: SwapRequest[] = [
    {
      id: 1,
      sender_id: 1, // Rahul
      receiver_id: 2, // Priya
      offered_skill: 'Java',
      requested_skill: 'React',
      message: "Hi Priya! I'd love to teach you Java OOP & Data Structures in exchange for React guidance.",
      status: 'accepted',
      created_at: now,
      updated_at: now
    }
  ];

  const initialMessages: Message[] = [
    {
      id: 1,
      sender_id: 1,
      receiver_id: 2,
      swap_request_id: 1,
      content: 'Hello Priya! Thanks for accepting the swap request. Shall we review Spring Boot & React basics?',
      is_read: true,
      created_at: now
    },
    {
      id: 2,
      sender_id: 2,
      receiver_id: 1,
      swap_request_id: 1,
      content: 'Hey Rahul! Excited to collaborate. I have prepared some initial notes on component state and hooks in our shared notebook.',
      is_read: true,
      created_at: now
    }
  ];

  const initialNotes: Notebook[] = [
    {
      id: 1,
      creator_id: 2,
      partner_id: 1,
      swap_request_id: 1,
      title: 'React Hooks & State Management Guide',
      content: '# React Key Concepts\n- useState: Local component state\n- useEffect: Lifecycle side-effects\n- Custom hooks for modular API consumption\n\nNext session: Redux Toolkit vs Context API.',
      tags: 'react, hooks, state',
      updated_by: 2,
      created_at: now,
      updated_at: now
    }
  ];

  const initialSketches: Sketch[] = [
    {
      id: 1,
      creator_id: 1,
      partner_id: 2,
      swap_request_id: 1,
      title: 'MVC & REST Architecture Flow',
      image_data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      created_at: now
    }
  ];

  const initialNotifications: Notification[] = [
    {
      id: 1,
      user_id: 1,
      sender_id: 2,
      type: 'swap_accepted',
      title: 'Swap Request Accepted! 🎉',
      message: 'Priya Patel accepted your skill swap request for Java ⇄ React. Safe learning space unlocked!',
      link: '/requests',
      is_read: true,
      created_at: now
    }
  ];

  return {
    users: initialUsers,
    skills,
    teach_skills: teachSkills,
    learn_skills: learnSkills,
    swap_requests: initialSwaps,
    messages: initialMessages,
    audio_messages: [],
    notebooks: initialNotes,
    sketches: initialSketches,
    reports: [],
    blocked_users: [],
    notifications: initialNotifications,
    admins: initialAdmins,
    counters: {
      users: 2,
      skills: defaultSkills.length,
      teach_skills: 4,
      learn_skills: 2,
      swap_requests: 1,
      messages: 2,
      audio_messages: 0,
      notebooks: 1,
      sketches: 1,
      reports: 0,
      blocked_users: 0,
      notifications: 1,
      admins: 1
    }
  };
}

class DatabaseStore {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadData();
  }

  private loadData(): DatabaseSchema {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        console.log(`[DB] Successfully loaded persistent database from ${DB_FILE} with ${parsed.users?.length || 0} users.`);
        return parsed;
      } catch (err) {
        console.error('[DB] Error loading existing database file, preserving file and initializing fallback:', err);
      }
    }
    console.log('[DB] No database file found. Initializing persistent storage file...');
    const initial = getInitialDatabase();
    this.saveDataDirect(initial);
    return initial;
  }

  private saveDataDirect(data: DatabaseSchema): void {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('[DB] Error persisting database to disk:', err);
    }
  }

  public persist(): void {
    this.saveDataDirect(this.data);
  }

  // ================= USERS =================
  public findUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public findUserById(id: number): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public createUser(userData: Omit<User, 'id' | 'created_at' | 'updated_at' | 'is_active'>): User {
    this.data.counters.users += 1;
    const now = new Date().toISOString();
    const newUser: User = {
      id: this.data.counters.users,
      ...userData,
      is_active: true,
      created_at: now,
      updated_at: now
    };
    this.data.users.push(newUser);
    this.persist();
    return newUser;
  }

  public updateUser(id: number, fields: Partial<Pick<User, 'name' | 'course' | 'academic_year' | 'bio' | 'college' | 'avatar' | 'is_active'>>): User | null {
    const user = this.findUserById(id);
    if (!user) return null;
    Object.assign(user, fields, { updated_at: new Date().toISOString() });
    this.persist();
    return user;
  }

  public listUsers(): User[] {
    return this.data.users;
  }

  // ================= SKILLS =================
  public listSkills(): Skill[] {
    return this.data.skills;
  }

  public findOrCreateSkill(name: string, category: string = 'General'): Skill {
    const trimmed = name.trim();
    let skill = this.data.skills.find(s => s.name.toLowerCase() === trimmed.toLowerCase());
    if (!skill) {
      this.data.counters.skills += 1;
      skill = {
        id: this.data.counters.skills,
        name: trimmed,
        category,
        created_at: new Date().toISOString()
      };
      this.data.skills.push(skill);
      this.persist();
    }
    return skill;
  }

  // ================= TEACH SKILLS =================
  public getTeachSkills(userId: number): { id: number; skillId: number; name: string; proficiency_level: string }[] {
    const records = this.data.teach_skills.filter(ts => ts.user_id === userId);
    return records.map(ts => {
      const s = this.data.skills.find(sk => sk.id === ts.skill_id);
      return {
        id: ts.id,
        skillId: ts.skill_id,
        name: s ? s.name : 'Unknown Skill',
        proficiency_level: ts.proficiency_level
      };
    });
  }

  public addTeachSkill(userId: number, skillName: string, proficiency: string = 'Intermediate'): { name: string } {
    const skill = this.findOrCreateSkill(skillName);
    const existing = this.data.teach_skills.find(ts => ts.user_id === userId && ts.skill_id === skill.id);
    if (existing) {
      existing.proficiency_level = proficiency;
    } else {
      this.data.counters.teach_skills += 1;
      this.data.teach_skills.push({
        id: this.data.counters.teach_skills,
        user_id: userId,
        skill_id: skill.id,
        proficiency_level: proficiency,
        created_at: new Date().toISOString()
      });
    }
    this.persist();
    return { name: skill.name };
  }

  public removeTeachSkill(userId: number, skillName: string): boolean {
    const skill = this.data.skills.find(s => s.name.toLowerCase() === skillName.toLowerCase().trim());
    if (!skill) return false;
    const initialLen = this.data.teach_skills.length;
    this.data.teach_skills = this.data.teach_skills.filter(ts => !(ts.user_id === userId && ts.skill_id === skill.id));
    if (this.data.teach_skills.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  // ================= LEARN SKILLS =================
  public getLearnSkills(userId: number): { id: number; skillId: number; name: string; priority_level: string }[] {
    const records = this.data.learn_skills.filter(ls => ls.user_id === userId);
    return records.map(ls => {
      const s = this.data.skills.find(sk => sk.id === ls.skill_id);
      return {
        id: ls.id,
        skillId: ls.skill_id,
        name: s ? s.name : 'Unknown Skill',
        priority_level: ls.priority_level
      };
    });
  }

  public addLearnSkill(userId: number, skillName: string, priority: string = 'Normal'): { name: string } {
    const skill = this.findOrCreateSkill(skillName);
    const existing = this.data.learn_skills.find(ls => ls.user_id === userId && ls.skill_id === skill.id);
    if (existing) {
      existing.priority_level = priority;
    } else {
      this.data.counters.learn_skills += 1;
      this.data.learn_skills.push({
        id: this.data.counters.learn_skills,
        user_id: userId,
        skill_id: skill.id,
        priority_level: priority,
        created_at: new Date().toISOString()
      });
    }
    this.persist();
    return { name: skill.name };
  }

  public removeLearnSkill(userId: number, skillName: string): boolean {
    const skill = this.data.skills.find(s => s.name.toLowerCase() === skillName.toLowerCase().trim());
    if (!skill) return false;
    const initialLen = this.data.learn_skills.length;
    this.data.learn_skills = this.data.learn_skills.filter(ls => !(ls.user_id === userId && ls.skill_id === skill.id));
    if (this.data.learn_skills.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  // ================= SWAP REQUESTS =================
  public listSwapRequests(userId: number): any[] {
    return this.data.swap_requests
      .filter(sr => sr.sender_id === userId || sr.receiver_id === userId)
      .map(sr => {
        const sender = this.findUserById(sr.sender_id);
        const receiver = this.findUserById(sr.receiver_id);
        return {
          ...sr,
          sender_name: sender?.name || 'Student',
          sender_course: sender?.course || '',
          sender_year: sender?.academic_year || '',
          receiver_name: receiver?.name || 'Student',
          receiver_course: receiver?.course || '',
          receiver_year: receiver?.academic_year || ''
        };
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public findSwapRequest(senderId: number, receiverId: number): SwapRequest | undefined {
    return this.data.swap_requests.find(sr => 
      ((sr.sender_id === senderId && sr.receiver_id === receiverId) ||
       (sr.sender_id === receiverId && sr.receiver_id === senderId)) &&
      (sr.status === 'pending' || sr.status === 'accepted')
    );
  }

  public findSwapRequestById(id: number): SwapRequest | undefined {
    return this.data.swap_requests.find(sr => sr.id === id);
  }

  public createSwapRequest(senderId: number, receiverId: number, offeredSkill: string, requestedSkill: string, message?: string): SwapRequest {
    this.data.counters.swap_requests += 1;
    const newReq: SwapRequest = {
      id: this.data.counters.swap_requests,
      sender_id: senderId,
      receiver_id: receiverId,
      offered_skill: offeredSkill,
      requested_skill: requestedSkill,
      message,
      status: 'pending',
      created_at: new Date().toISOString()
    };
    this.data.swap_requests.push(newReq);
    this.persist();
    return newReq;
  }

  public updateSwapStatus(reqId: number, status: 'accepted' | 'rejected'): SwapRequest | null {
    const req = this.findSwapRequestById(reqId);
    if (!req) return null;
    req.status = status;
    req.responded_at = new Date().toISOString();
    this.persist();
    return req;
  }

  public getAllSwapRequests(): any[] {
    return this.data.swap_requests.map(sr => {
      const sender = this.findUserById(sr.sender_id);
      const receiver = this.findUserById(sr.receiver_id);
      return {
        ...sr,
        sender_name: sender?.name || 'Student',
        receiver_name: receiver?.name || 'Student'
      };
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  // ================= SAFE COMMUNICATION CHECK =================
  public isCommunicationAllowed(userA: number, userB: number): { allowed: boolean; swapId?: number; reason?: string } {
    // Check blocked
    const blocked = this.data.blocked_users.some(b => 
      (b.blocker_id === userA && b.blocked_id === userB) ||
      (b.blocker_id === userB && b.blocked_id === userA)
    );
    if (blocked) {
      return { allowed: false, reason: 'Communication blocked between these users.' };
    }

    // Check accepted swap request
    const acceptedSwap = this.data.swap_requests.find(sr => 
      sr.status === 'accepted' &&
      ((sr.sender_id === userA && sr.receiver_id === userB) ||
       (sr.sender_id === userB && sr.receiver_id === userA))
    );

    if (!acceptedSwap) {
      return { allowed: false, reason: 'Safe Communication Rule: You must have an accepted skill swap request to communicate or share materials.' };
    }

    return { allowed: true, swapId: acceptedSwap.id };
  }

  // ================= MESSAGES (CHAT) =================
  public getMessages(swapRequestId: number): (Message & { sender_name: string })[] {
    return this.data.messages
      .filter(m => m.swap_request_id === swapRequestId)
      .map(m => ({
        ...m,
        sender_name: this.findUserById(m.sender_id)?.name || 'Student'
      }))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  public addMessage(senderId: number, receiverId: number, swapRequestId: number, content: string): Message {
    this.data.counters.messages += 1;
    const msg: Message = {
      id: this.data.counters.messages,
      sender_id: senderId,
      receiver_id: receiverId,
      swap_request_id: swapRequestId,
      content,
      is_read: false,
      created_at: new Date().toISOString()
    };
    this.data.messages.push(msg);
    this.persist();
    return msg;
  }

  // ================= AUDIO MESSAGES =================
  public getAudioMessages(swapRequestId: number): (AudioMessage & { sender_name: string })[] {
    return this.data.audio_messages
      .filter(a => a.swap_request_id === swapRequestId)
      .map(a => ({
        ...a,
        sender_name: this.findUserById(a.sender_id)?.name || 'Student'
      }))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  public addAudioMessage(senderId: number, receiverId: number, swapRequestId: number, audioData: string, durationSeconds: number, mimeType: string): AudioMessage {
    this.data.counters.audio_messages += 1;
    const audio: AudioMessage = {
      id: this.data.counters.audio_messages,
      sender_id: senderId,
      receiver_id: receiverId,
      swap_request_id: swapRequestId,
      audio_data: audioData,
      duration_seconds: durationSeconds,
      mime_type: mimeType,
      created_at: new Date().toISOString()
    };
    this.data.audio_messages.push(audio);
    this.persist();
    return audio;
  }

  // ================= NOTEBOOKS =================
  public getNotebooks(swapRequestId: number): (Notebook & { updated_by_name: string })[] {
    return this.data.notebooks
      .filter(n => n.swap_request_id === swapRequestId)
      .map(n => ({
        ...n,
        updated_by_name: this.findUserById(n.updated_by)?.name || 'Student'
      }))
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  }

  public createNotebook(creatorId: number, partnerId: number, swapRequestId: number, title: string, content: string, tags?: string): Notebook {
    this.data.counters.notebooks += 1;
    const now = new Date().toISOString();
    const nb: Notebook = {
      id: this.data.counters.notebooks,
      creator_id: creatorId,
      partner_id: partnerId,
      swap_request_id: swapRequestId,
      title: title || 'Untitled Study Note',
      content: content || '',
      tags,
      updated_by: creatorId,
      created_at: now,
      updated_at: now
    };
    this.data.notebooks.push(nb);
    this.persist();
    return nb;
  }

  public updateNotebook(noteId: number, swapRequestId: number, updatedBy: number, fields: { title?: string; content?: string; tags?: string }): Notebook | null {
    const nb = this.data.notebooks.find(n => n.id === noteId && n.swap_request_id === swapRequestId);
    if (!nb) return null;
    if (fields.title !== undefined) nb.title = fields.title;
    if (fields.content !== undefined) nb.content = fields.content;
    if (fields.tags !== undefined) nb.tags = fields.tags;
    nb.updated_by = updatedBy;
    nb.updated_at = new Date().toISOString();
    this.persist();
    return nb;
  }

  // ================= SKETCHES =================
  public getSketches(swapRequestId: number): (Sketch & { creator_name: string })[] {
    return this.data.sketches
      .filter(s => s.swap_request_id === swapRequestId)
      .map(s => ({
        ...s,
        creator_name: this.findUserById(s.creator_id)?.name || 'Student'
      }))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public addSketch(creatorId: number, partnerId: number, swapRequestId: number, title: string, imageData: string): Sketch {
    this.data.counters.sketches += 1;
    const sketch: Sketch = {
      id: this.data.counters.sketches,
      creator_id: creatorId,
      partner_id: partnerId,
      swap_request_id: swapRequestId,
      title: title || 'Study Diagram',
      image_data: imageData,
      created_at: new Date().toISOString()
    };
    this.data.sketches.push(sketch);
    this.persist();
    return sketch;
  }

  // ================= REPORTS =================
  public createReport(reporterId: number, reportedUserId: number, reason: string, description: string): Report {
    this.data.counters.reports += 1;
    const report: Report = {
      id: this.data.counters.reports,
      reporter_id: reporterId,
      reported_user_id: reportedUserId,
      reason,
      description,
      status: 'pending',
      created_at: new Date().toISOString()
    };
    this.data.reports.push(report);
    this.persist();
    return report;
  }

  public listReports(): (Report & { reporter_name: string; reported_name: string })[] {
    return this.data.reports.map(r => ({
      ...r,
      reporter_name: this.findUserById(r.reporter_id)?.name || 'Unknown',
      reported_name: this.findUserById(r.reported_user_id)?.name || 'Unknown'
    })).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public updateReportStatus(reportId: number, status: 'pending' | 'investigating' | 'resolved' | 'dismissed', adminNotes?: string): Report | null {
    const report = this.data.reports.find(r => r.id === reportId);
    if (!report) return null;
    report.status = status;
    if (adminNotes !== undefined) report.admin_notes = adminNotes;
    this.persist();
    return report;
  }

  // ================= BLOCKED USERS =================
  public getBlockedUsers(userId: number): (BlockedUser & { name: string; email: string; course: string })[] {
    return this.data.blocked_users
      .filter(b => b.blocker_id === userId)
      .map(b => {
        const u = this.findUserById(b.blocked_id);
        return {
          ...b,
          name: u?.name || 'Student',
          email: u?.email || '',
          course: u?.course || ''
        };
      });
  }

  public blockUser(blockerId: number, blockedId: number, reason?: string): boolean {
    const existing = this.data.blocked_users.find(b => b.blocker_id === blockerId && b.blocked_id === blockedId);
    if (existing) return false;
    this.data.counters.blocked_users += 1;
    this.data.blocked_users.push({
      id: this.data.counters.blocked_users,
      blocker_id: blockerId,
      blocked_id: blockedId,
      reason,
      created_at: new Date().toISOString()
    });
    this.persist();
    return true;
  }

  public unblockUser(blockerId: number, blockedId: number): boolean {
    const initialLen = this.data.blocked_users.length;
    this.data.blocked_users = this.data.blocked_users.filter(b => !(b.blocker_id === blockerId && b.blocked_id === blockedId));
    if (this.data.blocked_users.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  public isPairBlocked(userA: number, userB: number): boolean {
    return this.data.blocked_users.some(b => 
      (b.blocker_id === userA && b.blocked_id === userB) ||
      (b.blocker_id === userB && b.blocked_id === userA)
    );
  }

  // ================= NOTIFICATIONS =================
  public getNotifications(userId: number): Notification[] {
    return this.data.notifications
      .filter(n => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public createNotification(userId: number, senderId: number | undefined, type: string, title: string, message: string, link?: string): Notification {
    this.data.counters.notifications += 1;
    const notif: Notification = {
      id: this.data.counters.notifications,
      user_id: userId,
      sender_id: senderId,
      type,
      title,
      message,
      link,
      is_read: false,
      created_at: new Date().toISOString()
    };
    this.data.notifications.push(notif);
    this.persist();
    return notif;
  }

  public markNotificationRead(notifId: number, userId: number): boolean {
    const notif = this.data.notifications.find(n => n.id === notifId && n.user_id === userId);
    if (notif) {
      notif.is_read = true;
      this.persist();
      return true;
    }
    return false;
  }

  public markAllNotificationsRead(userId: number): boolean {
    let changed = false;
    this.data.notifications.forEach(n => {
      if (n.user_id === userId && !n.is_read) {
        n.is_read = true;
        changed = true;
      }
    });
    if (changed) this.persist();
    return changed;
  }

  // ================= ADMINS & STATS =================
  public findAdminByEmail(email: string): Admin | undefined {
    return this.data.admins.find(a => a.email.toLowerCase() === email.toLowerCase());
  }

  public getStats() {
    return {
      total_students: this.data.users.length,
      total_skills: this.data.skills.length,
      total_swaps: this.data.swap_requests.length,
      pending_swaps: this.data.swap_requests.filter(s => s.status === 'pending').length,
      accepted_swaps: this.data.swap_requests.filter(s => s.status === 'accepted').length,
      pending_reports: this.data.reports.filter(r => r.status === 'pending').length,
      total_blocks: this.data.blocked_users.length,
      total_messages: this.data.messages.length,
      total_notes: this.data.notebooks.length,
      total_sketches: this.data.sketches.length
    };
  }
}

export const db = new DatabaseStore();
