
import React, { useState, useEffect } from 'react';
import { APP_NAME } from './constants';
import type { MoodEntry, User } from './types';
import { getSession, apiLogout, getGroupMembers } from './services/authService';
import { fetchEntries, createEntry } from './services/dataService';
import DailyCheckIn from './components/DailyCheckIn';
import GroupDashboard from './components/GroupDashboard';
import PersonalDashboard from './components/PersonalDashboard';
import AIChat from './components/AIChat';
import CounselingSupport from './components/CounselingSupport';
import AuthPage from './components/AuthPage';
import { LayoutDashboard, PenTool, MessageSquare, BarChart2, LogOut, Phone, Loader2, Menu, X, AlertTriangle, Moon, Sun } from 'lucide-react';

type Tab = 'checkin' | 'personal' | 'team' | 'chat' | 'counseling';

const App: React.FC = () => {
  // Application State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mindpulse_theme') === 'dark';
    }
    return false;
  });

  // Persist Active Tab: Initialize from localStorage or default to 'checkin'
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const savedTab = localStorage.getItem('mindpulse_active_tab');
    return (savedTab as Tab) || 'checkin';
  });
  
  // Logout Modal State
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  // Check for existing session on mount
  useEffect(() => {
    const sessionUser = getSession();
    if (sessionUser) {
      setCurrentUser(sessionUser);
    }
    setLoadingSession(false);
  }, []);

  // Save active tab whenever it changes
  useEffect(() => {
    localStorage.setItem('mindpulse_active_tab', activeTab);
  }, [activeTab]);

  // Handle Theme Change
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mindpulse_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mindpulse_theme', 'light');
    }
  }, [isDarkMode]);

  // Fetch data (Team Members & Mood Entries) when user is logged in
  useEffect(() => {
    const loadData = async () => {
        if (currentUser && currentUser.groupId) {
            // 1. Fetch Members
            const members = await getGroupMembers(currentUser.groupId);
            setTeamMembers(members);

            // 2. Fetch Entries
            const data = await fetchEntries();
            setEntries(data);
        }
    };
    loadData();
  }, [currentUser]);

  // Helper to check if two dates are the same calendar day
  const isSameDay = (d1: Date, d2: Date) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  // Calculate if the current user has already checked in today
  const todayEntry = entries.find(e => {
    if (e.userId !== currentUser?.id) return false;
    const entryDate = new Date(e.timestamp);
    const today = new Date();
    return isSameDay(entryDate, today);
  }) || null;

  const handleNewEntry = async (entry: MoodEntry) => {
    // Optimistic Update
    setEntries(prev => [...prev, entry]);
    
    // Save to Backend
    await createEntry(entry);
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
  };

  const performLogout = async () => {
    await apiLogout();
    setCurrentUser(null);
    setEntries([]);
    setShowLogoutDialog(false);
    localStorage.removeItem('mindpulse_active_tab'); // Reset tab on logout
    setActiveTab('checkin');
  };

  // Close sidebar when a tab is selected on mobile
  const handleTabClick = (tab: Tab) => {
    setActiveTab(tab);
    setIsSidebarOpen(false);
  };

  const NavButton = ({ tab, label, icon: Icon }: { tab: Tab; label: string; icon: any }) => (
    <button
      onClick={() => handleTabClick(tab)}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all w-full text-left font-medium ${
        activeTab === tab
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 dark:shadow-none'
          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="inline">{label}</span>
    </button>
  );

  if (loadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  // If no user is logged in, show Auth Page
  if (!currentUser) {
    return (
      <>
        {/* Toggle Theme on Auth Page too */}
        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="fixed top-4 right-4 z-50 p-2 bg-white dark:bg-gray-800 rounded-full shadow-lg text-gray-800 dark:text-yellow-400"
        >
          {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        <AuthPage onLogin={handleLogin} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col font-sans transition-colors duration-300">
      
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between sticky top-0 z-50 h-16 shadow-sm">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
            className="p-2 -ml-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-100"
            aria-label="Toggle Menu"
          >
            {isSidebarOpen ? <X className="w-6 h-6 text-indigo-600" /> : <Menu className="w-6 h-6 text-gray-700 dark:text-gray-200" />}
          </button>
          <span className="text-lg font-bold text-gray-800 dark:text-white tracking-tight">{APP_NAME}</span>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 rounded-full text-gray-500 dark:text-yellow-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <img src={currentUser.avatar} className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-600" alt="avatar" />
        </div>
      </div>

      <div className="flex flex-1 relative overflow-hidden">
        {/* Sidebar Navigation */}
        <aside 
          className={`
            fixed md:static inset-y-0 left-0 z-40 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col justify-between transition-transform duration-300 ease-in-out shadow-xl md:shadow-none
            w-64 h-full md:h-auto
            ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            top-16 md:top-0
          `}
        >
          <div className="flex flex-col h-full">
            {/* Desktop Brand Header */}
            <div className="hidden md:flex p-6 items-center justify-between border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-md">
                  M
                </div>
                <span className="text-xl font-bold text-gray-800 dark:text-white tracking-tight">{APP_NAME}</span>
              </div>
              
              {/* Desktop Theme Toggle - Moved here for better placement */}
              <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>

            <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
              <NavButton tab="checkin" label="Daily Check-in" icon={PenTool} />
              <NavButton tab="personal" label="My Wellness" icon={LayoutDashboard} />
              <NavButton 
                tab="team" 
                label={currentUser.role === 'admin' ? "Team Pulse" : "My Team"} 
                icon={BarChart2} 
              />
              <NavButton tab="chat" label="AI Support" icon={MessageSquare} />
              <NavButton tab="counseling" label="Talk to Expert" icon={Phone} />
            </nav>

            {/* User Profile Footer */}
            <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
              
              <div className="flex items-center gap-3 mb-4">
                  <img src={currentUser.avatar} className="w-10 h-10 rounded-full border border-gray-200 dark:border-gray-600" alt="avatar" />
                  <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-800 dark:text-gray-200 truncate">{currentUser.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{currentUser.role} Account</p>
                  </div>
              </div>
              
              <button 
                onClick={() => setShowLogoutDialog(true)}
                className="w-full text-xs flex items-center justify-center gap-2 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/20 p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
              >
                  <LogOut className="w-3 h-3" />
                  Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 w-full min-w-0 bg-gray-50 dark:bg-gray-900 h-[calc(100vh-64px)] md:h-screen overflow-y-auto transition-colors duration-300">
          <div className="p-4 md:p-8">
            {activeTab === 'checkin' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
                 <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Good Morning, {currentUser.name.split(' ')[0]}</h1>
                    <p className="text-gray-500 dark:text-gray-400">Take a moment to reflect on how you're doing today.</p>
                 </div>
                 <DailyCheckIn 
                    userId={currentUser.id} 
                    onSubmit={handleNewEntry} 
                    existingEntry={todayEntry}
                    onViewHistory={() => setActiveTab('personal')}
                 />
              </div>
            )}

            {activeTab === 'personal' && (
               <PersonalDashboard entries={entries} user={currentUser} />
            )}

            {activeTab === 'team' && (
                <GroupDashboard 
                    entries={entries.filter(e => teamMembers.some(m => m.id === e.userId))} 
                    currentUser={currentUser}
                    members={teamMembers}
                />
            )}

            {activeTab === 'chat' && (
                <div className="w-full h-full">
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">MindPulse Assistant</h1>
                        <p className="text-gray-500 dark:text-gray-400">A safe space to talk anytime.</p>
                    </div>
                    <AIChat />
                </div>
            )}

            {activeTab === 'counseling' && (
               <CounselingSupport />
            )}
          </div>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
              <div className="bg-red-100 dark:bg-red-900/30 p-2 rounded-full">
                <LogOut className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Sign Out</h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 mb-8">
              Are you sure you want to log out? You will need to sign in again to access your data.
            </p>
            
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowLogoutDialog(false)}
                className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={performLogout}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl transition-colors shadow-lg shadow-red-200 dark:shadow-none"
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
