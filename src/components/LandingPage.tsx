import React from 'react';
import { 
  ArrowLeftRight, 
  Sparkles, 
  ShieldCheck, 
  MessageSquare, 
  Mic, 
  BookOpen, 
  Palette, 
  Users, 
  CheckCircle2, 
  ChevronRight,
  GraduationCap,
  Award,
  Lock
} from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
  onQuickLogin: (email: string, pass: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onQuickLogin }) => {
  return (
    <div className="bg-gradient-to-b from-indigo-50/60 via-white to-slate-50 min-h-screen">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 border border-indigo-200 text-indigo-800 text-xs font-semibold mb-6 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-spin" style={{ animationDuration: '3s' }} />
            <span>AI-Powered TF-IDF Skill Matching & Verified Peer Learning</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight max-w-4xl mx-auto">
            Trade What You Know.{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 bg-clip-text text-transparent">
              Learn What You Need.
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
            Skills Swap is the safe student-to-student exchange platform. Teach what you excel in, 
            learn complementary skills from verified peers, and collaborate in protected spaces.
          </p>

          {/* CTAs */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => onOpenAuth('register')}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-lg shadow-indigo-200 transition-all hover:-translate-y-0.5"
            >
              Get Started for Free
            </button>
            <button
              onClick={() => onOpenAuth('login')}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-base border border-slate-300 shadow-xs transition-all"
            >
              Sign In to Account
            </button>
          </div>

          {/* Quick Demo Student Switcher */}
          <div className="mt-8 p-4 bg-white/80 backdrop-blur-xs rounded-2xl border border-indigo-100 shadow-sm max-w-xl mx-auto">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Quick Test Demo Accounts (One-Click Sign In):
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                onClick={() => onQuickLogin('rahul@student.edu', 'Rahul@123')}
                className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-indigo-50/80 hover:bg-indigo-100/90 text-left border border-indigo-200 text-indigo-950 transition-colors"
              >
                <div>
                  <p className="text-xs font-bold">Rahul Sharma</p>
                  <p className="text-[11px] text-indigo-700">Teaches Java, Python • Learns React</p>
                </div>
                <ChevronRight className="w-4 h-4 text-indigo-500 ml-2" />
              </button>

              <button
                onClick={() => onQuickLogin('priya@student.edu', 'Priya@123')}
                className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-violet-50/80 hover:bg-violet-100/90 text-left border border-violet-200 text-violet-950 transition-colors"
              >
                <div>
                  <p className="text-xs font-bold">Priya Patel</p>
                  <p className="text-[11px] text-violet-700">Teaches React, HTML • Learns Java</p>
                </div>
                <ChevronRight className="w-4 h-4 text-violet-500 ml-2" />
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* Safety Guarantee Callout */}
      <section className="py-8 bg-indigo-900 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-800/90 flex items-center justify-center text-emerald-400 shrink-0 border border-indigo-700">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  Strict Safe Communication Rule Enforced
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Active Protection
                  </span>
                </h2>
                <p className="text-sm text-indigo-200 mt-0.5">
                  No unsolicited messages. Chat, audio, notebook, and sketch tools unlock ONLY when both students agree to a swap request.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-indigo-200 bg-indigo-950/60 px-4 py-2 rounded-xl border border-indigo-800">
              <Lock className="w-4 h-4 text-indigo-400" />
              Backend-authorized privacy
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Features */}
      <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">Designed For Serious Students</h2>
          <h3 className="text-3xl font-extrabold text-slate-900">Everything You Need for Productive Skill Swapping</h3>
          <p className="text-slate-600 text-sm mt-3">From real algorithmic AI matchmaking to collaborative study pads.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Real AI Matching</h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              scikit-learn TF-IDF vectorizer and cosine similarity evaluate mutual skill compatibility, prioritizing reciprocal trades.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4">
              <Mic className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Audio Learning</h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Record voice notes and explanations directly in your browser. Explain tricky code or academic concepts effortlessly.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <BookOpen className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Digital Notebook</h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Co-author study notes, cheat sheets, and coding references with your accepted partner in a clean shared notebook.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
              <Palette className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Canvas Sketch Pad</h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Interactive HTML5 canvas to sketch system architectures, flowcharts, data structures, and mathematical formulas.
            </p>
          </div>

        </div>
      </section>

      {/* How it works */}
      <section className="py-16 bg-slate-100/70 border-t border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h3 className="text-2xl font-extrabold text-slate-900">How Skills Swap Works in 4 Steps</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center mb-3">1</div>
              <h5 className="font-bold text-sm text-slate-900">Create Profile</h5>
              <p className="text-xs text-slate-600 mt-1.5">Specify your college, course, academic year, and the skills you can teach and want to learn.</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center mb-3">2</div>
              <h5 className="font-bold text-sm text-slate-900">Discover AI Matches</h5>
              <p className="text-xs text-slate-600 mt-1.5">Our TF-IDF model calculates exact compatibility percentages and highlights mutual exchange opportunities.</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center mb-3">3</div>
              <h5 className="font-bold text-sm text-slate-900">Send Swap Request</h5>
              <p className="text-xs text-slate-600 mt-1.5">Offer one of your skills in exchange for theirs. The recipient can review and accept or decline.</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center mb-3">4</div>
              <h5 className="font-bold text-sm text-slate-900">Collaborate Safely</h5>
              <p className="text-xs text-slate-600 mt-1.5">Unlock the shared learning space: text chat, voice notes, digital notebook, and diagram sketch pad.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-white border-t border-slate-200 text-center text-xs text-slate-500">
        <p>© 2026 Skills Swap. Safe, verified, student-to-student academic exchange platform.</p>
      </footer>

    </div>
  );
};
