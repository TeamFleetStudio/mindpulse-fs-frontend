
import React, { useState, useEffect } from 'react';
import { apiLogin, apiSignup } from '../services/authService';
import type { User } from '../types';
import { Loader2, ArrowRight, Activity, Mail, Lock, User as UserIcon, Shield, Users, AlertCircle, Send, XCircle } from 'lucide-react';

interface AuthPageProps {
  onLogin: (user: User) => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  
  // Pending/Rejected States
  const [isPendingApproval, setIsPendingApproval] = useState(false);
  const [isRejected, setIsRejected] = useState(false);
  const [rejectionReasonText, setRejectionReasonText] = useState('');

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [groupCode, setGroupCode] = useState('');

  // Check URL params for group invite on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const groupParam = params.get('group');
    if (groupParam) {
      setGroupCode(groupParam.toUpperCase());
      setIsLogin(false); // Switch to signup automatically
      setRole('member'); // Default to member when joining via link
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent, isRequestAccess = false) => {
    e.preventDefault();
    setError('');
    setErrorCode('');
    setLoading(true);

    try {
      let user: User;
      if (isLogin) {
        user = await apiLogin(email, password);
      } else {
        user = await apiSignup(name, email, role, groupCode, password, isRequestAccess);
      }
      
      // If user is pending, they are not logged in yet.
      if (user.status === 'pending') {
        setIsPendingApproval(true);
        setErrorCode('');
      } else {
        onLogin(user);
      }
    } catch (err: any) {
      // Handle known backend error codes
      if (err.message === 'GROUP_EXISTS') {
          setErrorCode('GROUP_EXISTS');
          setError(`Group ID '${groupCode}' is already taken.`);
      } else if (err.message === 'ACCOUNT_PENDING') {
          setIsPendingApproval(true);
      } else if (err.message === 'ACCOUNT_REJECTED') {
          setIsRejected(true);
          if (err.reason) setRejectionReasonText(err.reason);
      } else {
          setError(err.message || "An error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAccess = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent default button click behavior
    // Re-submit the form but with the 'requestAccess' flag true
    handleSubmit({ preventDefault: () => {} } as React.FormEvent, true);
  };
  if (isRejected) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-md w-full text-center animate-fade-in border-t-4 border-red-500">
           <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10 text-red-600 dark:text-red-400" />
           </div>
           <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Access Denied</h2>
           <p className="text-gray-600 dark:text-gray-300 mb-2">
             Your request to join this group was <strong>declined</strong> by the administrator. 
           </p>
           {rejectionReasonText && (
               <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 p-3 rounded-lg mb-6 text-sm text-red-800 dark:text-red-300">
                   <strong>Reason:</strong> {rejectionReasonText}
               </div>
           )}
           <button 
             onClick={() => { setIsRejected(false); setIsLogin(false); setErrorCode(''); setError(''); setRejectionReasonText(''); }}
             className="bg-gray-900 dark:bg-gray-700 text-white px-6 py-3 rounded-xl hover:bg-gray-800 dark:hover:bg-gray-600 w-full font-medium"
           >
             Go Back & Edit Application
           </button>
        </div>
      </div>
    );
  }

  if (isPendingApproval) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-md w-full text-center animate-fade-in border-t-4 border-yellow-400">
           <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <Shield className="w-10 h-10 text-yellow-600 dark:text-yellow-400" />
           </div>
           <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Request Sent</h2>
           <p className="text-gray-600 dark:text-gray-300 mb-6">
             Your account is currently <strong>Pending Approval</strong>. 
             The administrator of group needs to approve your request before you can log in.
           </p>
           <button 
             onClick={() => { setIsPendingApproval(false); setIsLogin(true); setErrorCode(''); setError(''); }}
             className="bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 w-full font-medium"
           >
             Back to Login
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 flex items-center justify-center p-4 font-sans">
      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden max-w-4xl w-full flex flex-col md:flex-row min-h-[600px] animate-fade-in">
        
        {/* Left Side: Brand & Visuals */}
        <div className="md:w-1/2 bg-gradient-to-br from-indigo-600 to-purple-700 p-12 flex flex-col justify-between text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-8">
               <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
                  <Activity className="w-6 h-6 text-white" />
               </div>
               <span className="text-2xl font-bold tracking-tight">MindPulse</span>
            </div>
            
            <h2 className="text-4xl font-bold leading-tight mb-6">
              {isLogin ? "Welcome back to your safe space." : "Join a community that cares."}
            </h2>
            <p className="text-indigo-100 text-lg opacity-90">
              Real-time emotional insights, burnout alerts, and AI-powered support for teams and families.
            </p>
          </div>

          <div className="relative z-10 mt-12 space-y-4">
             <div className="flex items-center gap-4 bg-white/10 backdrop-blur p-4 rounded-xl border border-white/10">
                <Shield className="w-6 h-6 text-indigo-300" />
                <div>
                    <h4 className="font-bold text-sm">Privacy First</h4>
                    <p className="text-xs text-indigo-200">Your emotional data is anonymized.</p>
                </div>
             </div>
          </div>
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-purple-500 rounded-full blur-3xl opacity-30"></div>
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-indigo-400 rounded-full blur-3xl opacity-30"></div>
        </div>

        {/* Right Side: Form */}
        <div className="md:w-1/2 p-12 flex flex-col justify-center bg-gray-50 dark:bg-gray-900">
          <div className="mb-8 text-center md:text-left">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
              {isLogin ? "Log in to your account" : "Create new account"}
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              {isLogin ? "Don't have an account?" : "Already have an account?"} 
              <button 
                onClick={() => { setIsLogin(!isLogin); setError(''); setErrorCode(''); setIsPendingApproval(false); setIsRejected(false); }}
                className="ml-2 text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
              >
                {isLogin ? "Sign up" : "Log in"}
              </button>
            </p>
          </div>

          <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-3.5 w-5 h-5 text-gray-400 dark:text-gray-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl px-12 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder-gray-400 dark:placeholder-gray-600"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-5 h-5 text-gray-400 dark:text-gray-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl px-12 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder-gray-400 dark:placeholder-gray-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-5 h-5 text-gray-400 dark:text-gray-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl px-12 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder-gray-400 dark:placeholder-gray-600"
                />
              </div>
            </div>

            {!isLogin && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">I am a...</label>
                  <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setRole('member')}
                        className={`p-3 rounded-xl border text-sm font-medium transition-all ${role === 'member' ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-500 text-indigo-700 dark:text-indigo-300' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}
                      >
                        Team Member
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('admin')}
                        className={`p-3 rounded-xl border text-sm font-medium transition-all ${role === 'admin' ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-500 text-indigo-700 dark:text-indigo-300' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}
                      >
                        Admin / HR
                      </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      {role === 'admin' ? "Create Group ID" : "Enter Group ID to Join"}
                  </label>
                  <div className="relative">
                    <Users className="absolute left-4 top-3.5 w-5 h-5 text-gray-400 dark:text-gray-500" />
                    <input
                      type="text"
                      required
                      value={groupCode}
                      onChange={(e) => setGroupCode(e.target.value.replace(/\s/g, '').toUpperCase())}
                      placeholder={role === 'admin' ? "e.g. MARKETING-TEAM" : "e.g. TEAM-CODE"}
                      className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl px-12 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all uppercase placeholder-gray-400 dark:placeholder-gray-600"
                    />
                  </div>
                </div>
              </>
            )}

            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm rounded-lg flex items-start gap-2">
                 <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                 <div className="flex-1">
                   <p>{error}</p>
                   {/* Special Action for Group Conflict */}
                   {errorCode === 'GROUP_EXISTS' && (
                     <div className="mt-3 bg-white dark:bg-gray-800 p-3 rounded-lg border border-red-100 dark:border-red-900/50 shadow-sm">
                       <p className="text-xs text-gray-600 dark:text-gray-300 mb-2 font-medium">Do you want to join this existing group as an Admin?</p>
                       <button 
                         type="button"
                         onClick={handleRequestAccess}
                         disabled={loading}
                         className="w-full text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md transition-colors flex items-center justify-center gap-2 font-bold shadow-sm"
                       >
                         {loading ? <Loader2 className="w-3 h-3 animate-spin"/> : <Send className="w-3 h-3" />}
                         Request Access
                       </button>
                     </div>
                   )}
                 </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 mt-4 shadow-lg shadow-indigo-200 dark:shadow-none"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  {isLogin ? "Sign In" : "Create Account"} <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

 export default AuthPage;
