import React, { useState, useEffect } from 'react';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import { auth } from '../services/firebase';
import { Loader2, Mail, Lock, User, Chrome, ArrowRight, Eye, EyeOff, Check, ChevronLeft, Sparkles, GraduationCap } from 'lucide-react';

interface AuthProps {
  onLogin: () => void;
}

type AuthView = 'login' | 'signup' | 'forgot';

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [animateKey, setAnimateKey] = useState(0);

  // Load saved email if 'Remember Me' was used previously
  useEffect(() => {
    const savedEmail = localStorage.getItem('lms_remembered_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  // Trigger animation on view change
  useEffect(() => {
    setAnimateKey(prev => prev + 1);
    setError(null);
    setSuccessMessage(null);
  }, [view]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      if (view === 'login') {
        // Set persistence
        await auth.setPersistence(rememberMe ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION);
        
        // Handle Email Pre-fill storage
        if (rememberMe) {
          localStorage.setItem('lms_remembered_email', email);
        } else {
          localStorage.removeItem('lms_remembered_email');
        }

        await auth.signInWithEmailAndPassword(email, password);
        onLogin();
      } else if (view === 'signup') {
        // Default to local persistence for new signups
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
        
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        
        // Critical: Await profile update before triggering login flow to prevent race condition
        // where user appears as "Student" instead of their name initially
        if (name && userCredential.user) {
            await userCredential.user.updateProfile({ displayName: name });
            // Force reload user to ensure display name is propogated
            await userCredential.user.reload();
        }
        onLogin();
      } else if (view === 'forgot') {
        await auth.sendPasswordResetEmail(email);
        setSuccessMessage('Password reset link sent to your email.');
        setLoading(false);
        return;
      }
    } catch (err: any) {
      let msg = 'An error occurred';
      if (err.code === 'auth/invalid-credential') msg = 'Invalid email or password.';
      if (err.code === 'auth/email-already-in-use') msg = 'Email is already registered.';
      if (err.code === 'auth/weak-password') msg = 'Password should be at least 6 characters.';
      if (err.code === 'auth/user-not-found') msg = 'No account found with this email.';
      setError(msg);
    } finally {
      if (view !== 'forgot' || error) setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
        await auth.signInWithPopup(provider);
        onLogin();
    } catch (err: any) {
        setError(err.message || 'Google sign in failed');
    } finally {
        setLoading(false);
    }
  };

  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  const renderIllustration = () => {
      return (
        <div className="flex justify-center mb-6 relative animate-float">
            <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full transform scale-75"></div>
            <div className="relative z-10 w-32 h-32 md:w-40 md:h-40 drop-shadow-2xl">
                {view === 'login' && (
                    <svg viewBox="0 0 200 200" className="w-full h-full text-indigo-600 dark:text-indigo-400" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="100" cy="100" r="80" fill="url(#grad1)" className="animate-pulse-slow"/>
                        <defs>
                            <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" style={{stopColor:'#EEF2FF', stopOpacity:1}} />
                                <stop offset="100%" style={{stopColor:'#E0E7FF', stopOpacity:1}} />
                            </linearGradient>
                        </defs>
                        <path d="M60 140C60 140 70 110 100 110C130 110 140 140 140 140" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/>
                        <circle cx="100" cy="80" r="25" fill="currentColor"/>
                        <rect x="130" y="60" width="40" height="60" rx="4" fill="#6366F1" transform="rotate(15 150 90)"/>
                    </svg>
                )}
                {view === 'signup' && (
                    <svg viewBox="0 0 200 200" className="w-full h-full text-indigo-600 dark:text-indigo-400" fill="none" xmlns="http://www.w3.org/2000/svg">
                         <circle cx="100" cy="100" r="80" fill="url(#grad2)"/>
                         <defs>
                            <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" style={{stopColor:'#F5F3FF', stopOpacity:1}} />
                                <stop offset="100%" style={{stopColor:'#EDE9FE', stopOpacity:1}} />
                            </linearGradient>
                        </defs>
                         <rect x="60" y="60" width="80" height="100" rx="8" fill="white" stroke="currentColor" strokeWidth="4" className="drop-shadow-md"/>
                         <path d="M80 90H120M80 110H120M80 130H100" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round"/>
                         <circle cx="130" cy="130" r="20" fill="#818CF8"/>
                         <path d="M122 130L128 136L138 124" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                )}
                {view === 'forgot' && (
                    <svg viewBox="0 0 200 200" className="w-full h-full text-indigo-600 dark:text-indigo-400" fill="none" xmlns="http://www.w3.org/2000/svg">
                         <circle cx="100" cy="100" r="80" fill="url(#grad3)"/>
                         <defs>
                            <linearGradient id="grad3" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" style={{stopColor:'#FEF2F2', stopOpacity:1}} />
                                <stop offset="100%" style={{stopColor:'#FEE2E2', stopOpacity:1}} />
                            </linearGradient>
                        </defs>
                         <path d="M50 100L80 130L150 60" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 10"/>
                         <rect x="70" y="80" width="60" height="40" rx="4" fill="white" stroke="currentColor" strokeWidth="4" className="drop-shadow-md"/>
                         <path d="M80 100L100 110L120 100" stroke="currentColor" strokeWidth="2"/>
                         <circle cx="140" cy="140" r="15" fill="#F87171"/>
                         <path d="M140 135V140M140 145V145.01" stroke="white" strokeWidth="3" strokeLinecap="round"/>
                    </svg>
                )}
            </div>
        </div>
      );
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-900 flex items-center justify-center p-4 font-sans relative overflow-hidden transition-colors duration-300">
      {/* Custom Styles for this component */}
      <style>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
        @keyframes pulse-slow {
           0%, 100% { opacity: 1; }
           50% { opacity: 0.8; }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        .animate-pulse-slow {
           animation: pulse-slow 4s ease-in-out infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        .glass-card {
           background: rgba(255, 255, 255, 0.75);
           backdrop-filter: blur(20px);
           -webkit-backdrop-filter: blur(20px);
           border: 1px solid rgba(255, 255, 255, 0.5);
        }
        .dark .glass-card {
           background: rgba(30, 41, 59, 0.7);
           border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .input-group:focus-within .input-icon {
            color: #4f46e5;
            transform: scale(1.1);
        }
        .dark .input-group:focus-within .input-icon {
            color: #818cf8;
        }
        /* Hide browser default password reveal button */
        input::-ms-reveal,
        input::-ms-clear {
            display: none;
        }
      `}</style>

      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 via-purple-50 to-blue-50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20 z-0"></div>
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-200 dark:bg-purple-900/20 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-40 animate-blob z-0"></div>
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-200 dark:bg-blue-900/20 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-40 animate-blob animation-delay-2000 z-0"></div>
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-pink-200 dark:bg-pink-900/20 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-40 animate-blob animation-delay-4000 z-0"></div>

      <div className="w-full max-w-md glass-card rounded-[2.5rem] shadow-[0_8px_32px_rgba(31,38,135,0.15)] p-8 md:p-12 relative z-10 transition-all duration-300">
        
        {view === 'forgot' && (
             <button 
                type="button"
                onClick={() => setView('login')} 
                className="absolute top-6 left-6 z-50 p-2 rounded-full hover:bg-white/50 dark:hover:bg-slate-700/50 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                title="Back to Login"
             >
                 <ChevronLeft className="w-6 h-6" />
             </button>
        )}

        {/* Animated Content Wrapper */}
        <div key={animateKey} className="animate-fade-in">
            {renderIllustration()}

            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-2 tracking-tight">
                    {view === 'login' && 'Welcome Back'}
                    {view === 'signup' && 'Start Your Journey'}
                    {view === 'forgot' && 'Reset Password'}
                </h2>
                <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">
                    {view === 'login' && 'Enter your details to access your dashboard'}
                    {view === 'signup' && 'Create your student account in seconds'}
                    {view === 'forgot' && 'We will send you a reset link'}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                {view === 'signup' && (
                <div className="relative group input-group">
                    <User className="absolute left-4 top-4 h-5 w-5 text-gray-400 transition-all duration-300 input-icon" />
                    <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white/50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-600 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-400 dark:focus:border-indigo-500 rounded-2xl focus:ring-4 focus:ring-indigo-100/50 dark:focus:ring-indigo-900/30 outline-none transition-all font-medium placeholder:text-gray-400 text-gray-800 dark:text-gray-100"
                    placeholder="Full Name"
                    required
                    />
                </div>
                )}

                <div className="relative group input-group">
                <Mail className="absolute left-4 top-4 h-5 w-5 text-gray-400 transition-all duration-300 input-icon" />
                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white/50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-600 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-400 dark:focus:border-indigo-500 rounded-2xl focus:ring-4 focus:ring-indigo-100/50 dark:focus:ring-indigo-900/30 outline-none transition-all font-medium placeholder:text-gray-400 text-gray-800 dark:text-gray-100"
                    placeholder="Email Address"
                    required
                />
                </div>

                {view !== 'forgot' && (
                    <div className="relative group input-group">
                        <Lock className="absolute left-4 top-4 h-5 w-5 text-gray-400 transition-all duration-300 input-icon" />
                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-12 pr-12 py-4 bg-white/50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-600 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-400 dark:focus:border-indigo-500 rounded-2xl focus:ring-4 focus:ring-indigo-100/50 dark:focus:ring-indigo-900/30 outline-none transition-all font-medium placeholder:text-gray-400 text-gray-800 dark:text-gray-100"
                            placeholder="Password"
                            required
                            minLength={6}
                        />
                        <button
                            type="button"
                            onClick={togglePasswordVisibility}
                            className="absolute right-4 top-4 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 focus:outline-none transition-colors"
                        >
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                )}

                {view === 'login' && (
                    <div className="flex justify-between items-center text-sm">
                        <label className="flex items-center text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                            <input 
                                type="checkbox" 
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                className="mr-2 w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer" 
                            />
                            Remember me
                        </label>
                        <button 
                            type="button" 
                            onClick={() => setView('forgot')}
                            className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:underline"
                        >
                            Forgot Password?
                        </button>
                    </div>
                )}

                {view === 'signup' && (
                    <div className="flex items-start">
                        <div className="flex items-center h-5">
                            <input id="terms" type="checkbox" required className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                        </div>
                        <label htmlFor="terms" className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                            I agree to the <a href="#" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Terms of Service</a> and <a href="#" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Privacy Policy</a>
                        </label>
                    </div>
                )}

                {error && (
                <div className="p-4 bg-red-50/80 dark:bg-red-900/30 backdrop-blur-sm text-red-600 dark:text-red-400 text-xs font-semibold rounded-xl border border-red-100 dark:border-red-900/50 flex items-center animate-fade-in shadow-sm">
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full mr-2 flex-shrink-0"></div>
                    {error}
                </div>
                )}

                {successMessage && (
                <div className="p-4 bg-green-50/80 dark:bg-green-900/30 backdrop-blur-sm text-green-700 dark:text-green-300 text-xs font-semibold rounded-xl border border-green-200 dark:border-green-900/50 flex items-center animate-fade-in shadow-sm">
                    <Check className="w-4 h-4 mr-2" />
                    {successMessage}
                </div>
                )}

                <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all duration-300 transform hover:-translate-y-1 active:scale-[0.98] flex items-center justify-center group"
                >
                {loading ? <Loader2 className="animate-spin h-5 w-5" /> : (
                    <>
                        <span className="text-base">
                            {view === 'login' && 'Sign In'}
                            {view === 'signup' && 'Create Account'}
                            {view === 'forgot' && 'Send Reset Link'}
                        </span>
                        {view !== 'forgot' && <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />}
                    </>
                )}
                </button>
            </form>

            {view !== 'forgot' && (
                <>
                    <div className="relative flex py-6 items-center">
                        <div className="flex-grow border-t border-gray-300/50 dark:border-slate-600"></div>
                        <span className="flex-shrink-0 mx-4 text-gray-400 text-xs font-bold uppercase tracking-wider">Or continue with</span>
                        <div className="flex-grow border-t border-gray-300/50 dark:border-slate-600"></div>
                    </div>

                    <button
                        onClick={handleGoogleLogin}
                        type="button"
                        className="w-full flex items-center justify-center gap-2 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 font-bold py-3.5 px-4 rounded-2xl transition-all duration-200 hover:shadow-md"
                    >
                        <Chrome className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        <span className="text-sm">Sign in with Google</span>
                    </button>

                    <div className="mt-8 text-center">
                        <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">
                            {view === 'login' ? "New to the platform? " : "Already have an account? "}
                            <button
                                onClick={() => setView(view === 'login' ? 'signup' : 'login')}
                                className="text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-700 hover:underline transition-colors"
                            >
                                {view === 'login' ? 'Create Account' : 'Sign In'}
                            </button>
                        </p>
                    </div>
                </>
            )}
        </div>
        
        {/* Decorative elements inside card */}
        <div className="absolute -top-4 -right-4 bg-white dark:bg-slate-800 p-3 rounded-2xl shadow-lg border border-gray-100 dark:border-slate-700 hidden md:block animate-float animation-delay-2000">
           <Sparkles className="w-6 h-6 text-yellow-500 fill-yellow-500" />
        </div>
        <div className="absolute -bottom-4 -left-4 bg-indigo-600 p-3 rounded-2xl shadow-lg hidden md:block animate-float">
           <GraduationCap className="w-6 h-6 text-white" />
        </div>
      </div>
      
    </div>
  );
};

export default Auth;