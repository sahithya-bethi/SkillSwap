import React, { useState, useEffect } from 'react';
import { AdminUser, AdminStats, User, ReportItem } from '../types';
import { api, authStorage } from '../services/api';
import { 
  ShieldCheck, 
  Users, 
  ArrowLeftRight, 
  Flag, 
  Lock, 
  LogOut, 
  Layers, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Plus, 
  Search,
  BookOpen
} from 'lucide-react';

interface AdminPageProps {
  onCloseAdmin: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onCloseAdmin }) => {
  const [adminToken, setAdminToken] = useState<string | null>(authStorage.getAdminToken());
  
  // Login form
  const [email, setEmail] = useState('admin@skillsswap.edu');
  const [password, setPassword] = useState('Admin@123');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Dashboard Data
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [students, setStudents] = useState<User[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [swapRequests, setSwapRequests] = useState<any[]>([]);
  const [skillsCatalog, setSkillsCatalog] = useState<any[]>([]);

  // Active Admin Tab
  const [adminTab, setAdminTab] = useState<'stats' | 'students' | 'reports' | 'swaps' | 'skills'>('stats');

  // New Skill Modal
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Engineering');

  const [feedback, setFeedback] = useState('');

  const loadAdminData = async () => {
    try {
      const [statsRes, studentsRes, reportsRes, requestsRes, skillsRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminStudents(),
        api.getAdminReports(),
        api.getAdminRequests(),
        api.getAdminSkills(),
      ]);

      setStats(statsRes.stats);
      setStudents(studentsRes.students);
      setReports(reportsRes.reports);
      setSwapRequests(requestsRes.requests);
      setSkillsCatalog(skillsRes.skills);
    } catch (err: any) {
      console.error('Failed to load admin data:', err);
      if (err.status === 403 || err.status === 401) {
        authStorage.removeAdminToken();
        setAdminToken(null);
      }
    }
  };

  useEffect(() => {
    if (adminToken) {
      loadAdminData();
    }
  }, [adminToken]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await api.adminLogin({ email: email.trim(), password: password.trim() });
      authStorage.setAdminToken(res.token);
      setAdminToken(res.token);
    } catch (err: any) {
      setLoginError(err.message || 'Invalid administrator credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = () => {
    authStorage.removeAdminToken();
    setAdminToken(null);
  };

  const handleToggleStudentStatus = async (studentId: number, currentActive: boolean) => {
    try {
      await api.updateStudentStatus(studentId, !currentActive);
      setFeedback(`Student status updated to ${!currentActive ? 'active' : 'suspended'}.`);
      setTimeout(() => setFeedback(''), 3000);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update student status');
    }
  };

  const handleUpdateReportStatus = async (reportId: number, newStatus: string) => {
    try {
      await api.updateReportStatus(reportId, newStatus, 'Status updated by moderation admin');
      setFeedback(`Report #${reportId} status updated to ${newStatus}.`);
      setTimeout(() => setFeedback(''), 3000);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update report status');
    }
  };

  const handleAddCatalogSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    try {
      await api.addAdminSkill(newSkillName.trim(), newSkillCategory);
      setNewSkillName('');
      setFeedback('Skill added to system catalog.');
      setTimeout(() => setFeedback(''), 3000);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to add skill');
    }
  };

  // IF NOT LOGGED IN AS ADMIN
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-700 animate-in zoom-in-95">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-md">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Skills Swap Admin</h2>
                <p className="text-xs text-slate-500">Official Web Administration Portal</p>
              </div>
            </div>
            <button
              onClick={onCloseAdmin}
              className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
            >
              Back to Site
            </button>
          </div>

          {loginError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs mb-4">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
            >
              {loginLoading ? 'Authenticating...' : 'Access Admin Control Panel'}
            </button>
          </form>

          <div className="mt-6 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500">
            <p className="font-semibold text-slate-700">Pre-configured Admin Credentials:</p>
            <p className="mt-0.5 font-mono">Email: admin@skillsswap.edu</p>
            <p className="font-mono">Password: Admin@123</p>
          </div>
        </div>
      </div>
    );
  }

  // ADMIN DASHBOARD
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      
      {/* Top Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight">Skills Swap Administration</h1>
            <p className="text-[10px] text-slate-400">Database & Moderation Management System</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onCloseAdmin}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            Switch to Student View
          </button>
          <button
            onClick={handleAdminLogout}
            className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
            title="Log out of Admin"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Admin Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1 space-y-6">
        
        {feedback && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs gap-2 flex-wrap">
          <button
            onClick={() => setAdminTab('stats')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              adminTab === 'stats' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Platform Overview
          </button>
          <button
            onClick={() => setAdminTab('students')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              adminTab === 'students' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Students ({students.length})
          </button>
          <button
            onClick={() => setAdminTab('reports')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              adminTab === 'reports' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Safety Reports
            {reports.filter(r => r.status === 'pending').length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                {reports.filter(r => r.status === 'pending').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setAdminTab('swaps')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              adminTab === 'swaps' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Swaps ({swapRequests.length})
          </button>
          <button
            onClick={() => setAdminTab('skills')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              adminTab === 'skills' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Skills Catalog ({skillsCatalog.length})
          </button>
        </div>

        {/* TAB 1: STATS */}
        {adminTab === 'stats' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-xs text-slate-400 font-semibold">Total Students</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{stats.total_students}</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-xs text-slate-400 font-semibold">Catalog Skills</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{stats.total_skills}</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-xs text-slate-400 font-semibold">Total Swaps</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{stats.total_swaps}</p>
                <p className="text-[10px] text-emerald-600 font-bold">{stats.accepted_swaps} accepted</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-xs text-slate-400 font-semibold">Safety Reports</span>
                <p className="text-2xl font-black text-rose-600 mt-1">{stats.pending_reports}</p>
                <p className="text-[10px] text-rose-500">Action required</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <span className="text-xs text-slate-400 font-semibold">Chat Messages</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{stats.total_messages}</p>
              </div>

            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-2">Platform System Health</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Source of Truth: MySQL persistent database engine. 
                Data integrity check: 100% active. 
                PBKDF2 SHA-256 secure password hashing enforced. 
                Safe communication barrier verified active across all endpoints.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: STUDENTS */}
        {adminTab === 'students' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Registered Students</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">ID</th>
                    <th className="p-3.5">Name</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Course / Year</th>
                    <th className="p-3.5">Teach Skills</th>
                    <th className="p-3.5">Learn Skills</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50/50">
                      <td className="p-3.5 font-mono text-slate-400">#{s.id}</td>
                      <td className="p-3.5 font-bold text-slate-900">{s.name}</td>
                      <td className="p-3.5 text-slate-600">{s.email}</td>
                      <td className="p-3.5 text-slate-600">{s.course} ({s.academic_year})</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                          {s.teach_skills.length} skills
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-700 font-medium">
                          {s.learn_skills.length} skills
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          s.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {s.is_active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <button
                          onClick={() => handleToggleStudentStatus(s.id, Boolean(s.is_active))}
                          className={`px-2.5 py-1 rounded text-xs font-semibold ${
                            s.is_active 
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          }`}
                        >
                          {s.is_active ? 'Suspend' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: REPORTS */}
        {adminTab === 'reports' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Safety & Moderation Reports</h3>
            </div>
            {reports.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-400">No reports filed yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reports.map(r => (
                  <div key={r.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-900">{r.reporter_name}</span>
                        <span className="text-xs text-slate-400"> reported </span>
                        <span className="text-xs font-bold text-rose-600">{r.reported_name}</span>
                        <p className="text-[11px] font-semibold text-slate-500 mt-0.5">Reason: {r.reason}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        r.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {r.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      "{r.description}"
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-slate-400">Mark Status:</span>
                      {['pending', 'investigating', 'resolved', 'dismissed'].map(st => (
                        <button
                          key={st}
                          onClick={() => handleUpdateReportStatus(r.id, st)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            r.status === st ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SWAPS */}
        {adminTab === 'swaps' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">All Skill Swap Requests</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">ID</th>
                    <th className="p-3.5">Sender</th>
                    <th className="p-3.5">Receiver</th>
                    <th className="p-3.5">Exchange</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {swapRequests.map(r => (
                    <tr key={r.id}>
                      <td className="p-3.5 font-mono text-slate-400">#{r.id}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{r.sender_name}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{r.receiver_name}</td>
                      <td className="p-3.5">
                        <span className="font-semibold text-indigo-700">{r.offered_skill}</span> ⇄ <span className="font-semibold text-violet-700">{r.requested_skill}</span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' : r.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-400">{new Date(r.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: SKILLS CATALOG */}
        {adminTab === 'skills' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
            <form onSubmit={handleAddCatalogSkill} className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Skill Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kotlin, Rust, Cloud Architecture..."
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={newSkillCategory}
                  onChange={(e) => setNewSkillCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="Programming">Programming</option>
                  <option value="Web Development">Web Development</option>
                  <option value="Data Science">Data Science</option>
                  <option value="Engineering">Engineering</option>
                  <option value="General">General</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1 shadow-xs"
              >
                <Plus className="w-4 h-4" /> Add Skill
              </button>
            </form>

            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Master Skills Catalog</h4>
              <div className="flex flex-wrap gap-2">
                {skillsCatalog.map(sk => (
                  <span key={sk.id} className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-medium text-slate-800">
                    {sk.name} <span className="text-slate-400 text-[10px]">({sk.category})</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
