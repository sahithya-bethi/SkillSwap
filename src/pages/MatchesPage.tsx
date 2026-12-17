import React, { useState } from 'react';
import { MatchResult, User } from '../types';
import { 
  Sparkles, 
  ArrowLeftRight, 
  BookOpen, 
  Clock, 
  GraduationCap, 
  Building, 
  CheckCircle2, 
  Filter, 
  Info,
  ChevronDown,
  UserCheck
} from 'lucide-react';

interface MatchesPageProps {
  currentUser: User;
  matches: MatchResult[];
  onOpenSwapModal: (student: MatchResult) => void;
  onOpenLearningSpace: (partnerId: number) => void;
  onRefreshMatches: () => void;
}

export const MatchesPage: React.FC<MatchesPageProps> = ({
  currentUser,
  matches,
  onOpenSwapModal,
  onOpenLearningSpace,
  onRefreshMatches,
}) => {
  const [filterReciprocal, setFilterReciprocal] = useState(false);
  const [minMatchScore, setMinMatchScore] = useState(0);
  const [expandedDetails, setExpandedDetails] = useState<number | null>(null);

  const filteredMatches = matches.filter(m => {
    if (filterReciprocal && !m.is_reciprocal) return false;
    if (m.match_percentage < minMatchScore) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-violet-600" />
            AI Skill Matching
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Calculated in real-time using scikit-learn TF-IDF Vectorization and Cosine Similarity.
          </p>
        </div>

        <button
          onClick={onRefreshMatches}
          className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors self-start sm:self-auto flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-violet-600" />
          Refresh Recommendations
        </button>
      </div>

      {/* AI Explanation Banner */}
      <div className="p-4 bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-violet-950">How the AI Matching Works</p>
            <p className="text-violet-800/80 mt-0.5">
              We vectorize student skill tokens using TF-IDF across all registered student profiles and compute cosine vector distance. 
              Higher weights and bonuses are given to two-way reciprocal exchanges.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center gap-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <Filter className="w-4 h-4 text-slate-400" /> Filter:
        </span>

        <button
          onClick={() => setFilterReciprocal(!filterReciprocal)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
            filterReciprocal
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          {filterReciprocal ? '✓ Mutual Trades Only' : 'Show Mutual Trades Only'}
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-600 ml-auto">
          <span>Min match score:</span>
          <select
            value={minMatchScore}
            onChange={(e) => setMinMatchScore(parseInt(e.target.value, 10))}
            className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white font-medium"
          >
            <option value={0}>All matches (0%+)</option>
            <option value={40}>Good matches (40%+)</option>
            <option value={60}>High matches (60%+)</option>
            <option value={80}>Top reciprocal (80%+)</option>
          </select>
        </div>
      </div>

      {/* Matches List */}
      {filteredMatches.length === 0 ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No matching candidates found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Try lowering your match score filter or adding more Teach and Learn skills in your profile to expand matching opportunities.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredMatches.map(student => {
            const isExpanded = expandedDetails === student.id;
            return (
              <div
                key={student.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-indigo-300 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top Bar with Avatar & Score */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-black flex items-center justify-center text-base shadow-sm">
                        {student.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900">{student.name}</h2>
                        <p className="text-xs text-slate-500">{student.course} • {student.academic_year}</p>
                        {student.college && (
                          <p className="text-[11px] text-slate-400 mt-0.5">{student.college}</p>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 font-extrabold text-xs border border-violet-200">
                        <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                        <span>{student.match_percentage}% Match</span>
                      </div>
                      {student.is_reciprocal && (
                        <div className="mt-1">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Mutual Match
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {student.bio && (
                    <p className="text-xs text-slate-600 mt-3 p-2.5 bg-slate-50 rounded-xl italic">
                      "{student.bio}"
                    </p>
                  )}

                  {/* Skills Grid */}
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-slate-600 block mb-1">
                        Can Teach You ({student.teach_skills.length}):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {student.teach_skills.map(skill => {
                          const isCompl = student.complementary_teach.includes(skill);
                          return (
                            <span
                              key={skill}
                              className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                isCompl
                                  ? 'bg-indigo-600 text-white shadow-2xs'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {skill} {isCompl && '★'}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-600 block mb-1">
                        Wants to Learn ({student.learn_skills.length}):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {student.learn_skills.map(skill => {
                          const isCompl = student.complementary_learn.includes(skill);
                          return (
                            <span
                              key={skill}
                              className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                isCompl
                                  ? 'bg-violet-600 text-white shadow-2xs'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {skill} {isCompl && '★'}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Algorithmic Details Dropdown */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => setExpandedDetails(isExpanded ? null : student.id)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-indigo-600 flex items-center gap-1"
                    >
                      <Info className="w-3 h-3" />
                      {isExpanded ? 'Hide Algorithm Breakdown' : 'View TF-IDF Calculation Details'}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 p-3 bg-slate-50 rounded-xl text-[11px] text-slate-600 space-y-1 font-mono">
                        <p>Direct Need Cosine Sim: {(student.they_teach_score * 100).toFixed(1)}%</p>
                        <p>Reciprocal Offer Cosine Sim: {(student.i_teach_score * 100).toFixed(1)}%</p>
                        <p>Raw Score: {student.match_score}</p>
                        <p>Two-way Reciprocal Jackpot: {student.is_reciprocal ? 'Yes (+25% boost)' : 'No'}</p>
                      </div>
                    )}
                  </div>

                </div>

                {/* Bottom CTA */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Safe Communication Protected
                  </span>

                  {student.swap_status === 'accepted' ? (
                    <button
                      onClick={() => onOpenLearningSpace(student.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                    >
                      <BookOpen className="w-4 h-4" />
                      Open Learning Space
                    </button>
                  ) : student.swap_status === 'pending' ? (
                    <span className="px-3.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-xs flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {student.is_sender ? 'Request Pending' : 'Respond in Requests'}
                    </span>
                  ) : (
                    <button
                      onClick={() => onOpenSwapModal(student)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-200 transition-all flex items-center gap-1.5 hover:-translate-y-0.5"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      Propose Swap
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
