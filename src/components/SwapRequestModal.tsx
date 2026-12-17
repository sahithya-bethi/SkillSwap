import React, { useState } from 'react';
import { X, ArrowLeftRight, Check, AlertCircle } from 'lucide-react';
import { MatchResult, User } from '../types';
import { api } from '../services/api';

interface SwapRequestModalProps {
  isOpen: boolean;
  targetStudent: MatchResult | null;
  currentUser: User | null;
  onClose: () => void;
  onRequestSent: () => void;
}

export const SwapRequestModal: React.FC<SwapRequestModalProps> = ({
  isOpen,
  targetStudent,
  currentUser,
  onClose,
  onRequestSent,
}) => {
  if (!isOpen || !targetStudent || !currentUser) return null;

  const defaultOffer = currentUser.teach_skills[0] || '';
  const defaultRequest = targetStudent.teach_skills[0] || '';

  const [offeredSkill, setOfferedSkill] = useState(defaultOffer);
  const [requestedSkill, setRequestedSkill] = useState(defaultRequest);
  const [customOffered, setCustomOffered] = useState('');
  const [customRequested, setCustomRequested] = useState('');
  const [message, setMessage] = useState(
    `Hi ${targetStudent.name}, I'd love to exchange skills with you! I can teach you ${defaultOffer || 'my skills'} and learn ${defaultRequest || 'from you'}.`
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const finalOffered = offeredSkill === '__custom__' ? customOffered.trim() : offeredSkill;
  const finalRequested = requestedSkill === '__custom__' ? customRequested.trim() : requestedSkill;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalOffered || !finalRequested) {
      setError('Please specify both the skill you are offering and the skill you want to learn.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await api.createSwapRequest({
        receiver_id: targetStudent.id,
        offered_skill: finalOffered,
        requested_skill: finalRequested,
        message: message.trim(),
      });
      onRequestSent();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to send swap request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 pb-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Send Skill Swap Request</h3>
              <p className="text-xs text-slate-500">Propose an exchange with {targetStudent.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* Target Student info card */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            <p className="font-semibold text-slate-800">{targetStudent.name} • {targetStudent.course}</p>
            <p className="text-slate-500 mt-0.5">Teaches: {targetStudent.teach_skills.join(', ') || 'No skills listed'}</p>
            <p className="text-slate-500">Wants to learn: {targetStudent.learn_skills.join(', ') || 'No skills listed'}</p>
          </div>

          {/* Offered Skill */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skill You Offer to Teach:
            </label>
            <select
              value={offeredSkill}
              onChange={(e) => setOfferedSkill(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-indigo-500"
            >
              {currentUser.teach_skills.map((s) => (
                <option key={s} value={s}>{s} (From your Teach Skills)</option>
              ))}
              <option value="__custom__">+ Other / Custom Skill...</option>
            </select>
            {offeredSkill === '__custom__' && (
              <input
                type="text"
                required
                placeholder="Enter skill name you will teach"
                value={customOffered}
                onChange={(e) => setCustomOffered(e.target.value)}
                className="w-full mt-2 px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            )}
          </div>

          {/* Requested Skill */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skill You Want to Learn from {targetStudent.name}:
            </label>
            <select
              value={requestedSkill}
              onChange={(e) => setRequestedSkill(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-indigo-500"
            >
              {targetStudent.teach_skills.map((s) => (
                <option key={s} value={s}>{s} (Offered by {targetStudent.name})</option>
              ))}
              <option value="__custom__">+ Other / Custom Skill...</option>
            </select>
            {requestedSkill === '__custom__' && (
              <input
                type="text"
                required
                placeholder="Enter skill name you want to learn"
                value={customRequested}
                onChange={(e) => setCustomRequested(e.target.value)}
                className="w-full mt-2 px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            )}
          </div>

          {/* Message */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Introductory Message (Optional):
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
              placeholder="Tell them about your experience and how you can help each other..."
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-200 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
