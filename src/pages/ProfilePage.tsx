import React, { useState } from 'react';
import { User } from '../types';
import { api } from '../services/api';
import { 
  User as UserIcon, 
  GraduationCap, 
  Calendar, 
  Building, 
  FileText, 
  Plus, 
  X, 
  Check, 
  Sparkles,
  AlertCircle,
  Save,
  BookOpen
} from 'lucide-react';

interface ProfilePageProps {
  currentUser: User;
  onProfileUpdated: (updatedUser: User) => void;
}

const POPULAR_SUGGESTIONS = [
  'Java', 'Python', 'React', 'HTML', 'CSS', 'JavaScript', 'TypeScript',
  'SQL', 'MySQL', 'MongoDB', 'Machine Learning', 'Data Structures',
  'Algorithms', 'Git & GitHub', 'Docker', 'Salesforce', 'C++', 'Flutter',
  'Node.js', 'Tailwind CSS', 'Android Studio'
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  currentUser,
  onProfileUpdated,
}) => {
  // Profile fields
  const [name, setName] = useState(currentUser.name);
  const [course, setCourse] = useState(currentUser.course);
  const [academicYear, setAcademicYear] = useState(currentUser.academic_year);
  const [college, setCollege] = useState(currentUser.college || '');
  const [bio, setBio] = useState(currentUser.bio || '');

  // Skills state
  const [teachSkills, setTeachSkills] = useState<string[]>(currentUser.teach_skills || []);
  const [learnSkills, setLearnSkills] = useState<string[]>(currentUser.learn_skills || []);

  // New skill inputs
  const [newTeachSkill, setNewTeachSkill] = useState('');
  const [teachProficiency, setTeachProficiency] = useState('Intermediate');

  const [newLearnSkill, setNewLearnSkill] = useState('');
  const [learnPriority, setLearnPriority] = useState('High');

  // Status
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState(false);
  const [error, setError] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setProfileSavedMsg(false);

    try {
      const res = await api.updateProfile({
        name: name.trim(),
        course: course.trim(),
        academic_year: academicYear,
        college: college.trim(),
        bio: bio.trim(),
      });
      onProfileUpdated(res.user);
      setProfileSavedMsg(true);
      setTimeout(() => setProfileSavedMsg(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddTeachSkill = async (skillToAdd?: string) => {
    const skillName = (skillToAdd || newTeachSkill).trim();
    if (!skillName) return;

    if (teachSkills.map(s => s.toLowerCase()).includes(skillName.toLowerCase())) {
      setError(`"${skillName}" is already in your teach skills.`);
      return;
    }

    try {
      await api.addTeachSkill(skillName, teachProficiency);
      const updated = [...teachSkills, skillName];
      setTeachSkills(updated);
      setNewTeachSkill('');
      onProfileUpdated({ ...currentUser, teach_skills: updated });
    } catch (err: any) {
      setError(err.message || 'Failed to add teach skill.');
    }
  };

  const handleRemoveTeachSkill = async (skillName: string) => {
    try {
      await api.removeTeachSkill(skillName);
      const updated = teachSkills.filter(s => s !== skillName);
      setTeachSkills(updated);
      onProfileUpdated({ ...currentUser, teach_skills: updated });
    } catch (err: any) {
      setError(err.message || 'Failed to remove teach skill.');
    }
  };

  const handleAddLearnSkill = async (skillToAdd?: string) => {
    const skillName = (skillToAdd || newLearnSkill).trim();
    if (!skillName) return;

    if (learnSkills.map(s => s.toLowerCase()).includes(skillName.toLowerCase())) {
      setError(`"${skillName}" is already in your learn skills.`);
      return;
    }

    try {
      await api.addLearnSkill(skillName, learnPriority);
      const updated = [...learnSkills, skillName];
      setLearnSkills(updated);
      setNewLearnSkill('');
      onProfileUpdated({ ...currentUser, learn_skills: updated });
    } catch (err: any) {
      setError(err.message || 'Failed to add learn skill.');
    }
  };

  const handleRemoveLearnSkill = async (skillName: string) => {
    try {
      await api.removeLearnSkill(skillName);
      const updated = learnSkills.filter(s => s !== skillName);
      setLearnSkills(updated);
      onProfileUpdated({ ...currentUser, learn_skills: updated });
    } catch (err: any) {
      setError(err.message || 'Failed to remove learn skill.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Student Profile & Skills</h1>
        <p className="text-xs text-slate-500 mt-1">
          Your profile and skills persist permanently in the database. When you log out and return, all information is automatically preserved.
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {profileSavedMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs font-semibold animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>Profile changes permanently saved to database!</span>
        </div>
      )}

      {/* Profile Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <UserIcon className="w-5 h-5 text-indigo-600" />
          Personal & Academic Information
        </h2>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Email (Permanent ID)</label>
              <input
                type="email"
                disabled
                value={currentUser.email}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-xs cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course / Major</label>
              <input
                type="text"
                required
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Year</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Graduate">Graduate / Masters</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">College / University</label>
              <input
                type="text"
                placeholder="e.g. National Institute of Technology"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bio / Learning Goals</label>
              <textarea
                rows={3}
                placeholder="Briefly describe what you are passionate about, current coursework, or what you enjoy teaching..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>

          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-200 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Skills Management (Teach & Learn) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Section 1: Teach Skills */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                Skills You Can Teach
              </h2>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                {teachSkills.length} Added
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Add skills, tools, or subjects you feel confident teaching other students.
            </p>

            {/* Current Teach Skills Badges */}
            <div className="flex flex-wrap gap-2 min-h-[50px] p-3 bg-slate-50 rounded-xl border border-slate-200 mb-4">
              {teachSkills.length === 0 ? (
                <span className="text-xs text-slate-400 italic">No teach skills added yet</span>
              ) : (
                teachSkills.map(skill => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold shadow-2xs"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveTeachSkill(skill)}
                      className="hover:bg-indigo-700 p-0.5 rounded transition-colors"
                      title="Remove skill"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>

            {/* Add Teach Skill Input */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Add a New Teach Skill:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Java, Python, SQL..."
                  value={newTeachSkill}
                  onChange={(e) => setNewTeachSkill(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTeachSkill(); }}}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => handleAddTeachSkill()}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shrink-0 flex items-center gap-1 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Suggestions */}
            <div className="mt-4">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Popular Academic & Tech Skills:
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {POPULAR_SUGGESTIONS.filter(s => !teachSkills.includes(s)).slice(0, 10).map(suggestion => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => handleAddTeachSkill(suggestion)}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-100 hover:text-indigo-800 text-[11px] font-medium text-slate-700 transition-colors"
                  >
                    + {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Learn Skills */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-600" />
                Skills You Want to Learn
              </h2>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800">
                {learnSkills.length} Added
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Specify the topics or technologies you want to master from peers.
            </p>

            {/* Current Learn Skills Badges */}
            <div className="flex flex-wrap gap-2 min-h-[50px] p-3 bg-slate-50 rounded-xl border border-slate-200 mb-4">
              {learnSkills.length === 0 ? (
                <span className="text-xs text-slate-400 italic">No learn skills added yet</span>
              ) : (
                learnSkills.map(skill => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-violet-600 text-white text-xs font-semibold shadow-2xs"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveLearnSkill(skill)}
                      className="hover:bg-violet-700 p-0.5 rounded transition-colors"
                      title="Remove skill"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>

            {/* Add Learn Skill Input */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Add a New Learn Skill:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. React, Machine Learning, Salesforce..."
                  value={newLearnSkill}
                  onChange={(e) => setNewLearnSkill(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddLearnSkill(); }}}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-violet-500"
                />
                <button
                  type="button"
                  onClick={() => handleAddLearnSkill()}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs shrink-0 flex items-center gap-1 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Suggestions */}
            <div className="mt-4">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Suggested Topics to Learn:
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {POPULAR_SUGGESTIONS.filter(s => !learnSkills.includes(s)).slice(0, 10).map(suggestion => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => handleAddLearnSkill(suggestion)}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-violet-100 hover:text-violet-800 text-[11px] font-medium text-slate-700 transition-colors"
                  >
                    + {suggestion}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
