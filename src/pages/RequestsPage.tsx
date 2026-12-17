import React, { useState } from 'react';
import { SwapRequest, User } from '../types';
import { api } from '../services/api';
import { 
  ArrowLeftRight, 
  Check, 
  X, 
  Clock, 
  BookOpen, 
  MessageSquare, 
  CheckCircle2, 
  XCircle,
  Inbox,
  Send
} from 'lucide-react';

interface RequestsPageProps {
  currentUser: User;
  requests: SwapRequest[];
  onRefreshRequests: () => void;
  onOpenLearningSpace: (partnerId: number) => void;
}

export const RequestsPage: React.FC<RequestsPageProps> = ({
  currentUser,
  requests,
  onRefreshRequests,
  onOpenLearningSpace,
}) => {
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const receivedRequests = requests.filter(r => r.receiver_id === currentUser.id);
  const sentRequests = requests.filter(r => r.sender_id === currentUser.id);

  const currentList = tab === 'received' ? receivedRequests : sentRequests;

  const handleRespond = async (id: number, action: 'accept' | 'reject') => {
    setActionLoadingId(id);
    try {
      await api.respondSwapRequest(id, action);
      onRefreshRequests();
    } catch (err: any) {
      console.error('Failed to respond to swap request:', err);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <ArrowLeftRight className="w-6 h-6 text-indigo-600" />
          Skill Swap Requests
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review exchange proposals. When you accept a request, the Safe Communication Space unlocks.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setTab('received')}
          className={`flex items-center gap-2 py-3 px-5 text-sm font-bold border-b-2 transition-all ${
            tab === 'received'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>Received ({receivedRequests.length})</span>
          {receivedRequests.filter(r => r.status === 'pending').length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 font-extrabold">
              {receivedRequests.filter(r => r.status === 'pending').length} pending
            </span>
          )}
        </button>

        <button
          onClick={() => setTab('sent')}
          className={`flex items-center gap-2 py-3 px-5 text-sm font-bold border-b-2 transition-all ${
            tab === 'sent'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Sent by You ({sentRequests.length})</span>
        </button>
      </div>

      {/* Requests List */}
      {currentList.length === 0 ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {tab === 'received' ? 'No swap requests received yet.' : 'You have not sent any swap requests yet.'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Browse AI Matches or Search to propose a skill exchange with fellow students.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {currentList.map(req => {
            const isReceived = tab === 'received';
            const partnerId = isReceived ? req.sender_id : req.receiver_id;
            const partnerName = isReceived ? req.sender_name : req.receiver_name;
            const partnerCourse = isReceived ? req.sender_course : req.receiver_course;
            const partnerYear = isReceived ? req.sender_year : req.receiver_year;
            const isActing = actionLoadingId === req.id;

            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-indigo-200 transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  {/* Left: Details */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm">
                        {partnerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{partnerName}</h3>
                          <span className="text-xs text-slate-400">•</span>
                          <span className="text-xs text-slate-500">{partnerCourse} ({partnerYear})</span>
                        </div>
                        <span className="text-[11px] text-slate-400 block">
                          {new Date(req.created_at).toLocaleDateString()} at {new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    {/* Skill Trade Banner */}
                    <div className="flex flex-wrap items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                      <span className="text-slate-500 font-medium">Offered:</span>
                      <span className="px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-800 font-bold">
                        {req.offered_skill}
                      </span>
                      <span className="text-slate-400 font-bold">⇄</span>
                      <span className="text-slate-500 font-medium">Requested:</span>
                      <span className="px-2.5 py-1 rounded-md bg-violet-100 text-violet-800 font-bold">
                        {req.requested_skill}
                      </span>
                    </div>

                    {req.message && (
                      <p className="text-xs text-slate-600 italic bg-white p-2.5 rounded-lg border border-slate-100">
                        "{req.message}"
                      </p>
                    )}
                  </div>

                  {/* Right: Actions & Status */}
                  <div className="shrink-0 flex flex-col sm:flex-row items-end sm:items-center gap-3 self-end md:self-center">
                    {req.status === 'accepted' ? (
                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Accepted
                        </span>
                        <button
                          onClick={() => onOpenLearningSpace(partnerId)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
                        >
                          <BookOpen className="w-4 h-4" />
                          Enter Learning Space
                        </button>
                      </div>
                    ) : req.status === 'rejected' ? (
                      <span className="px-3 py-1.5 rounded-full bg-rose-100 text-rose-800 font-bold text-xs flex items-center gap-1.5">
                        <XCircle className="w-4 h-4 text-rose-600" />
                        Declined
                      </span>
                    ) : isReceived ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleRespond(req.id, 'reject')}
                          disabled={isActing}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors disabled:opacity-50"
                        >
                          Decline
                        </button>
                        <button
                          onClick={() => handleRespond(req.id, 'accept')}
                          disabled={isActing}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-200 transition-all flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          {isActing ? 'Updating...' : 'Accept Swap'}
                        </button>
                      </div>
                    ) : (
                      <span className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 font-bold text-xs flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-600" />
                        Awaiting Peer Response
                      </span>
                    )}
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
