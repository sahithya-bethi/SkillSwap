import React from 'react';
import { 
  User, 
  MatchResult, 
  SwapRequest 
} from '../types';
import { 
  Sparkles, 
  ArrowLeftRight, 
  BookOpen, 
  ShieldCheck, 
  PlusCircle, 
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  GraduationCap
} from 'lucide-react';

interface DashboardPageProps {
  currentUser: User;
  matches: MatchResult[];
  requests: SwapRequest[];
  onNavigate: (tab: string) => void;
  onOpenSwapModal: (student: MatchResult) => void;
  onOpenLearningSpace: (partnerId: number) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  currentUser,
  matches,
  requests,
  onNavigate,
  onOpenSwapModal,
  onOpenLearningSpace,
}) => {
  const pendingReceived = requests.filter(r => r.receiver_id === currentUser.id && r.status === 'pending');
  const acceptedSwaps = requests.filter(r => r.status === 'accepted');
  const topMatches = matches.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-800 to-violet-800 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-indigo-100 text-xs font-semibold mb-3 backdrop-blur-xs border border-white/20">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>{currentUser.course} • {currentUser.academic_year}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {currentUser.name}! 👋
          </h1>
          
          <p className="mt-2 text-indigo-100 text-sm leading-relaxed">
            You are teaching <span className="font-semibold text-white">{currentUser.teach_skills.length} skills</span> and looking to learn <span className="font-semibold text-white">{currentUser.learn_skills.length} skills</span>. 
            Check out your AI matches below to start exchanging knowledge.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('matches')}
              className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-bold text-xs hover:bg-indigo-50 shadow-sm transition-all flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-violet-600" />
              View AI Matches ({matches.length})
            </button>
            <button
              onClick={() => onNavigate('profile')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold text-xs border border-indigo-400/30 transition-all flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              Manage Skills
            </button>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-radial from-violet-500/30 to-transparent blur-2xl pointer-events-none" />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        <div 
          onClick={() => onNavigate('requests')}
          className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Swaps</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{acceptedSwaps.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Unlocked Learning Spaces</p>
        </div>

        <div 
          onClick={() => onNavigate('requests')}
          className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Pending Requests</span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{pendingReceived.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Awaiting your response</p>
        </div>

        <div 
          onClick={() => onNavigate('matches')}
          className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">AI Matches</span>
            <div className="w-8 h-8 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{matches.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">TF-IDF scored candidates</p>
        </div>

        <div 
          onClick={() => onNavigate('profile')}
          className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Your Skills</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {currentUser.teach_skills.length + currentUser.learn_skills.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {currentUser.teach_skills.length} teach • {currentUser.learn_skills.length} learn
          </p>
        </div>

      </div>

      {/* Main Grid: AI Recommendations & Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Top AI Matches (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-600" />
                Top AI Skill Recommendations
              </h2>
              <p className="text-xs text-slate-500">Calculated using real scikit-learn TF-IDF & Cosine Similarity</p>
            </div>
            <button
              onClick={() => onNavigate('matches')}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
            >
              See All <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topMatches.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center">
              <p className="text-sm font-semibold text-slate-700">No AI recommendations yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Add skills you can teach and want to learn to let the AI matcher find your ideal peers.
              </p>
              <button
                onClick={() => onNavigate('profile')}
                className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs"
              >
                Set Up Skills
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {topMatches.map(student => (
                <div 
                  key={student.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-200 shadow-xs hover:shadow-sm transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                        {student.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-900">{student.name}</h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-800 border border-violet-200">
                            {student.match_percentage}% AI Match
                          </span>
                          {student.is_reciprocal && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Mutual Exchange
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {student.course} • {student.academic_year}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                          {student.complementary_teach.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-400 font-medium">Teaches what you need:</span>
                              {student.complementary_teach.map(s => (
                                <span key={s} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200">
                                  {s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                      {student.swap_status === 'accepted' ? (
                        <button
                          onClick={() => onOpenLearningSpace(student.id)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Open Space
                        </button>
                      ) : student.swap_status === 'pending' ? (
                        <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-xs flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {student.is_sender ? 'Request Sent' : 'Request Pending'}
                        </span>
                      ) : (
                        <button
                          onClick={() => onOpenSwapModal(student)}
                          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          Request Swap
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar: Active Learning Spaces & Quick Rules */}
        <div className="space-y-6">
          
          {/* Active Learning Spaces */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                Active Learning Spaces
              </h3>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {acceptedSwaps.length} Active
              </span>
            </div>

            {acceptedSwaps.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No active learning spaces yet. Send or accept a swap request to unlock safe chat, audio, notebooks, and sketch pad!
              </div>
            ) : (
              <div className="space-y-2.5">
                {acceptedSwaps.map(req => {
                  const partnerId = req.sender_id === currentUser.id ? req.receiver_id : req.sender_id;
                  const partnerName = req.sender_id === currentUser.id ? req.receiver_name : req.sender_name;
                  return (
                    <button
                      key={req.id}
                      onClick={() => onOpenLearningSpace(partnerId)}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{partnerName}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {req.offered_skill} ⇄ {req.requested_skill}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Safe Communication Reminder */}
          <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 mb-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Safety Center Notice
            </div>
            <p className="text-xs text-indigo-800/80 leading-relaxed">
              Always adhere to community academic standards. Do not share personal passwords, financial info, or engage in academic dishonesty.
            </p>
            <button
              onClick={() => onNavigate('safety')}
              className="mt-3 text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline block"
            >
              Read Platform Safety Guidelines →
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
