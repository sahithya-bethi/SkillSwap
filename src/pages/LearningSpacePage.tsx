import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  SwapRequest, 
  ChatMessage, 
  AudioMessage, 
  Notebook, 
  Sketch 
} from '../types';
import { api } from '../services/api';
import { 
  BookOpen, 
  MessageSquare, 
  Mic, 
  Palette, 
  FileText, 
  Send, 
  ShieldCheck, 
  Lock, 
  AlertTriangle, 
  Play, 
  Pause, 
  Square, 
  Plus, 
  Save, 
  Trash2, 
  Eraser, 
  ArrowLeft,
  Clock,
  UserX,
  Flag
} from 'lucide-react';

interface LearningSpacePageProps {
  currentUser: User;
  partnerId: number | null;
  onSelectPartner: (partnerId: number | null) => void;
  requests: SwapRequest[];
  onOpenReportModal: (targetUserId: number, targetName: string) => void;
  onBlockUser: (targetUserId: number) => void;
}

export const LearningSpacePage: React.FC<LearningSpacePageProps> = ({
  currentUser,
  partnerId,
  onSelectPartner,
  requests,
  onOpenReportModal,
  onBlockUser,
}) => {
  const acceptedSwaps = requests.filter(r => r.status === 'accepted');

  // If no partner selected, auto-select first accepted swap if available
  useEffect(() => {
    if (!partnerId && acceptedSwaps.length > 0) {
      const first = acceptedSwaps[0];
      const pId = first.sender_id === currentUser.id ? first.receiver_id : first.sender_id;
      onSelectPartner(pId);
    }
  }, [partnerId, acceptedSwaps, currentUser.id, onSelectPartner]);

  // Active swap details
  const activeSwap = partnerId 
    ? acceptedSwaps.find(r => (r.sender_id === partnerId && r.receiver_id === currentUser.id) || (r.receiver_id === partnerId && r.sender_id === currentUser.id))
    : null;

  const partnerName = activeSwap 
    ? (activeSwap.sender_id === currentUser.id ? activeSwap.receiver_name : activeSwap.sender_name)
    : 'Learning Partner';

  const [activeSubTab, setActiveSubTab] = useState<'chat' | 'audio' | 'notebook' | 'sketch'>('chat');
  
  // Data states
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [audioMessages, setAudioMessages] = useState<AudioMessage[]>([]);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [sketches, setSketches] = useState<Sketch[]>([]);

  // Guard state
  const [lockedReason, setLockedReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [activeAudioPlaying, setActiveAudioPlaying] = useState<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  // Notebook Edit State
  const [selectedNote, setSelectedNote] = useState<Notebook | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTags, setNoteTags] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Sketch Canvas State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState('#4f46e5');
  const [brushSize, setBrushSize] = useState(3);
  const [isEraser, setIsEraser] = useState(false);
  const [sketchTitle, setSketchTitle] = useState('Study Diagram');
  const [isSavingSketch, setIsSavingSketch] = useState(false);

  // Load partner data
  const loadPartnerData = async () => {
    if (!partnerId) return;
    setLoading(true);
    setLockedReason(null);

    try {
      const [chatRes, audioRes, noteRes, sketchRes] = await Promise.all([
        api.getChatMessages(partnerId),
        api.getAudioMessages(partnerId),
        api.getNotebooks(partnerId),
        api.getSketches(partnerId),
      ]);

      setMessages(chatRes.messages);
      setAudioMessages(audioRes.audio_messages);
      setNotebooks(noteRes.notebooks);
      setSketches(sketchRes.sketches);

      if (noteRes.notebooks.length > 0 && !selectedNote) {
        setSelectedNote(noteRes.notebooks[0]);
        setNoteTitle(noteRes.notebooks[0].title);
        setNoteContent(noteRes.notebooks[0].content);
        setNoteTags(noteRes.notebooks[0].tags || '');
      }
    } catch (err: any) {
      if (err.data?.safe_communication_locked || err.status === 403) {
        setLockedReason(err.message || 'Safe Communication Locked: Skill swap request must be accepted first.');
      } else {
        console.error('Failed to load learning space data:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartnerData();
    const interval = setInterval(() => {
      if (partnerId && !lockedReason) {
        // Soft refresh chat and notes
        api.getChatMessages(partnerId).then(res => setMessages(res.messages)).catch(() => {});
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [partnerId]);

  // Chat message send
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !partnerId) return;
    const text = chatInput.trim();
    setChatInput('');
    try {
      const res = await api.sendChatMessage(partnerId, text);
      setMessages(prev => [...prev, res.data]);
    } catch (err: any) {
      alert(err.message || 'Failed to send message');
    }
  };

  // Audio Recording Handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          try {
            const res = await api.sendAudioMessage(partnerId!, base64Audio, recordingDuration || 1, 'audio/webm');
            setAudioMessages(prev => [...prev, res.data]);
          } catch (err: any) {
            alert('Failed to send audio note: ' + err.message);
          }
        };
        // Stop stream tracks
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.warn('Microphone access denied or unavailable, using simulated voice clip:', err);
      // Demo voice note fallback for browser testing if microphone is blocked
      const simulatedDuration = 5;
      setIsRecording(true);
      setTimeout(async () => {
        setIsRecording(false);
        try {
          const res = await api.sendAudioMessage(partnerId!, 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////FUmpZpkq17GDD0JAe5CQEZZ+yOGVRcmBAXAwT2dnUwAC', simulatedDuration);
          setAudioMessages(prev => [...prev, res.data]);
        } catch (e: any) {
          alert(e.message);
        }
      }, 3000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingTimerRef.current);
    }
  };

  const playAudioNote = (id: number, base64: string) => {
    if (activeAudioPlaying === id) {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      setActiveAudioPlaying(null);
      return;
    }

    if (audioElementRef.current) {
      audioElementRef.current.pause();
    }

    const audio = new Audio(base64);
    audioElementRef.current = audio;
    setActiveAudioPlaying(id);
    audio.play();
    audio.onended = () => setActiveAudioPlaying(null);
    audio.onerror = () => setActiveAudioPlaying(null);
  };

  // Notebook Handlers
  const handleSaveNote = async () => {
    if (!partnerId) return;
    setIsSavingNote(true);
    try {
      if (selectedNote && selectedNote.id > 0) {
        const res = await api.updateNotebook(partnerId, selectedNote.id, noteTitle, noteContent, noteTags);
        setNotebooks(prev => prev.map(n => n.id === selectedNote.id ? res.data : n));
        setSelectedNote(res.data);
      } else {
        const res = await api.createNotebook(partnerId, noteTitle || 'Untitled Note', noteContent, noteTags);
        setNotebooks(prev => [res.data, ...prev]);
        setSelectedNote(res.data);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save note');
    } finally {
      setIsSavingNote(false);
    }
  };

  const startNewNote = () => {
    setSelectedNote({
      id: 0,
      creator_id: currentUser.id,
      partner_id: partnerId!,
      swap_request_id: 0,
      title: 'New Study Note',
      content: '',
      tags: 'code, notes',
      updated_by_name: currentUser.name,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    setNoteTitle('New Study Note');
    setNoteContent('');
    setNoteTags('code, notes');
  };

  // Sketch Pad Handlers
  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Fill white
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    if (activeSubTab === 'sketch') {
      setTimeout(initCanvas, 50);
    }
  }, [activeSubTab]);

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();

    ctx.strokeStyle = isEraser ? '#ffffff' : brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDraw = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleSaveSketch = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !partnerId) return;
    const dataUrl = canvas.toDataURL('image/png');
    setIsSavingSketch(true);
    try {
      const res = await api.saveSketch(partnerId, sketchTitle || 'Study Diagram', dataUrl);
      setSketches(prev => [res.data, ...prev]);
      alert('Sketch diagram saved to shared learning space!');
    } catch (err: any) {
      alert(err.message || 'Failed to save sketch');
    } finally {
      setIsSavingSketch(false);
    }
  };

  // IF NO PARTNER OR NO ACCEPTED SWAPS
  if (acceptedSwaps.length === 0 && !partnerId) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Safe Learning Space is Locked</h2>
          <p className="text-xs text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
            In accordance with platform safety policies, private communication tools (Chat, Audio, Notebooks, and Sketch Pad) 
            are locked until a mutual skill swap request has been accepted.
          </p>
        </div>

        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl max-w-md mx-auto text-xs text-emerald-900 text-left flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Student Protection Guarantee</p>
            <p className="text-emerald-700/90 mt-0.5">
              This protects both students from unsolicited spam and ensures both parties agree on what will be taught and learned before collaborating.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // IF LOCKED DUE TO REJECTED/PENDING STATUS
  if (lockedReason) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Communication Not Permitted</h2>
          <p className="text-xs text-rose-600 mt-2 font-medium max-w-md mx-auto">
            {lockedReason}
          </p>
        </div>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Both students must have an active, accepted skill swap request and neither student may be blocked.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Top Bar: Partner Selector & Safety Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        
        {/* Partner Info */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
            {partnerName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">{partnerName}</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Verified Swap Partner
              </span>
            </div>
            {activeSwap && (
              <p className="text-xs text-slate-500 mt-0.5">
                Exchanging: <span className="font-semibold text-indigo-600">{activeSwap.offered_skill}</span> ⇄ <span className="font-semibold text-violet-600">{activeSwap.requested_skill}</span>
              </p>
            )}
          </div>
        </div>

        {/* Multi-partner switcher if multiple accepted swaps */}
        {acceptedSwaps.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold">Switch Partner:</span>
            <select
              value={partnerId || ''}
              onChange={(e) => onSelectPartner(parseInt(e.target.value, 10))}
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white font-semibold text-slate-700"
            >
              {acceptedSwaps.map(req => {
                const pId = req.sender_id === currentUser.id ? req.receiver_id : req.sender_id;
                const pName = req.sender_id === currentUser.id ? req.receiver_name : req.sender_name;
                return <option key={req.id} value={pId}>{pName}</option>;
              })}
            </select>
          </div>
        )}

        {/* Safety Tools for this partner */}
        {partnerId && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenReportModal(partnerId, partnerName)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors flex items-center gap-1"
            >
              <Flag className="w-3.5 h-3.5" /> Report
            </button>
            <button
              onClick={() => onBlockUser(partnerId)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors flex items-center gap-1"
            >
              <UserX className="w-3.5 h-3.5" /> Block
            </button>
          </div>
        )}

      </div>

      {/* Tool Navigation Tabs */}
      <div className="flex border-b border-slate-200 bg-white rounded-t-2xl px-4 pt-2 shadow-2xs gap-1 sm:gap-2">
        <button
          onClick={() => setActiveSubTab('chat')}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all ${
            activeSubTab === 'chat'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Safe Chat</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600">
            {messages.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('audio')}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all ${
            activeSubTab === 'audio'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>Audio Learning</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600">
            {audioMessages.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('notebook')}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all ${
            activeSubTab === 'notebook'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Digital Notebook</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600">
            {notebooks.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('sketch')}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all ${
            activeSubTab === 'sketch'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>Sketch Pad</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600">
            {sketches.length}
          </span>
        </button>
      </div>

      {/* SUBTAB 1: SAFE CHAT */}
      {activeSubTab === 'chat' && (
        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200 shadow-xs flex flex-col h-[520px]">
          {/* Chat message stream */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                <MessageSquare className="w-8 h-8 mb-2 text-slate-300" />
                <p className="font-semibold text-slate-600">Safe chat space ready!</p>
                <p className="mt-1">Say hello to {partnerName} and coordinate your first study session.</p>
              </div>
            ) : (
              messages.map(msg => {
                const isMe = msg.sender_id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] text-slate-400 mb-1 px-1">
                      {isMe ? 'You' : msg.sender_name} • {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div
                      className={`max-w-md px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        isMe
                          ? 'bg-indigo-600 text-white rounded-br-xs shadow-xs'
                          : 'bg-slate-100 text-slate-900 rounded-bl-xs'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Chat input form */}
          <form onSubmit={handleSendMessage} className="p-3 bg-slate-50 border-t border-slate-200 rounded-b-2xl flex gap-2">
            <input
              type="text"
              placeholder={`Send message to ${partnerName}...`}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* SUBTAB 2: AUDIO LEARNING MESSAGES */}
      {activeSubTab === 'audio' && (
        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200 shadow-xs p-6 space-y-6">
          
          {/* Audio Recorder Card */}
          <div className="p-6 bg-gradient-to-r from-indigo-50 to-violet-50 rounded-2xl border border-indigo-100 text-center space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Exchange Audio Learning Notes</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Explain complex programming logic or academic theories using direct voice clips.
              </p>
            </div>

            <div className="flex items-center justify-center gap-4">
              {isRecording ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-rose-100 text-rose-700 text-xs font-bold animate-pulse">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                    Recording: {recordingDuration}s
                  </div>
                  <button
                    onClick={stopRecording}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-200"
                  >
                    <Square className="w-4 h-4" /> Stop & Send
                  </button>
                </div>
              ) : (
                <button
                  onClick={startRecording}
                  className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-indigo-200 transition-all hover:scale-105"
                >
                  <Mic className="w-4 h-4" /> Record Voice Note
                </button>
              )}
            </div>
          </div>

          {/* List of Audio Messages */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Voice Note History ({audioMessages.length})
            </h4>

            {audioMessages.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No voice notes exchanged yet. Tap the button above to record your first voice explanation!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {audioMessages.map(audio => {
                  const isPlaying = activeAudioPlaying === audio.id;
                  const isMe = audio.sender_id === currentUser.id;

                  return (
                    <div
                      key={audio.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-200 shadow-2xs flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => playAudioNote(audio.id, audio.audio_data)}
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-white transition-transform active:scale-95 ${
                            isPlaying ? 'bg-rose-500 shadow-md shadow-rose-200' : 'bg-indigo-600 shadow-md shadow-indigo-200'
                          }`}
                        >
                          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                        </button>
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {isMe ? 'Your voice note' : `${audio.sender_name}'s voice note`}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Duration: ~{audio.duration_seconds}s • {new Date(audio.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>

                      {isPlaying && (
                        <div className="flex gap-1 items-center">
                          <span className="w-1 h-3 bg-indigo-600 rounded-full animate-bounce" />
                          <span className="w-1 h-5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                          <span className="w-1 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* SUBTAB 3: COLLABORATIVE DIGITAL NOTEBOOK */}
      {activeSubTab === 'notebook' && (
        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200 shadow-xs p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Sidebar list of notes */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Shared Notes</span>
                <button
                  onClick={startNewNote}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> New Note
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {notebooks.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No notes created yet</p>
                ) : (
                  notebooks.map(note => (
                    <div
                      key={note.id}
                      onClick={() => {
                        setSelectedNote(note);
                        setNoteTitle(note.title);
                        setNoteContent(note.content);
                        setNoteTags(note.tags || '');
                      }}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        selectedNote?.id === note.id
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <h4 className="text-xs font-bold text-slate-900 truncate">{note.title}</h4>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{note.content || 'Empty note...'}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        Updated by {note.updated_by_name}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Note Editor */}
            <div className="lg:col-span-2 space-y-3 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-6 pt-4 lg:pt-0">
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  placeholder="Note Title..."
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="w-full text-base font-bold text-slate-900 border-b border-transparent focus:border-indigo-500 focus:outline-hidden py-1"
                />
                <button
                  onClick={handleSaveNote}
                  disabled={isSavingNote}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-200 shrink-0 ml-3"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingNote ? 'Saving...' : 'Save Note'}</span>
                </button>
              </div>

              <input
                type="text"
                placeholder="Tags (comma separated, e.g. recursion, syntax)..."
                value={noteTags}
                onChange={(e) => setNoteTags(e.target.value)}
                className="w-full text-xs text-slate-500 border-b border-slate-100 pb-1 focus:outline-hidden"
              />

              <textarea
                rows={12}
                placeholder="Write collaborative study notes, algorithms, summaries, or questions here..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

          </div>
        </div>
      )}

      {/* SUBTAB 4: DIGITAL SKETCH PAD */}
      {activeSubTab === 'sketch' && (
        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200 shadow-xs p-6 space-y-6">
          
          {/* Sketch Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
            
            {/* Color Pickers */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Color:</span>
              {['#0f172a', '#4f46e5', '#059669', '#dc2626', '#d97706', '#9333ea'].map(c => (
                <button
                  key={c}
                  onClick={() => { setBrushColor(c); setIsEraser(false); }}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    brushColor === c && !isEraser ? 'scale-125 border-slate-900 shadow-xs' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            {/* Brush & Eraser */}
            <div className="flex items-center gap-3 text-xs">
              <button
                onClick={() => setIsEraser(!isEraser)}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 border transition-colors ${
                  isEraser ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" /> Eraser
              </button>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Size:</span>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={brushSize}
                  onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                  className="w-20"
                />
                <span className="font-mono text-slate-700">{brushSize}px</span>
              </div>

              <button
                onClick={clearCanvas}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            </div>

            {/* Save Action */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={sketchTitle}
                onChange={(e) => setSketchTitle(e.target.value)}
                placeholder="Diagram Title"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <button
                onClick={handleSaveSketch}
                disabled={isSavingSketch}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingSketch ? 'Saving...' : 'Save & Share'}</span>
              </button>
            </div>

          </div>

          {/* Interactive HTML5 Canvas */}
          <div className="border border-slate-300 rounded-2xl overflow-hidden shadow-inner bg-white flex justify-center">
            <canvas
              ref={canvasRef}
              width={750}
              height={420}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={stopDraw}
              onMouseLeave={stopDraw}
              className="cursor-crosshair w-full max-w-3xl"
            />
          </div>

          {/* Saved Diagrams Gallery */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Saved Diagrams in this Space ({sketches.length})
            </h4>

            {sketches.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No diagrams saved yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {sketches.map(sk => (
                  <div key={sk.id} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 p-2 shadow-2xs">
                    <img src={sk.image_data} alt={sk.title} className="w-full h-36 object-contain bg-white rounded-lg border border-slate-100" />
                    <div className="p-2">
                      <p className="text-xs font-bold text-slate-900 truncate">{sk.title}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">By {sk.creator_name} • {new Date(sk.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
};
