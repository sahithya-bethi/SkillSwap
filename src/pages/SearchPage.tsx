import React, { useState, useEffect } from 'react';
import { MatchResult, User } from '../types';
import { api } from '../services/api';
import { 
  Search, 
  Sparkles, 
  ArrowLeftRight, 
  BookOpen, 
  Clock, 
  GraduationCap, 
  X,
  SlidersHorizontal
} from 'lucide-react';

interface SearchPageProps {
  currentUser: User;
  onOpenSwapModal: (student: MatchResult) => void;
  onOpenLearningSpace: (partnerId: number) => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  currentUser,
  onOpenSwapModal,
  onOpenLearningSpace,
}) => {
  const [query, setQuery] = useState('');
  const [students, setStudents] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'teach' | 'learn'>('all');

  useEffect(() => {
    const fetchStudents = async () => {
      setLoading(true);
      try {
        const res = await api.searchStudents(query);
        setStudents(res.students);
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(fetchStudents, 250);
    return () => clearTimeout(debounce);
  }, [query]);

  const filtered = students.filter(s => {
    if (filterType === 'teach') {
      return s.teach_skills.some(sk => sk.toLowerCase().includes(query.toLowerCase()));
    }
    if (filterType === 'learn') {
      return s.learn_skills.some(sk => sk.toLowerCase().includes(query.toLowerCase()));
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Search className="w-6 h-6 text-indigo-600" />
          Search Students & Skills
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Search by student name, academic course, skills offered, or subjects requested.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            placeholder="Search by skill (e.g. Java, React, SQL) or student name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-11 pr-10 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Filter Tags */}
        <div className="flex items-center gap-2 pt-1 flex-wrap text-xs">
          <span className="text-slate-500 font-semibold flex items-center gap-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Scope:
          </span>
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1 rounded-lg font-medium transition-colors ${
              filterType === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Fields
          </button>
          <button
            onClick={() => setFilterType('teach')}
            className={`px-3 py-1 rounded-lg font-medium transition-colors ${
              filterType === 'teach' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Skills They Teach
          </button>
          <button
            onClick={() => setFilterType('learn')}
            className={`px-3 py-1 rounded-lg font-medium transition-colors ${
              filterType === 'learn' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Skills They Want to Learn
          </button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="py-16 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          Searching database records...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
          <p className="text-sm font-semibold text-slate-700">No students matched your search</p>
          <p className="text-xs text-slate-500 mt-1">
            Try checking spelling or search for general keywords like "Python", "Web", or "Engineering".
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(student => (
            <div
              key={student.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0">
                    {student.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{student.name}</h3>
                    <p className="text-xs text-slate-500">{student.course} • {student.academic_year}</p>
                    {student.college && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{student.college}</p>
                    )}
                  </div>
                </div>

                {student.bio && (
                  <p className="text-xs text-slate-600 mt-3 p-2 bg-slate-50 rounded-lg line-clamp-2">
                    {student.bio}
                  </p>
                )}

                <div className="mt-4 space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-600 block mb-1">Teaches:</span>
                    <div className="flex flex-wrap gap-1">
                      {student.teach_skills.length === 0 ? (
                        <span className="text-slate-400 italic">None listed</span>
                      ) : (
                        student.teach_skills.map(sk => (
                          <span key={sk} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium">
                            {sk}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-600 block mb-1">Wants to learn:</span>
                    <div className="flex flex-wrap gap-1">
                      {student.learn_skills.length === 0 ? (
                        <span className="text-slate-400 italic">None listed</span>
                      ) : (
                        student.learn_skills.map(sk => (
                          <span key={sk} className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 font-medium">
                            {sk}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">Verified student</span>

                {student.swap_status === 'accepted' ? (
                  <button
                    onClick={() => onOpenLearningSpace(student.id)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1 shadow-2xs"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Open Space
                  </button>
                ) : student.swap_status === 'pending' ? (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Pending
                  </span>
                ) : (
                  <button
                    onClick={() => onOpenSwapModal(student)}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" /> Request Swap
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
