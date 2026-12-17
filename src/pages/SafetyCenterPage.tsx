import React, { useState, useEffect } from 'react';
import { BlockedUserItem, User } from '../types';
import { api } from '../services/api';
import { 
  ShieldCheck, 
  AlertTriangle, 
  UserX, 
  Lock, 
  Flag, 
  CheckCircle2, 
  HelpCircle,
  XCircle,
  FileCheck
} from 'lucide-react';

interface SafetyCenterPageProps {
  currentUser: User;
  onOpenReportModal: () => void;
}

export const SafetyCenterPage: React.FC<SafetyCenterPageProps> = ({
  currentUser,
  onOpenReportModal,
}) => {
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const loadBlockedUsers = async () => {
    setLoading(true);
    try {
      const res = await api.getBlockedUsers();
      setBlockedUsers(res.blocked_users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBlockedUsers();
  }, []);

  const handleUnblock = async (userId: number, name: string) => {
    try {
      await api.unblockUser(userId);
      setMsg(`Unblocked ${name}.`);
      setTimeout(() => setMsg(''), 3000);
      loadBlockedUsers();
    } catch (err: any) {
      alert(err.message || 'Failed to unblock user');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-7 h-7 text-emerald-600" />
          Safety Center & Community Guidelines
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Skills Swap maintains a strictly moderated, verified, safe academic environment for genuine students.
        </p>
      </div>

      {msg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{msg}</span>
        </div>
      )}

      {/* Safety Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-3">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Protected Communication</h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            Students cannot message, audio record, or access collaborative notebooks/sketches until a swap request is mutually accepted.
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
            <FileCheck className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Academic Integrity</h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            All exchanges must focus on learning concepts, tutoring, and programming fundamentals. Never ask for or provide exam answers.
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center mb-3">
            <Flag className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Active Moderation</h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            Students can instantly report inappropriate conduct or block any user. Administrators review and enforce suspensions immediately.
          </p>
        </div>

      </div>

      {/* Blocked Users Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserX className="w-5 h-5 text-rose-600" />
              Blocked Students ({blockedUsers.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Blocked students cannot send you swap requests, search your profile, or communicate in learning spaces.
            </p>
          </div>
        </div>

        {blockedUsers.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-4">You have not blocked any students.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {blockedUsers.map(b => (
              <div key={b.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900">{b.name}</p>
                  <p className="text-[11px] text-slate-500">{b.email} • {b.course}</p>
                  {b.reason && <p className="text-[11px] text-rose-600 mt-0.5">Reason: {b.reason}</p>}
                </div>
                <button
                  onClick={() => handleUnblock(b.blocked_id, b.name)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* File Report CTA */}
      <div className="p-6 bg-slate-900 text-white rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold flex items-center gap-2 text-rose-400">
            <AlertTriangle className="w-4 h-4" /> Need to report an issue or student?
          </h4>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            If a student is behaving inappropriately, harassing peers, or violating academic policies, submit a confidential report to administrators.
          </p>
        </div>
        <button
          onClick={onOpenReportModal}
          className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-900/50 shrink-0 transition-colors"
        >
          File Safety Report
        </button>
      </div>

    </div>
  );
};
