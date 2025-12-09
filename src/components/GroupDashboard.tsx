import React, { useState, useEffect } from 'react';
import type { MoodEntry, GroupAnalysis, User } from '../types';
import { generateGroupReport } from '../services/geminiService';
import { updateGroupAnnouncement, sendGroupVibe } from '../services/dataService';
import { fetchPendingRequests, approveUser, rejectUser } from '../services/authService';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { Sparkles, Activity, Users, Loader2, RefreshCw, Check, Shield, Sun, Cloud, CloudRain, CloudLightning, MessageCircle, Heart, Send, Link as LinkIcon, UserPlus, CheckCircle, XCircle } from 'lucide-react';

interface GroupDashboardProps {
  entries: MoodEntry[];
  currentUser: User;
  members: User[];
}

const FloatingParticle: React.FC<{ left: number; delay: number }> = ({ left, delay }) => (
  <div 
    className="absolute bottom-0 text-pink-500 animate-float-up pointer-events-none"
    style={{ left: `${left}%`, animationDelay: `${delay}ms`, opacity: 0 }}
  >
    <Heart className="w-6 h-6 fill-pink-500" />
  </div>
);

// Internal Toast Component
const Toast: React.FC<{ message: string; type: 'success' | 'error'; onClose: () => void }> = ({ message, type}) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl animate-in slide-in-from-right duration-300 ${type === 'success' ? 'bg-green-600' : 'bg-red-600'} text-white`}>
    {type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
    <span className="font-medium">{message}</span>
  </div>
);

const GroupDashboard: React.FC<GroupDashboardProps> = ({ entries, currentUser, members }) => {
  const [analysis, setAnalysis] = useState<GroupAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const [announcement, setAnnouncement] = useState('');
  const [vibeCount, setVibeCount] = useState(0);
  const [userVibedToday, setUserVibedToday] = useState(false);
  const [isEditingAnnouncement, setIsEditingAnnouncement] = useState(false);
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);
  const [particles, setParticles] = useState<{id: number, left: number, delay: number}[]>([]);
  
  // Pending Requests State
  const [pendingRequests, setPendingRequests] = useState<User[]>([]);
  const [userToReject, setUserToReject] = useState<{id: string, name: string} | null>(null);
  const [rejectionReason, setRejectionReason] = useState(''); // Added state for text
  const [userToApprove, setUserToApprove] = useState<{id: string, name: string} | null>(null);
  
  // Toast State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const isAdmin = currentUser.role === 'admin';

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // LOAD GROUP DATA & SMART CACHE LOGIC
  const loadGroupData = async () => {
    if (currentUser.groupId) {
      // fetchGroupAnnouncement now returns more data (latestAnalysis, analyzedEntryCount)
      const response = await fetch(`${import.meta.env?.VITE_API_URL || 'http://localhost:3001'}/api/groups/${currentUser.groupId}?userId=${currentUser.id}`);
      if(response.ok) {
        const data = await response.json();
        setAnnouncement(data.announcement || '');
        setVibeCount(data.vibes || 0);
        setUserVibedToday(data.userVibedToday);
        
        // --- SMART CACHING LOGIC ---
        if (isAdmin) {
             // If we have a cached analysis AND the entry count hasn't changed, use it.
             // If entry count differs, we will auto-trigger generation below.
             if (data.latestAnalysis && data.analyzedEntryCount === entries.length) {
                 setAnalysis(data.latestAnalysis);
             } else {
                 // Counts mismatch (new entries added) OR no analysis exists
                 // Trigger fresh analysis if we have entries
                 if (entries.length > 0) {
                     handleGenerateReport(); 
                 }
             }

             // Also load pending requests
             const reqs = await fetchPendingRequests(currentUser.groupId);
             setPendingRequests(reqs);
        }
      }
    }
  };

  useEffect(() => { 
      loadGroupData(); 
      // We only want this to run when the component mounts or group changes, 
      // NOT every time 'entries' updates, to avoid infinite loops if report generation causes entry updates (unlikely but safe)
      // However, we passed 'entries.length' into loadGroupData logic implicitly. 
      // Ideally we call loadGroupData once, then handle logic.
  }, [currentUser.groupId, currentUser.id, isAdmin, entries.length]); 

  const saveAnnouncement = async () => {
    setIsSavingAnnouncement(true);
    await updateGroupAnnouncement(currentUser.groupId, announcement);
    setIsSavingAnnouncement(false);
    setIsEditingAnnouncement(false);
  };

  const handleSendVibe = async () => {
    if (userVibedToday) return;
    setUserVibedToday(true);
    setVibeCount(prev => prev + 1);
    const newParticles = Array.from({ length: 8 }).map((_, i) => ({
      id: Date.now() + i, left: 10 + Math.random() * 80, delay: Math.random() * 400
    }));
    setParticles(newParticles);
    setTimeout(() => setParticles([]), 2000);
    const newCount = await sendGroupVibe(currentUser.groupId, currentUser.id);
    if (newCount !== null) setVibeCount(newCount);
    else { setUserVibedToday(false); setVibeCount(prev => prev - 1); }
  };

  const handleApproveClick = (userId: string, name: string) => {
    setUserToApprove({ id: userId, name });
  };

  const confirmApproval = async () => {
    if (!userToApprove) return;
    
    const success = await approveUser(userToApprove.id);
    if (success) {
      setPendingRequests(prev => prev.filter(u => u.id !== userToApprove.id));
      showToast(`Access approved for ${userToApprove.name}`, 'success');
    } else {
      showToast('Failed to approve user', 'error');
    }
    setUserToApprove(null);
  };

  const handleRejectClick = (userId: string, name: string) => {
    setUserToReject({ id: userId, name });
    setRejectionReason(''); // Reset input
  };

  const confirmRejection = async () => {
    if (!userToReject) return;
    
    const success = await rejectUser(userToReject.id, rejectionReason);
    if (success) {
      setPendingRequests(prev => prev.filter(u => u.id !== userToReject.id));
      showToast(`Request rejected for ${userToReject.name}`, 'error'); 
    } else {
      showToast('Failed to reject request', 'error');
    }
    setUserToReject(null);
    setRejectionReason('');
  }

  const avgStress = entries.length > 0 ? (entries.reduce((acc, curr) => acc + curr.stressLevel, 0) / entries.length) : 0;
  const avgMood = entries.length > 0 ? (entries.reduce((acc, curr) => acc + (curr.sentimentScore || 0), 0) / entries.length) : 0;
  const chartData = entries.slice(-20).map(e => ({
    date: new Date(e.timestamp).toLocaleDateString(undefined, { weekday: 'short' }),
    stress: e.stressLevel,
    energy: e.energyLevel,
    sentiment: ((e.sentimentScore || 0) * 5) + 5 
  }));

  const handleGenerateReport = async () => {
    if (loading) return;
    setLoading(true);
    // Pass groupId to save the report to DB
    const result = await generateGroupReport(entries, currentUser.groupId);
    setAnalysis(result);
    setLoading(false);
  };

  const copyInviteLink = () => {
    const url = `${window.location.origin}/?group=${currentUser.groupId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getTeamWeather = () => {
    if (avgStress > 7) return { icon: CloudLightning, color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-50 dark:bg-yellow-900/30', label: 'Stormy', desc: 'High stress detected.' };
    if (avgMood < -0.3) return { icon: CloudRain, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-900/30', label: 'Rainy', desc: 'Mood is low.' };
    if (avgMood < 0.2) return { icon: Cloud, color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-50 dark:bg-gray-700/50', label: 'Cloudy', desc: 'Things are okay.' };
    return { icon: Sun, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/30', label: 'Sunny', desc: 'Great vibes!' };
  };

  const Weather = getTeamWeather();

  return (
    <div className="space-y-6 animate-fade-in w-full">
      <style>{`@keyframes float-up { 0% { transform: translateY(0) scale(0.5); opacity: 1; } 50% { opacity: 1; } 100% { transform: translateY(-120px) scale(1.2); opacity: 0; } } .animate-float-up { animation: float-up 1.2s ease-out forwards; }`}</style>
      
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{isAdmin ? "Team Pulse Command" : "My Team Community"}</h2>
           <p className="text-gray-500 dark:text-gray-400">{isAdmin ? "Admin Console for Group:" : "Connected with:"} <span className="font-semibold text-indigo-600 dark:text-indigo-400">{currentUser.groupId}</span></p>
        </div>
        {isAdmin && (
            <button onClick={handleGenerateReport} disabled={loading} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium">
                {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <RefreshCw className="w-4 h-4"/>} Refresh Analysis
            </button>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
          <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                 <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                     <Users className="w-4 h-4" /> Invite Team
                 </h3>
                 <div className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-3 flex items-center justify-between gap-2 mb-4">
                     <div className="truncate text-gray-500 dark:text-gray-300 text-sm flex-1">
                        {window.location.origin}/?group={currentUser.groupId}
                     </div>
                     <button onClick={copyInviteLink} className="text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors p-2 hover:bg-white dark:hover:bg-gray-600 rounded-md" title="Copy Invite Link">
                         {copied ? <Check className="w-4 h-4 text-green-500" /> : <LinkIcon className="w-4 h-4" />}
                     </button>
                 </div>
                 <p className="text-xs text-gray-400">Share this link to let members auto-join.</p>
              </div>
              
              {/* Access Requests Panel for Admins */}
              {isAdmin && pendingRequests.length > 0 && (
                 <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-orange-100 dark:border-orange-900/50 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-orange-400"></div>
                    <h3 className="text-sm font-bold text-gray-800 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                       <UserPlus className="w-4 h-4 text-orange-500" /> Access Requests ({pendingRequests.length})
                    </h3>
                    <div className="space-y-3">
                        {pendingRequests.map(req => (
                          <div key={req.id} className="flex items-center justify-between bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                             <div>
                               <p className="text-sm font-bold text-gray-800 dark:text-gray-200">{req.name}</p>
                               <p className="text-xs text-gray-500 dark:text-gray-400">{req.email}</p>
                             </div>
                             <div className="flex gap-2">
                               <button 
                                 onClick={() => handleRejectClick(req.id, req.name)}
                                 className="p-2 bg-white dark:bg-gray-700 rounded-full text-red-500 shadow-sm hover:shadow-md transition-all hover:bg-red-50 dark:hover:bg-gray-600" title="Reject"
                               >
                                  <XCircle className="w-5 h-5" />
                               </button>
                               <button 
                                 onClick={() => handleApproveClick(req.id, req.name)}
                                 className="p-2 bg-white dark:bg-gray-700 rounded-full text-green-600 shadow-sm hover:shadow-md transition-all hover:bg-green-50 dark:hover:bg-gray-600" title="Approve"
                               >
                                  <CheckCircle className="w-5 h-5" />
                               </button>
                             </div>
                          </div>
                        ))}
                    </div>
                 </div>
              )}

              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                  <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">Teammates ({members.length})</h3>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                      {members.map((m) => (
                          <div key={m.id} className="flex items-center justify-between group">
                              <div className="flex items-center gap-3">
                                  <div className="relative">
                                      <img src={m.avatar} alt={m.name} className="w-10 h-10 rounded-full border border-gray-100 dark:border-gray-600" />
                                      {m.role === 'admin' && <div className="absolute -bottom-1 -right-1 bg-indigo-600 rounded-full p-0.5 border-2 border-white dark:border-gray-800"><Shield className="w-2.5 h-2.5 text-white" /></div>}
                                  </div>
                                  <div>
                                      <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{m.name}</p>
                                      <p className="text-xs text-gray-400 capitalize">{m.role}</p>
                                  </div>
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          </div>

          <div className="md:col-span-2 space-y-6">
              <div className="bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-xl p-1 shadow-sm">
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-6 h-full transition-colors">
                      <div className="flex items-center justify-between mb-4">
                          <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                              <MessageCircle className="w-5 h-5 text-fuchsia-500" />
                              {isAdmin ? "Team Announcement" : "Message from Lead"}
                          </h3>
                          {isAdmin && !isEditingAnnouncement && <button onClick={() => setIsEditingAnnouncement(true)} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">Edit</button>}
                      </div>
                      
                      {isEditingAnnouncement ? (
                          <div className="flex gap-2">
                              <input value={announcement} onChange={(e) => setAnnouncement(e.target.value)} placeholder="Share a motivational quote..." className="flex-1 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                              <button onClick={saveAnnouncement} disabled={isSavingAnnouncement} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center">{isSavingAnnouncement ? <Loader2 className="w-4 h-4 animate-spin"/> : "Post"}</button>
                          </div>
                      ) : (
                          <div className="bg-fuchsia-50 dark:bg-fuchsia-900/20 rounded-lg p-4 border border-fuchsia-100 dark:border-fuchsia-900/50">
                              <p className="text-gray-700 dark:text-gray-200 italic">"{announcement || "No announcements today."}"</p>
                          </div>
                      )}
                  </div>
              </div>

              {!isAdmin && (
                  <div className="space-y-6">
                      <div className={`rounded-xl p-8 border-2 ${Weather.bg} ${Weather.color} border-white dark:border-gray-700 shadow-sm flex flex-col items-center text-center relative overflow-hidden`}>
                          <Weather.icon className="w-20 h-20 mb-4 opacity-80" />
                          <h3 className="text-3xl font-bold mb-2">{Weather.label}</h3>
                          <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto">{Weather.desc}</p>
                          <div className="mt-8 bg-white/60 dark:bg-black/20 backdrop-blur-sm px-6 py-2 rounded-full border border-white dark:border-gray-600 flex items-center gap-3">
                             <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
                             <span className="font-bold text-gray-800 dark:text-white">{vibeCount}</span>
                             <span className="text-gray-500 dark:text-gray-300 text-sm">Positive Vibes Shared</span>
                          </div>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
                          {particles.map(p => <FloatingParticle key={p.id} left={p.left} delay={p.delay} />)}
                          <div><h4 className="font-bold text-gray-800 dark:text-white">Cheer up the team!</h4><p className="text-sm text-gray-500 dark:text-gray-400">{userVibedToday ? "You're a star! 🌟" : "Send a quick boost (Once a day)."}</p></div>
                          <button onClick={handleSendVibe} disabled={userVibedToday} className={`relative flex items-center gap-2 px-6 py-3 rounded-full transition-all font-bold shadow-md transform active:scale-95 ${userVibedToday ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 cursor-default border border-green-200 dark:border-green-800 shadow-none scale-100' : 'bg-gradient-to-r from-pink-500 to-indigo-500 text-white hover:shadow-lg border border-white/20'}`}>
                              {userVibedToday ? <><Check className="w-5 h-5" /> Vibes Sent!</> : <><Send className="w-5 h-5" /> Boost Team Spirit</>}
                          </button>
                      </div>
                  </div>
              )}

              {isAdmin && (
                <>
                  <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
                    <Sparkles className="absolute top-4 right-4 text-indigo-400 opacity-20 w-32 h-32" />
                    {loading ? (
                        <div className="h-48 flex flex-col items-center justify-center text-indigo-200"><Loader2 className="w-8 h-8 animate-spin mb-2" /><p>Analyzing group emotional patterns...</p></div>
                    ) : analysis ? (
                        <div className="relative z-10 animate-fade-in">
                            <div className="flex flex-col md:flex-row gap-8">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="bg-indigo-500/30 border border-indigo-400/30 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider text-indigo-200">AI Insight</span>
                                        <span className="text-xs text-indigo-400">Updated: {new Date(analysis.lastUpdated).toLocaleTimeString()}</span>
                                    </div>
                                    <h3 className="text-xl font-semibold mb-3">{analysis.summary}</h3>
                                    <div className="space-y-2">{analysis.recommendations.map((rec, i) => (<div key={i} className="flex items-start gap-2 text-sm text-indigo-100 bg-white/5 p-2 rounded"><div className="mt-1 w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0" />{rec}</div>))}</div>
                                </div>
                                <div className="flex gap-4 items-center">
                                    <div className="text-center bg-white/10 p-4 rounded-xl backdrop-blur-sm"><div className="text-3xl font-bold">{analysis.overallWellnessScore}</div><div className="text-xs text-indigo-200 uppercase tracking-wide">Wellness</div></div>
                                    <div className={`text-center p-4 rounded-xl backdrop-blur-sm border ${analysis.burnoutRiskLevel === 'High' ? 'bg-red-500/20 border-red-500/50' : 'bg-green-500/20 border-green-500/50'}`}><div className={`text-3xl font-bold ${analysis.burnoutRiskLevel === 'High' ? 'text-red-300' : 'text-green-300'}`}>{analysis.burnoutRiskLevel}</div><div className="text-xs text-indigo-200 uppercase tracking-wide">Burnout Risk</div></div>
                                </div>
                            </div>
                        </div>
                    ) : ( <div className="h-48 flex items-center justify-center text-indigo-300">Click Refresh to generate analysis</div> )}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700"><div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs uppercase font-bold tracking-wider mb-1"><Users className="w-4 h-4" /> Reports</div><div className="text-2xl font-bold text-gray-800 dark:text-white">{entries.length}</div></div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700"><div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs uppercase font-bold tracking-wider mb-1"><Activity className="w-4 h-4" /> Avg Stress</div><div className={`text-2xl font-bold ${Number(avgStress) > 6 ? 'text-red-500' : 'text-gray-800 dark:text-white'}`}>{avgStress.toFixed(1)}</div></div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700"><div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs uppercase font-bold tracking-wider mb-1"><Sparkles className="w-4 h-4" /> Avg Sentiment</div><div className="text-2xl font-bold text-gray-800 dark:text-white">{avgMood.toFixed(2)}</div></div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700"><div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs uppercase font-bold tracking-wider mb-1"><Heart className="w-4 h-4 text-pink-500" /> Team Vibes</div><div className="text-2xl font-bold text-pink-500">{vibeCount}</div></div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700"><h3 className="font-semibold text-gray-800 dark:text-white mb-6">Weekly Trend</h3><div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" className="dark:stroke-gray-700" /><XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} /><YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} /><Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} /><Line type="monotone" dataKey="stress" stroke="#ef4444" strokeWidth={2} dot={{r: 4}} /><Line type="monotone" dataKey="energy" stroke="#eab308" strokeWidth={2} dot={{r: 4}} /></LineChart></ResponsiveContainer></div></div>
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700"><h3 className="font-semibold text-gray-800 dark:text-white mb-6">Recent Sentiment</h3><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" className="dark:stroke-gray-700" /><XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} /><Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} /><Bar dataKey="sentiment" radius={[4, 4, 0, 0]}>{chartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.sentiment > 5 ? '#22c55e' : entry.sentiment < 4 ? '#ef4444' : '#94a3b8'} />))}</Bar></BarChart></ResponsiveContainer></div></div>
                  </div>
                </>
              )}
          </div>
      </div>

      {/* Reject Confirmation Modal */}
      {userToReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-4 text-red-600">
              <div className="bg-red-100 dark:bg-red-900/30 p-2 rounded-full">
                <XCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Reject Request</h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Are you sure you want to reject the access request from <strong>{userToReject.name}</strong>?
            </p>

            <textarea 
               value={rejectionReason}
               onChange={(e) => setRejectionReason(e.target.value)}
               placeholder="Optional: Provide a reason for rejection..."
               className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-3 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-red-500 outline-none mb-6 resize-none h-24"
            />
            
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setUserToReject(null)}
                className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmRejection}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl transition-colors shadow-lg shadow-red-200 dark:shadow-none"
              >
                Reject User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Confirmation Modal */}
      {userToApprove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-4 text-green-600 dark:text-green-400">
              <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-full">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Approve Request</h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 mb-8">
              Are you sure you want to approve access for <strong>{userToApprove.name}</strong>? They will be able to join the team immediately.
            </p>
            
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setUserToApprove(null)}
                className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmApproval}
                className="flex-1 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl transition-colors shadow-lg shadow-green-200 dark:shadow-none"
              >
                Approve User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupDashboard;
