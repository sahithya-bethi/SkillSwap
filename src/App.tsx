import React, { useState, useEffect } from 'react';
import { User, MatchResult, SwapRequest, NotificationItem } from './types';
import { api, authStorage } from './services/api';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { SwapRequestModal } from './components/SwapRequestModal';
import { ReportModal } from './components/ReportModal';
import { DashboardPage } from './pages/DashboardPage';
import { MatchesPage } from './pages/MatchesPage';
import { SearchPage } from './pages/SearchPage';
import { RequestsPage } from './pages/RequestsPage';
import { LearningSpacePage } from './pages/LearningSpacePage';
import { SafetyCenterPage } from './pages/SafetyCenterPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Modal states
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [targetStudentForSwap, setTargetStudentForSwap] = useState<MatchResult | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ id: number; name: string } | null>(null);

  // Active Partner in Learning Space
  const [learningPartnerId, setLearningPartnerId] = useState<number | null>(null);

  // Admin View State
  const [isAdminView, setIsAdminView] = useState(false);

  // Core Data
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [requests, setRequests] = useState<SwapRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // 1. Initial Auth Check
  useEffect(() => {
    const initAuth = async () => {
      const token = authStorage.getToken();
      if (!token) {
        setLoadingInitial(false);
        setActiveTab('landing');
        return;
      }

      try {
        const res = await api.getMe();
        setCurrentUser(res.user);
        setActiveTab('dashboard');
      } catch (err) {
        authStorage.removeToken();
        setCurrentUser(null);
        setActiveTab('landing');
      } finally {
        setLoadingInitial(false);
      }
    };

    initAuth();
  }, []);

  // 2. Fetch User-Dependent Data (Matches, Requests, Notifications)
  const refreshUserData = async () => {
    if (!currentUser) return;
    try {
      const [matchRes, reqRes, notifRes] = await Promise.all([
        api.getAiMatches(),
        api.getSwapRequests(),
        api.getNotifications(),
      ]);
      setMatches(matchRes.matches);
      setRequests(reqRes.requests);
      setNotifications(notifRes.notifications);
    } catch (err) {
      console.error('Failed to refresh user data:', err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      refreshUserData();
      // Periodically refresh notifications
      const interval = setInterval(() => {
        api.getNotifications().then(res => setNotifications(res.notifications)).catch(() => {});
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  // Auth Handlers
  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
    refreshUserData();
  };

  const handleLogout = () => {
    authStorage.removeToken();
    setCurrentUser(null);
    setActiveTab('landing');
  };

  const handleQuickLogin = async (email: string, pass: string) => {
    try {
      const res = await api.login({ email, password: pass });
      authStorage.setToken(res.token);
      setCurrentUser(res.user);
      setActiveTab('dashboard');
    } catch (err: any) {
      alert(err.message || 'Login failed');
    }
  };

  // Swap Modal Trigger
  const handleOpenSwapModal = (student: MatchResult) => {
    setTargetStudentForSwap(student);
    setSwapModalOpen(true);
  };

  // Learning Space Trigger
  const handleOpenLearningSpace = (partnerId: number) => {
    setLearningPartnerId(partnerId);
    setActiveTab('learning-space');
  };

  // Report Trigger
  const handleOpenReportModal = (targetId?: number, targetName?: string) => {
    if (targetId) {
      setReportTarget({ id: targetId, name: targetName || `Student #${targetId}` });
    } else {
      setReportTarget(null);
    }
    setReportModalOpen(true);
  };

  // Block Trigger
  const handleBlockUser = async (targetId: number) => {
    if (!confirm('Are you sure you want to block this student? All future communication will be prevented.')) return;
    try {
      await api.blockUser(targetId, 'Blocked from learning space');
      alert('Student blocked.');
      setLearningPartnerId(null);
      refreshUserData();
    } catch (err: any) {
      alert(err.message || 'Failed to block student');
    }
  };

  // Notification Handlers
  const handleMarkNotificationRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Loading Skills Swap...</p>
        </div>
      </div>
    );
  }

  // Separate Admin View
  if (isAdminView) {
    return <AdminPage onCloseAdmin={() => setIsAdminView(false)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      
      {/* Navbar */}
      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (!currentUser && tab !== 'landing') {
            setAuthModalMode('login');
            setAuthModalOpen(true);
            return;
          }
          setActiveTab(tab);
        }}
        onOpenAuth={(mode) => {
          setAuthModalMode(mode);
          setAuthModalOpen(true);
        }}
        onLogout={handleLogout}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        isAdminLoggedIn={Boolean(authStorage.getAdminToken())}
        onOpenAdmin={() => setIsAdminView(true)}
      />

      {/* Main Pages */}
      <main className="flex-1">
        {!currentUser || activeTab === 'landing' ? (
          <LandingPage
            onOpenAuth={(mode) => {
              setAuthModalMode(mode);
              setAuthModalOpen(true);
            }}
            onQuickLogin={handleQuickLogin}
          />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardPage
                currentUser={currentUser}
                matches={matches}
                requests={requests}
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenSwapModal={handleOpenSwapModal}
                onOpenLearningSpace={handleOpenLearningSpace}
              />
            )}

            {activeTab === 'matches' && (
              <MatchesPage
                currentUser={currentUser}
                matches={matches}
                onOpenSwapModal={handleOpenSwapModal}
                onOpenLearningSpace={handleOpenLearningSpace}
                onRefreshMatches={refreshUserData}
              />
            )}

            {activeTab === 'search' && (
              <SearchPage
                currentUser={currentUser}
                onOpenSwapModal={handleOpenSwapModal}
                onOpenLearningSpace={handleOpenLearningSpace}
              />
            )}

            {activeTab === 'requests' && (
              <RequestsPage
                currentUser={currentUser}
                requests={requests}
                onRefreshRequests={refreshUserData}
                onOpenLearningSpace={handleOpenLearningSpace}
              />
            )}

            {activeTab === 'learning-space' && (
              <LearningSpacePage
                currentUser={currentUser}
                partnerId={learningPartnerId}
                onSelectPartner={(id) => setLearningPartnerId(id)}
                requests={requests}
                onOpenReportModal={handleOpenReportModal}
                onBlockUser={handleBlockUser}
              />
            )}

            {activeTab === 'safety' && (
              <SafetyCenterPage
                currentUser={currentUser}
                onOpenReportModal={() => handleOpenReportModal()}
              />
            )}

            {activeTab === 'profile' && (
              <ProfilePage
                currentUser={currentUser}
                onProfileUpdated={(updated) => {
                  setCurrentUser(updated);
                  refreshUserData();
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <SwapRequestModal
        isOpen={swapModalOpen}
        targetStudent={targetStudentForSwap}
        currentUser={currentUser}
        onClose={() => {
          setSwapModalOpen(false);
          setTargetStudentForSwap(null);
        }}
        onRequestSent={() => {
          refreshUserData();
          setActiveTab('requests');
        }}
      />

      <ReportModal
        isOpen={reportModalOpen}
        targetUserId={reportTarget?.id || (learningPartnerId || null)}
        targetUserName={reportTarget?.name}
        onClose={() => {
          setReportModalOpen(false);
          setReportTarget(null);
        }}
        onReportSubmitted={() => {
          refreshUserData();
        }}
      />

    </div>
  );
}
