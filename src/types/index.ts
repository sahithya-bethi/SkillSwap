export interface User {
  id: number;
  name: string;
  email: string;
  course: string;
  academic_year: string;
  bio?: string;
  college?: string;
  avatar?: string;
  teach_skills: string[];
  learn_skills: string[];
  created_at?: string;
  is_active?: boolean;
}

export interface MatchResult {
  id: number;
  name: string;
  course: string;
  academic_year: string;
  college?: string;
  bio?: string;
  teach_skills: string[];
  learn_skills: string[];
  match_score: number;
  match_percentage: number;
  complementary_teach: string[];
  complementary_learn: string[];
  they_teach_score: number;
  i_teach_score: number;
  is_reciprocal: boolean;
  swap_status?: 'pending' | 'accepted' | 'rejected' | null;
  swap_id?: number | null;
  is_sender?: boolean;
}

export interface SwapRequest {
  id: number;
  sender_id: number;
  receiver_id: number;
  sender_name: string;
  sender_course: string;
  sender_year: string;
  receiver_name: string;
  receiver_course: string;
  receiver_year: string;
  offered_skill: string;
  requested_skill: string;
  message?: string;
  status: 'pending' | 'accepted' | 'rejected';
  responded_at?: string;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  sender_id: number;
  receiver_id: number;
  swap_request_id: number;
  sender_name: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface AudioMessage {
  id: number;
  sender_id: number;
  receiver_id: number;
  swap_request_id: number;
  sender_name: string;
  audio_data: string;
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
  updated_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface Sketch {
  id: number;
  creator_id: number;
  partner_id: number;
  swap_request_id: number;
  title: string;
  image_data: string;
  creator_name: string;
  created_at: string;
}

export interface NotificationItem {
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

export interface ReportItem {
  id: number;
  reporter_id: number;
  reported_user_id: number;
  reporter_name: string;
  reported_name: string;
  reason: string;
  description: string;
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  admin_notes?: string;
  created_at: string;
}

export interface BlockedUserItem {
  id: number;
  blocked_id: number;
  name: string;
  email: string;
  course: string;
  reason?: string;
  created_at: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AdminStats {
  total_students: number;
  total_skills: number;
  total_swaps: number;
  pending_swaps: number;
  accepted_swaps: number;
  pending_reports: number;
  total_blocks: number;
  total_messages: number;
  total_notes: number;
  total_sketches: number;
}
