import React, { useState } from 'react';
import { UserProfile } from '../types';
import { auth } from '../services/firebase';
import { 
  Bell, 
  Moon, 
  Sun, 
  Lock, 
  Shield, 
  HelpCircle, 
  ChevronRight, 
  Smartphone, 
  Mail, 
  CheckCircle, 
  Loader2,
  AlertTriangle
} from 'lucide-react';

interface SettingsProps {
  user: UserProfile;
  isDarkMode: boolean;
  toggleTheme: () => void;
  onLogout: () => void;
}

const Settings: React.FC<SettingsProps> = ({ user, isDarkMode, toggleTheme, onLogout }) => {
  const [activeSection, setActiveSection] = useState<'general' | 'security'>('general');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  // Toggle States (Mock functionality for UI demo)
  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    marketing: false
  });

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (newPassword.length < 6) {
        setMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
        setLoading(false);
        return;
    }

    if (newPassword !== confirmPassword) {
        setMessage({ type: 'error', text: 'Passwords do not match.' });
        setLoading(false);
        return;
    }

    try {
        if (auth.currentUser) {
            await auth.currentUser.updatePassword(newPassword);
            setMessage({ type: 'success', text: 'Password updated successfully!' });
            setNewPassword('');
            setConfirmPassword('');
        }
    } catch (error: any) {
        console.error(error);
        if (error.code === 'auth/requires-recent-login') {
             setMessage({ type: 'error', text: 'For security, please sign out and sign in again to change your password.' });
        } else {
             setMessage({ type: 'error', text: 'Failed to update password. Please try again.' });
        }
    } finally {
        setLoading(false);
    }
  };

  const Toggle = ({ checked, onChange }: { checked: boolean, onChange: () => void }) => (
    <button 
        onClick={onChange}
        className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none ${checked ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-slate-700'}`}
    >
        <div 
            className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ease-in-out ${checked ? 'translate-x-6' : 'translate-x-0'}`}
        />
    </button>
  );

  return (
    <div className="max-w-4xl mx-auto pb-20 animate-fade-in space-y-6">
      
      <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage your account preferences</p>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Settings Sidebar */}
          <div className="lg:col-span-1 space-y-2">
              <button 
                onClick={() => setActiveSection('general')}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all ${activeSection === 'general' ? 'bg-white dark:bg-slate-800 shadow-sm border-l-4 border-indigo-600' : 'hover:bg-gray-50 dark:hover:bg-slate-800/50 text-gray-500'}`}
              >
                  <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${activeSection === 'general' ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600' : 'bg-gray-100 dark:bg-slate-700 text-gray-500'}`}>
                        <Bell className="w-5 h-5" />
                      </div>
                      <span className={`font-semibold ${activeSection === 'general' ? 'text-gray-900 dark:text-white' : ''}`}>General</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>

              <button 
                onClick={() => setActiveSection('security')}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all ${activeSection === 'security' ? 'bg-white dark:bg-slate-800 shadow-sm border-l-4 border-indigo-600' : 'hover:bg-gray-50 dark:hover:bg-slate-800/50 text-gray-500'}`}
              >
                  <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${activeSection === 'security' ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600' : 'bg-gray-100 dark:bg-slate-700 text-gray-500'}`}>
                        <Lock className="w-5 h-5" />
                      </div>
                      <span className={`font-semibold ${activeSection === 'security' ? 'text-gray-900 dark:text-white' : ''}`}>Security</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-6">
              
              {/* Notifications & Appearance */}
              {activeSection === 'general' && (
                  <div className="space-y-6 animate-fade-in">
                      {/* Appearance Card */}
                      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Appearance</h2>
                          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-900/50 rounded-2xl">
                              <div className="flex items-center gap-3">
                                  {isDarkMode ? <Moon className="w-5 h-5 text-indigo-500" /> : <Sun className="w-5 h-5 text-amber-500" />}
                                  <div>
                                      <p className="font-semibold text-gray-900 dark:text-white">Dark Mode</p>
                                      <p className="text-xs text-gray-500">Easier on the eyes in low light</p>
                                  </div>
                              </div>
                              <Toggle checked={isDarkMode} onChange={toggleTheme} />
                          </div>
                      </div>

                      {/* Notifications Card */}
                      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Notifications</h2>
                          <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                      <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-full text-blue-600">
                                          <Mail className="w-4 h-4" />
                                      </div>
                                      <span className="font-medium text-gray-700 dark:text-gray-200">Email Notifications</span>
                                  </div>
                                  <Toggle checked={notifications.email} onChange={() => setNotifications({...notifications, email: !notifications.email})} />
                              </div>
                              <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                      <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-full text-purple-600">
                                          <Smartphone className="w-4 h-4" />
                                      </div>
                                      <span className="font-medium text-gray-700 dark:text-gray-200">Push Notifications</span>
                                  </div>
                                  <Toggle checked={notifications.push} onChange={() => setNotifications({...notifications, push: !notifications.push})} />
                              </div>
                          </div>
                      </div>

                      {/* Support Card */}
                      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Support</h2>
                          <a href="mailto:support@lms.com" className="flex items-center justify-between p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl group cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors">
                              <div className="flex items-center gap-3">
                                  <HelpCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                                  <div>
                                      <p className="font-semibold text-gray-900 dark:text-white">Contact Support</p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400">Need help? Get in touch with us.</p>
                                  </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
                          </a>
                      </div>
                  </div>
              )}

              {/* Security & Data */}
              {activeSection === 'security' && (
                  <div className="space-y-6 animate-fade-in">
                       {/* Change Password */}
                      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700">
                          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                              <Shield className="w-5 h-5 text-green-500" /> Change Password
                          </h2>
                          
                          {message && (
                            <div className={`p-3 rounded-xl mb-4 text-sm font-medium flex items-center ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                {message.type === 'success' ? <CheckCircle className="w-4 h-4 mr-2"/> : <AlertTriangle className="w-4 h-4 mr-2"/>}
                                {message.text}
                            </div>
                          )}

                          <form onSubmit={handlePasswordChange} className="space-y-4">
                              <div>
                                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">New Password</label>
                                  <input 
                                    type="password" 
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900 dark:text-white"
                                    placeholder="Minimum 6 characters"
                                  />
                              </div>
                              <div>
                                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Confirm Password</label>
                                  <input 
                                    type="password" 
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900 dark:text-white"
                                    placeholder="Re-enter password"
                                  />
                              </div>
                              <button 
                                type="submit" 
                                disabled={loading || !newPassword}
                                className="w-full bg-gray-900 dark:bg-indigo-600 text-white font-bold py-3 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center"
                              >
                                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Update Password'}
                              </button>
                          </form>
                      </div>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default Settings;