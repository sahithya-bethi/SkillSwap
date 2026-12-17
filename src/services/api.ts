import { User, MatchResult, SwapRequest, ChatMessage, AudioMessage, Notebook, Sketch, NotificationItem, ReportItem, BlockedUserItem, AdminUser, AdminStats } from '../types';

const TOKEN_KEY = 'skills_swap_token';
const ADMIN_TOKEN_KEY = 'skills_swap_admin_token';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  removeToken: () => localStorage.removeItem(TOKEN_KEY),
  
  getAdminToken: () => localStorage.getItem(ADMIN_TOKEN_KEY),
  setAdminToken: (token: string) => localStorage.setItem(ADMIN_TOKEN_KEY, token),
  removeAdminToken: () => localStorage.removeItem(ADMIN_TOKEN_KEY),
};

async function request<T>(endpoint: string, options: RequestInit = {}, isAdmin: boolean = false): Promise<T> {
  const token = isAdmin ? authStorage.getAdminToken() : authStorage.getToken();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.error || `HTTP error ${response.status}`;
    const error = new Error(errorMsg) as Error & { status?: number; data?: any };
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

export const api = {
  // Auth
  register: (payload: { name: string; email: string; password: string; course: string; academic_year: string }) =>
    request<{ message: string; token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ message: string; token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<{ user: User }>('/api/auth/me'),

  // Profile & Skills
  updateProfile: (payload: Partial<Pick<User, 'name' | 'course' | 'academic_year' | 'bio' | 'college'>>) =>
    request<{ message: string; user: User }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getSkillsCatalog: () => request<{ skills: { id: number; name: string; category: string }[] }>('/api/skills/catalog'),

  getTeachSkills: () => request<{ skills: { id: number; skillId: number; name: string; proficiency_level: string }[] }>('/api/skills/teach'),

  addTeachSkill: (skill: string, proficiency: string = 'Intermediate') =>
    request<{ message: string; skill: string }>('/api/skills/teach', {
      method: 'POST',
      body: JSON.stringify({ skill, proficiency }),
    }),

  removeTeachSkill: (skill: string) =>
    request<{ message: string }>(`/api/skills/teach/${encodeURIComponent(skill)}`, {
      method: 'DELETE',
    }),

  getLearnSkills: () => request<{ skills: { id: number; skillId: number; name: string; priority_level: string }[] }>('/api/skills/learn'),

  addLearnSkill: (skill: string, priority: string = 'Normal') =>
    request<{ message: string; skill: string }>('/api/skills/learn', {
      method: 'POST',
      body: JSON.stringify({ skill, priority }),
    }),

  removeLearnSkill: (skill: string) =>
    request<{ message: string }>(`/api/skills/learn/${encodeURIComponent(skill)}`, {
      method: 'DELETE',
    }),

  // AI Matching & Search
  getAiMatches: () => request<{ matches: MatchResult[] }>('/api/matches'),

  searchStudents: (query: string = '') =>
    request<{ students: MatchResult[] }>(`/api/search?q=${encodeURIComponent(query)}`),

  // Swap Requests
  getSwapRequests: () => request<{ requests: SwapRequest[] }>('/api/swap-requests'),

  createSwapRequest: (payload: { receiver_id: number; offered_skill: string; requested_skill: string; message?: string }) =>
    request<{ message: string; request: SwapRequest }>('/api/swap-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  respondSwapRequest: (id: number, action: 'accept' | 'reject') =>
    request<{ message: string; request: SwapRequest }>(`/api/swap-requests/${id}/respond`, {
      method: 'PUT',
      body: JSON.stringify({ action }),
    }),

  // Safe Communication Space (Protected)
  getChatMessages: (partnerId: number) =>
    request<{ messages: ChatMessage[]; swap_request_id: number }>(`/api/chat/${partnerId}`),

  sendChatMessage: (partnerId: number, content: string) =>
    request<{ message: string; data: ChatMessage }>(`/api/chat/${partnerId}`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  getAudioMessages: (partnerId: number) =>
    request<{ audio_messages: AudioMessage[] }>(`/api/audio/${partnerId}`),

  sendAudioMessage: (partnerId: number, audioData: string, durationSeconds: number, mimeType?: string) =>
    request<{ message: string; data: AudioMessage }>(`/api/audio/${partnerId}`, {
      method: 'POST',
      body: JSON.stringify({ audio_data: audioData, duration_seconds: durationSeconds, mime_type: mimeType }),
    }),

  getNotebooks: (partnerId: number) =>
    request<{ notebooks: Notebook[] }>(`/api/notebooks/${partnerId}`),

  createNotebook: (partnerId: number, title: string, content: string, tags?: string) =>
    request<{ message: string; data: Notebook }>(`/api/notebooks/${partnerId}`, {
      method: 'POST',
      body: JSON.stringify({ title, content, tags }),
    }),

  updateNotebook: (partnerId: number, noteId: number, title?: string, content?: string, tags?: string) =>
    request<{ message: string; data: Notebook }>(`/api/notebooks/${partnerId}/${noteId}`, {
      method: 'PUT',
      body: JSON.stringify({ title, content, tags }),
    }),

  getSketches: (partnerId: number) =>
    request<{ sketches: Sketch[] }>(`/api/sketches/${partnerId}`),

  saveSketch: (partnerId: number, title: string, imageData: string) =>
    request<{ message: string; data: Sketch }>(`/api/sketches/${partnerId}`, {
      method: 'POST',
      body: JSON.stringify({ title, image_data: imageData }),
    }),

  // Reports & Blocks
  createReport: (reportedUserId: number, reason: string, description: string) =>
    request<{ message: string }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify({ reported_user_id: reportedUserId, reason, description }),
    }),

  getBlockedUsers: () => request<{ blocked_users: BlockedUserItem[] }>('/api/blocks'),

  blockUser: (blockedUserId: number, reason?: string) =>
    request<{ message: string }>('/api/blocks', {
      method: 'POST',
      body: JSON.stringify({ blocked_user_id: blockedUserId, reason }),
    }),

  unblockUser: (userId: number) =>
    request<{ message: string }>(`/api/blocks/${userId}`, {
      method: 'DELETE',
    }),

  // Notifications
  getNotifications: () => request<{ notifications: NotificationItem[] }>('/api/notifications'),

  markNotificationRead: (id: number) =>
    request<{ message: string }>(`/api/notifications/${id}/read`, {
      method: 'PUT',
    }),

  markAllNotificationsRead: () =>
    request<{ message: string }>('/api/notifications/read-all', {
      method: 'PUT',
    }),

  // Admin Panel
  adminLogin: (payload: { email: string; password: string }) =>
    request<{ message: string; token: string; admin: AdminUser }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminStats: () => request<{ stats: AdminStats }>('/api/admin/stats', {}, true),

  getAdminStudents: () => request<{ students: User[] }>('/api/admin/students', {}, true),

  updateStudentStatus: (studentId: number, isActive: boolean) =>
    request<{ message: string }>(`/api/admin/students/${studentId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: isActive }),
    }, true),

  getAdminReports: () => request<{ reports: ReportItem[] }>('/api/admin/reports', {}, true),

  updateReportStatus: (reportId: number, status: string, adminNotes?: string) =>
    request<{ message: string }>(`/api/admin/reports/${reportId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, admin_notes: adminNotes }),
    }, true),

  getAdminRequests: () => request<{ requests: any[] }>('/api/admin/requests', {}, true),

  getAdminSkills: () => request<{ skills: { id: number; name: string; category: string }[] }>('/api/admin/skills', {}, true),

  addAdminSkill: (name: string, category: string) =>
    request<{ message: string; skill: any }>('/api/admin/skills', {
      method: 'POST',
      body: JSON.stringify({ name, category }),
    }, true),
};
