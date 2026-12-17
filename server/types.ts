export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  course: string;
  academic_year: string;
  bio?: string;
  college?: string;
  avatar?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: number;
  name: string;
  category: string;
  created_at: string;
}

export interface TeachSkill {
  id: number;
  user_id: number;
  skill_id: number;
  proficiency_level: string; // 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'
  created_at: string;
}

export interface LearnSkill {
  id: number;
  user_id: number;
  skill_id: number;
  priority_level: string; // 'High' | 'Normal' | 'Low'
  created_at: string;
}

export interface SwapRequest {
  id: number;
  sender_id: number;
  receiver_id: number;
  offered_skill: string;
  requested_skill: string;
  message?: string;
  status: 'pending' | 'accepted' | 'rejected';
  responded_at?: string;
  created_at: string;
}

export interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  swap_request_id: number;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface AudioMessage {
  id: number;
  sender_id: number;
  receiver_id: number;
  swap_request_id: number;
  audio_data: string; // base64 data url
  duration_seconds: number;
  mime_type: string;
  created_at: string;
}

export interface Notebook {
  id: number;
  creator_id: number;
  partner_id: number;
  swap_request_id: number;
  title: string;
  content: string;
  tags?: string;
  updated_by: number;
  created_at: string;
  updated_at: string;
}

export interface Sketch {
  id: number;
  creator_id: number;
  partner_id: number;
  swap_request_id: number;
  title: string;
  image_data: string; // base64 PNG data url
  created_at: string;
}

export interface Report {
  id: number;
  reporter_id: number;
  reported_user_id: number;
  reason: string;
  description: string;
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  admin_notes?: string;
  created_at: string;
}

export interface BlockedUser {
  id: number;
  blocker_id: number;
  blocked_id: number;
  reason?: string;
  created_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  sender_id?: number;
  type: string;
  title: string;
  message: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface Admin {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  created_at: string;
}

export interface DatabaseSchema {
  users: User[];
  skills: Skill[];
  teach_skills: TeachSkill[];
  learn_skills: LearnSkill[];
  swap_requests: SwapRequest[];
  messages: Message[];
  audio_messages: AudioMessage[];
  notebooks: Notebook[];
  sketches: Sketch[];
  reports: Report[];
  blocked_users: BlockedUser[];
  notifications: Notification[];
  admins: Admin[];
  counters: {
    users: number;
    skills: number;
    teach_skills: number;
    learn_skills: number;
    swap_requests: number;
    messages: number;
    audio_messages: number;
    notebooks: number;
    sketches: number;
    reports: number;
    blocked_users: number;
    notifications: number;
    admins: number;
  };
}
