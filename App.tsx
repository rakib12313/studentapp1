import React, { useState, useEffect, useMemo } from 'react';
import { collection, doc, getDoc, setDoc, query, where, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, onValue, onDisconnect, set, serverTimestamp as rtdbServerTimestamp } from 'firebase/database';
import { auth, db, rtdb } from './services/firebase';
import { UserProfile, Notice, AppView, ExamResult, Exam, Resource } from './types';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import ExamCenter from './components/ExamCenter';
import ResourceLibrary from './components/ResourceLibrary';
import Profile from './components/Profile';
import ExamResults from './components/ExamResults';
import ResultsHistory from './components/ResultsHistory';
import Settings from './components/Settings';
import Support from './components/Support';
import { LayoutDashboard, FileText, BookOpen, UserCircle, LogOut, Trophy, Moon, Sun, Loader2, Search, Bell, Menu, X, Settings as SettingsIcon, ChevronRight, User, Github, Linkedin, Globe, Twitter, Maximize2, LifeBuoy } from 'lucide-react';

// --- Helper Components (Moved outside for performance) ---

const SocialLink = ({ href, icon: Icon }: { href: string; icon: any }) => (
    href ? (
      <a 
        href={href} 
        target="_blank" 
        rel="noreferrer" 
        className="p-2 bg-gray-100 dark:bg-slate-700 rounded-full text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all duration-300 hover:scale-110"
      >
          <Icon className="w-4 h-4" />
      </a>
    ) : null
);

const CreditCard = ({ title, data, onViewImage }: { title: string, data: any, onViewImage: (url: string) => void }) => (
    <div className="bg-gray-50 dark:bg-slate-900/50 rounded-2xl p-6 flex flex-col items-center text-center border border-gray-100 dark:border-slate-700/50 hover:shadow-md transition-all duration-300 group/card">
      <div className="relative group/image">
          <div className="w-24 h-24 rounded-full bg-white dark:bg-slate-800 shadow-sm mb-4 overflow-hidden flex items-center justify-center border-4 border-white dark:border-slate-700 cursor-pointer" onClick={() => data?.image && onViewImage(data.image)}>
              {data?.image ? (
                  <img src={data.image} alt={title} className="w-full h-full object-cover transition-transform duration-500 group-hover/image:scale-110" />
              ) : (
                  <User className="w-10 h-10 text-gray-300 dark:text-slate-600" />
              )}
          </div>
          {data?.image && (
              <button 
                  onClick={(e) => { e.stopPropagation(); onViewImage(data.image); }}
                  className="absolute bottom-4 right-0 p-1.5 bg-indigo-600 text-white rounded-full shadow-md hover:bg-indigo-700 transition-all opacity-0 group-hover/card:opacity-100 translate-y-2 group-hover/card:translate-y-0 duration-200 z-10"
                  title="View Image"
              >
                  <Maximize2 className="w-3 h-3" />
              </button>
          )}
      </div>
      
      <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mb-1">{title}</span>
      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{data?.name || 'Not Set'}</h3>
      {data?.role && <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-3 bg-white dark:bg-slate-800 px-3 py-1 rounded-full border border-gray-100 dark:border-slate-700">{data.role}</span>}
      
      {data?.bio && <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 line-clamp-3 px-2">{data.bio}</p>}

      <div className="flex gap-2 mt-auto">
          <SocialLink href={data?.socials?.github} icon={Github} />
          <SocialLink href={data?.socials?.linkedin} icon={Linkedin} />
          <SocialLink href={data?.socials?.twitter} icon={Twitter} />
          <SocialLink href={data?.socials?.website} icon={Globe} />
      </div>
    </div>
);

function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Global Search State
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  
  // Real Data State
  const [notices, setNotices] = useState<Notice[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [examHistory, setExamHistory] = useState<ExamResult[]>([]);
  const [lastExamResult, setLastExamResult] = useState<ExamResult | null>(null);
  
  // State for Quick Start functionality
  const [quickStartExamId, setQuickStartExamId] = useState<string | null>(null);

  // State for Logout Confirmation Modal
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // App Credits State
  const [showCredits, setShowCredits] = useState(false);
  const [credits, setCredits] = useState<any>(null);
  const [viewingCreditImage, setViewingCreditImage] = useState<string | null>(null);

  // Initialize Theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('lms_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Fetch Credits
  useEffect(() => {
      if (!user) return; // Wait for authentication

      const unsub = onSnapshot(doc(db, 'settings', 'credits'), (snapshot) => {
          if (snapshot.exists()) {
              setCredits(snapshot.data());
          } else {
              setCredits(null);
          }
      }, (error) => {
          if (error.code !== 'permission-denied') {
              console.error("Error fetching credits:", error);
          }
      });
      return () => unsub();
  }, [user]);

  // Heartbeat Effect: Update lastLogin every 60 seconds
  useEffect(() => {
    if (!user?.uid) return;
    const interval = setInterval(() => {
        updateDoc(doc(db, 'users', user.uid), {
            lastLogin: new Date().toISOString()
        }).catch(e => console.error("Heartbeat fail", e));
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, [user?.uid]);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('lms_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('lms_theme', 'light');
    }
  };

  // Auth, Profile, & Presence Management
  useEffect(() => {
    let unsubscribeUserDoc: (() => void) | undefined;
    let unsubscribeRTDB: (() => void) | undefined;

    // Use namespaced auth onAuthStateChanged
    const unsubscribeAuth = auth.onAuthStateChanged(async (firebaseUser) => {
      // Cleanup previous listeners immediately when auth state changes
      if (unsubscribeUserDoc) {
          unsubscribeUserDoc();
          unsubscribeUserDoc = undefined;
      }
      if (unsubscribeRTDB) {
          unsubscribeRTDB();
          unsubscribeRTDB = undefined;
      }

      if (firebaseUser) {
        setAuthLoading(true);
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          
          // 1. Presence System
          const userStatusDatabaseRef = ref(rtdb, '/status/' + firebaseUser.uid);
          const isOfflineForDatabase = {
              state: 'offline',
              last_changed: rtdbServerTimestamp(),
          };
          const isOnlineForDatabase = {
              state: 'online',
              last_changed: rtdbServerTimestamp(),
          };

          // Monitor connection state
          const connectedRef = ref(rtdb, '.info/connected');
          unsubscribeRTDB = onValue(connectedRef, (snapshot) => {
              if (snapshot.val() === false) {
                  return;
              };

              // If we are connected, set up the disconnect hook
              onDisconnect(userStatusDatabaseRef).set(isOfflineForDatabase).then(() => {
                  set(userStatusDatabaseRef, isOnlineForDatabase);
                  
                  // Optional: Mirror to Firestore
                  updateDoc(userDocRef, { 
                      isOnline: true,
                      lastSeen: serverTimestamp()
                  }).catch(e => console.log("Firestore presence sync skipped"));
              });
          });


          // 2. Fetch/Create User Profile
          unsubscribeUserDoc = onSnapshot(userDocRef, async (docSnap) => {
             if (docSnap.exists()) {
                const userData = docSnap.data() as UserProfile;
                
                // --- Ban Check ---
                if (userData.status === 'suspended') {
                    await auth.signOut();
                    alert("Your account has been suspended. Please contact the administrator.");
                    setUser(null);
                    return;
                }
                
                if (!userData.joinedAt && firebaseUser.metadata.creationTime) {
                    await updateDoc(userDocRef, { joinedAt: firebaseUser.metadata.creationTime });
                    userData.joinedAt = firebaseUser.metadata.creationTime;
                }
                setUser(userData);
             } else {
                // Create new user profile
                const creationTime = firebaseUser.metadata.creationTime || new Date().toISOString();
                const newUser: UserProfile = {
                  uid: firebaseUser.uid,
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName,
                  phoneNumber: firebaseUser.phoneNumber,
                  photoURL: firebaseUser.photoURL,
                  role: 'student',
                  status: 'active', // Default status
                  joinedAt: creationTime,
                  isOnline: true,
                  badges: ['Rookie'],
                  stats: {
                    examsTaken: 0,
                    averageScore: 0,
                    resourcesViewed: 0
                  }
                };
                await setDoc(userDocRef, newUser);
                setUser(newUser);
             }
          }, (error) => {
              if (error.code !== 'permission-denied') {
                  console.error("User profile sync error:", error);
              }
          });

        } catch (error) {
          console.error("Error handling auth state:", error);
        }
      } else {
        // User logged out
        setUser(null);
        setExamHistory([]);
      }
      setAuthLoading(false);
    });

    return () => {
        unsubscribeAuth();
        if (unsubscribeUserDoc) unsubscribeUserDoc();
        if (unsubscribeRTDB) unsubscribeRTDB();
    };
  }, []);

  // Real-time Data Listeners
  useEffect(() => {
    if (!user?.uid) return;

    setDataLoading(true);

    const unsubNotices = onSnapshot(collection(db, 'notices'), (snapshot) => {
        const fetchedNotices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notice));
        setNotices(fetchedNotices);
    }, (error) => console.error("Error listening to notices:", error));

    const unsubExams = onSnapshot(collection(db, 'exams'), (snapshot) => {
        const fetchedExams = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Exam));
        setExams(fetchedExams);
    }, (error) => console.error("Error listening to exams:", error));

    const unsubResources = onSnapshot(collection(db, 'resources'), (snapshot) => {
        const fetchedResources = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resource));
        setResources(fetchedResources);
    }, (error) => console.error("Error listening to resources:", error));

    // Query using studentId to match Firestore Rules
    const q = query(collection(db, 'results'), where('studentId', '==', user.uid));
    const unsubHistory = onSnapshot(q, (snapshot) => {
        const fetchedHistory = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ExamResult));
        fetchedHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setExamHistory(fetchedHistory);
        setDataLoading(false); 
    }, (error) => {
        console.error("Error listening to history:", error);
        setDataLoading(false);
    });

    return () => {
        unsubNotices();
        unsubExams();
        unsubResources();
        unsubHistory();
    };
  }, [user?.uid]); 

  // Gamification Logic - FIXED to prevent loops
  useEffect(() => {
    // Only proceed if we have a user and history
    if (!user || !user.stats || examHistory.length === 0) return;

    let newBadges = [...(user.badges || [])];
    let hasChanges = false;

    if (examHistory.length >= 5 && !newBadges.includes('Survivor')) {
        newBadges.push('Survivor');
        hasChanges = true;
    }

    if (examHistory.length >= 10 && !newBadges.includes('Scholar')) {
        newBadges.push('Scholar');
        hasChanges = true;
    }

    if (examHistory.length >= 3) {
        const totalScore = examHistory.reduce((acc, curr) => acc + curr.percentage, 0);
        const avg = Math.round(totalScore / examHistory.length);
        if (avg > 80 && !newBadges.includes('Sniper')) {
            newBadges.push('Sniper');
            hasChanges = true;
        }
    }

    if (lastExamResult && lastExamResult.percentage >= 95 && !newBadges.includes('Mastermind')) {
             newBadges.push('Mastermind');
             hasChanges = true;
    }

    if (user.stats.resourcesViewed >= 5 && !newBadges.includes('Bookworm')) {
        newBadges.push('Bookworm');
        hasChanges = true;
    }

    const examsTaken = examHistory.length;
    const averageScore = examsTaken > 0 
        ? Math.round(examHistory.reduce((acc, curr) => acc + curr.percentage, 0) / examsTaken)
        : 0;

    // Check if anything actually needs updating in the DB
    if (user.stats.examsTaken !== examsTaken || user.stats.averageScore !== averageScore || hasChanges) {
         
         // IMPORTANT: We do NOT call setUser here. 
         // We update Firestore, and let the onSnapshot listener in the other useEffect update the local state.
         // This prevents the infinite loop of: Local Update -> Render -> Effect -> Local Update
         
         updateDoc(doc(db, 'users', user.uid), {
             badges: newBadges,
             'stats.examsTaken': examsTaken,
             'stats.averageScore': averageScore
         }).catch(err => console.error("Failed to sync user stats", err));
    }
  }, [
      // Only run when these specific values change, not the whole 'user' object
      examHistory, 
      lastExamResult, 
      user?.stats?.resourcesViewed, 
      user?.badges,
      user?.stats?.examsTaken,
      user?.stats?.averageScore,
      user?.uid
  ]);

  const handleLogoutRequest = () => {
    setIsSidebarOpen(false); // Close sidebar on mobile if open
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    if (auth.currentUser) {
        const userStatusDatabaseRef = ref(rtdb, '/status/' + auth.currentUser.uid);
        const userDocRef = doc(db, 'users', auth.currentUser.uid);
        set(userStatusDatabaseRef, { state: 'offline', last_changed: rtdbServerTimestamp() });
        updateDoc(userDocRef, { isOnline: false, lastSeen: serverTimestamp() }).catch(console.error);
    }
    
    // Use namespaced signOut
    await auth.signOut();
    setShowLogoutConfirm(false);
    setCurrentView(AppView.DASHBOARD);
  };

  const handleExamComplete = async (result: ExamResult) => {
    try {
        const resultWithUser = { 
            ...result, 
            studentId: user?.uid,
            // Fallback to email prefix if displayName is missing so Admin app has something to show
            studentName: user?.displayName || user?.email?.split('@')[0] || 'Unknown Student',
            studentEmail: user?.email || undefined
        };
        await setDoc(doc(db, 'results', result.id), resultWithUser);
        
        setLastExamResult(resultWithUser);
        setCurrentView(AppView.RESULTS);
    } catch (e) {
        console.error("Error saving exam result:", e);
        setLastExamResult(result);
        setCurrentView(AppView.RESULTS);
    }
  };

  const handleProfileUpdate = () => {
  };

  const handleResourceViewed = () => {
      if(!user) return;
      const newCount = user.stats.resourcesViewed + 1;
      setDoc(doc(db, 'users', user.uid), { stats: { ...user.stats, resourcesViewed: newCount } }, { merge: true });
  };

  const handleQuickStart = (examId: string) => {
    setQuickStartExamId(examId);
    setCurrentView(AppView.EXAM_CENTER);
  };

  const filteredExams = useMemo(() => {
    if (!globalSearchTerm) return exams;
    const lower = globalSearchTerm.toLowerCase();
    return exams.filter(e => e.title.toLowerCase().includes(lower) || e.description.toLowerCase().includes(lower));
  }, [exams, globalSearchTerm]);

  const filteredNotices = useMemo(() => {
    if (!globalSearchTerm) return notices;
    const lower = globalSearchTerm.toLowerCase();
    return notices.filter(n => n.title.toLowerCase().includes(lower) || n.content.toLowerCase().includes(lower));
  }, [notices, globalSearchTerm]);

  const filteredHistory = useMemo(() => {
    if (!globalSearchTerm) return examHistory;
    const lower = globalSearchTerm.toLowerCase();
    return examHistory.filter(h => h.examTitle.toLowerCase().includes(lower));
  }, [examHistory, globalSearchTerm]);

  if (authLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
        <Loader2 className="animate-spin h-10 w-10 text-indigo-600" />
      </div>
    );
  }

  if (!user) {
    return <Auth onLogin={() => {}} />;
  }

  // Updated to support automatic closing of drawer on selection
  const SidebarItem = ({ view, icon: Icon, label }: { view: AppView; icon: any; label: string }) => (
    <button
      onClick={() => {
          setCurrentView(view);
          setIsSidebarOpen(false);
      }}
      className={`w-full flex items-center space-x-3 px-6 py-4 transition-all duration-200 group rounded-xl my-1 ${
        currentView === view 
          ? 'bg-red-600 text-white shadow-lg shadow-red-500/20' 
          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-gray-200'
      }`}
    >
      <Icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${currentView === view ? 'text-white' : ''}`} />
      <span className="font-medium">{label}</span>
      {currentView === view && <ChevronRight className="w-4 h-4 ml-auto text-white/80" />}
    </button>
  );

  const DesktopSidebarItem = ({ view, icon: Icon, label }: { view: AppView; icon: any; label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`w-full flex items-center space-x-3 px-6 py-4 transition-all duration-200 group ${
        currentView === view 
          ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border-r-4 border-indigo-600 dark:border-indigo-400' 
          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-gray-200'
      }`}
    >
      <Icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${currentView === view ? 'fill-current' : ''}`} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const BottomNavItem = ({ view, icon: Icon, label }: { view: AppView; icon: any; label: string }) => {
    const isActive = currentView === view;
    return (
        <button
        onClick={() => setCurrentView(view)}
        className="flex flex-col items-center justify-center relative w-full h-full group touch-manipulation"
        >
        <div className={`absolute -top-1 w-8 h-8 rounded-full blur-md transition-opacity duration-300 ${isActive ? 'bg-indigo-500/20 dark:bg-blue-500/30 opacity-100' : 'opacity-0'}`}></div>
        <Icon 
            className={`w-6 h-6 mb-1 transition-all duration-300 z-10 ${
                isActive 
                ? 'text-indigo-600 dark:text-blue-400 scale-110 drop-shadow-sm' 
                : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300'
            }`} 
            strokeWidth={isActive ? 2.5 : 2}
        />
        <span className={`text-[10px] font-medium transition-colors z-10 ${
            isActive 
            ? 'text-indigo-600 dark:text-blue-400' 
            : 'text-gray-500 dark:text-gray-500'
        }`}>{label}</span>
        </button>
    );
  };

  return (
    <div className="flex h-[100dvh] bg-gray-50 dark:bg-slate-900 font-sans text-gray-900 dark:text-gray-100 overflow-hidden transition-colors duration-200">
      
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 bg-white dark:bg-slate-800 shadow-xl z-20 border-r border-transparent dark:border-slate-700/50">
        <div className="h-24 flex items-center px-8 border-b border-gray-100 dark:border-slate-700">
          <button onClick={() => setShowCredits(true)} className="flex items-center text-left hover:opacity-80 transition-opacity group w-full">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center mr-3 shadow-lg shadow-indigo-200 dark:shadow-none group-hover:scale-105 transition-transform">
                <span className="text-white font-bold text-lg">LMS</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800 dark:text-white tracking-tight">StudentPortal</h1>
                <span className="text-xs text-indigo-500 font-medium tracking-wider">PREMIUM</span>
              </div>
          </button>
        </div>

        <nav className="flex-1 mt-8 space-y-1">
          <DesktopSidebarItem view={AppView.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
          <DesktopSidebarItem view={AppView.EXAM_CENTER} icon={FileText} label="Exam Center" />
          <DesktopSidebarItem view={AppView.RESOURCE_LIBRARY} icon={BookOpen} label="Library" />
          <DesktopSidebarItem view={AppView.HISTORY} icon={Trophy} label="Results" />
          <DesktopSidebarItem view={AppView.PROFILE} icon={UserCircle} label="My Profile" />
          <DesktopSidebarItem view={AppView.SUPPORT} icon={LifeBuoy} label="Support" />
          <DesktopSidebarItem view={AppView.SETTINGS} icon={SettingsIcon} label="Settings" />
        </nav>

        <div className="p-6 border-t border-gray-100 dark:border-slate-700">
          <button 
            onClick={handleLogoutRequest}
            className="flex items-center justify-center space-x-2 w-full bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 py-3 rounded-xl transition-all duration-200 font-medium"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer (Slide-over) */}
      <div className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
         {/* Backdrop */}
         <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>
         
         {/* Drawer Content */}
         <div className={`absolute left-0 top-0 bottom-0 w-72 bg-white dark:bg-slate-900 shadow-2xl transform transition-transform duration-300 flex flex-col ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="p-6 flex items-center justify-between border-b border-gray-100 dark:border-slate-800">
               <button onClick={() => { setShowCredits(true); setIsSidebarOpen(false); }} className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity">
                  <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/20">
                      <span className="text-white font-bold text-lg">L</span>
                  </div>
                  <div>
                      <h1 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">LMS Student<br/><span className="text-gray-500 text-xs tracking-wider">PORTAL</span></h1>
                  </div>
               </button>
               <button onClick={() => setIsSidebarOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-gray-400 transition-colors">
                  <X className="w-6 h-6" />
               </button>
            </div>

            <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
               <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-2">Menu</div>
               <SidebarItem view={AppView.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
               <SidebarItem view={AppView.EXAM_CENTER} icon={FileText} label="Exams" />
               <SidebarItem view={AppView.RESOURCE_LIBRARY} icon={BookOpen} label="Library" />
               <SidebarItem view={AppView.HISTORY} icon={Trophy} label="Results" />
               
               <div className="my-4 border-t border-gray-100 dark:border-slate-800"></div>
               
               <SidebarItem view={AppView.PROFILE} icon={UserCircle} label="Profile" />
               <SidebarItem view={AppView.SUPPORT} icon={LifeBuoy} label="Support" />
               <SidebarItem view={AppView.SETTINGS} icon={SettingsIcon} label="Settings" />
            </div>

            <div className="p-6 border-t border-gray-100 dark:border-slate-800">
                <button 
                    onClick={handleLogoutRequest}
                    className="flex items-center justify-center space-x-3 w-full px-4 py-3 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/10 hover:text-red-600 dark:hover:text-red-400 transition-colors font-medium border border-gray-200 dark:border-slate-700"
                >
                    <LogOut className="w-5 h-5" />
                    <span>Sign Out</span>
                </button>
            </div>
         </div>
      </div>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden relative bg-[#f8fafc] dark:bg-slate-900 transition-colors duration-200">
        
        {/* Top Navigation Bar */}
        <header className="h-16 md:h-20 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-gray-200/50 dark:border-slate-700/50 flex items-center justify-between z-30 sticky top-0 px-4 md:px-8 transition-all duration-300 shadow-sm relative">
            {/* Search Bar - Desktop */}
            <div className="hidden md:flex items-center w-full max-w-md relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                <input 
                    type="text" 
                    placeholder="Search anything..." 
                    value={globalSearchTerm}
                    onChange={(e) => setGlobalSearchTerm(e.target.value)}
                    className="w-full bg-gray-100/50 dark:bg-slate-800/50 border border-transparent focus:border-indigo-200 dark:focus:border-indigo-800 rounded-2xl py-2.5 pl-12 pr-4 text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 outline-none text-gray-700 dark:text-gray-200 placeholder:text-gray-400 transition-all hover:bg-gray-100 dark:hover:bg-slate-800"
                />
            </div>

            {/* Mobile Menu Button - REPLACED LMS LOGO */}
            <div className="flex md:hidden items-center">
               <button 
                  onClick={() => setIsSidebarOpen(true)}
                  className="p-2.5 -ml-2 rounded-xl text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
               >
                  <Menu className="w-7 h-7" strokeWidth={2.5} />
               </button>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2 md:gap-4">
                {/* Mobile Search Button toggle */}
                <button 
                  onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
                  className={`md:hidden p-2.5 rounded-xl transition-all ${isMobileSearchOpen ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
                >
                    <Search className="w-5 h-5" />
                </button>

                <button 
                  onClick={toggleTheme}
                  className="p-2.5 rounded-xl bg-gray-100/50 dark:bg-slate-800/50 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700 hover:text-indigo-500 dark:hover:text-indigo-400 transition-all active:scale-95"
                  aria-label="Toggle Theme"
                >
                   {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>

                {/* Notifications */}
                <button className="hidden sm:block p-2.5 rounded-xl bg-gray-100/50 dark:bg-slate-800/50 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700 hover:text-indigo-500 dark:hover:text-indigo-400 transition-all active:scale-95 relative" aria-label="Notifications">
                    <Bell className="w-5 h-5" />
                    {notices.filter(n => !n.isPinned).length > 0 && (
                        <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-gray-100 dark:border-slate-800"></span>
                    )}
                </button>

                <div className="h-8 w-px bg-gray-200 dark:bg-slate-700 hidden md:block"></div>

                <button 
                    onClick={() => setCurrentView(AppView.PROFILE)}
                    className="flex items-center gap-3 pl-1 pr-2 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors group"
                    aria-label="User Profile"
                >
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full relative overflow-hidden shadow-sm ring-2 ring-white dark:ring-slate-700 group-hover:ring-indigo-200 dark:group-hover:ring-indigo-900 transition-all border border-gray-200 dark:border-slate-600">
                        {user.photoURL ? (
                            <img 
                              src={user.photoURL} 
                              alt="Profile" 
                              className="w-full h-full object-cover" 
                            />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                                {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                            </div>
                        )}
                    </div>
                    <div className="hidden md:flex flex-col items-start mr-2">
                        <span className="text-sm font-bold text-gray-700 dark:text-gray-200 leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {user.displayName?.split(' ')[0] || 'Student'}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">
                            {/* Shortened badge/level text for top bar */}
                            Lvl {Math.ceil(user.badges.length / 1.5) || 1}
                        </span>
                    </div>
                </button>
            </div>
        </header>

        {/* Mobile Search Input Area */}
        {isMobileSearchOpen && (
            <div className="md:hidden px-4 pb-4 animate-slide-down relative z-20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border-b border-gray-100 dark:border-slate-800">
                <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    <input 
                        type="text" 
                        placeholder="Search..." 
                        value={globalSearchTerm}
                        onChange={(e) => setGlobalSearchTerm(e.target.value)}
                        autoFocus
                        className="w-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl py-3 pl-12 pr-4 text-sm font-medium outline-none text-gray-700 dark:text-gray-200 shadow-sm transition-all"
                    />
                </div>
            </div>
        )}

        {/* Main View Area */}
        <main className="flex-1 overflow-y-auto p-4 pb-28 md:p-8 md:pb-8 scroll-smooth overscroll-contain">
          <div className="max-w-7xl mx-auto pt-2 md:pt-2">
            {currentView === AppView.DASHBOARD && (
                <Dashboard 
                    user={user} 
                    notices={filteredNotices} 
                    exams={filteredExams}
                    resources={resources}
                    history={examHistory}
                    onQuickStart={handleQuickStart}
                    isDarkMode={isDarkMode}
                />
            )}
            {currentView === AppView.EXAM_CENTER && (
                <ExamCenter 
                    user={user}
                    exams={filteredExams}
                    onExamComplete={handleExamComplete} 
                    quickStartId={quickStartExamId}
                    onQuickStartHandled={() => setQuickStartExamId(null)}
                    history={examHistory} // Pass history for attempts check
                />
            )}
            {currentView === AppView.RESOURCE_LIBRARY && (
                <ResourceLibrary 
                    user={user}
                    resources={resources}
                    onResourceViewed={handleResourceViewed} 
                    globalSearchTerm={globalSearchTerm}
                />
            )}
            {currentView === AppView.HISTORY && (
                <ResultsHistory 
                    history={filteredHistory} 
                    onViewResult={(res) => {
                        setLastExamResult(res);
                        setCurrentView(AppView.RESULTS);
                    }} 
                />
            )}
            {currentView === AppView.PROFILE && (
                <Profile 
                    user={user} 
                    onUpdate={handleProfileUpdate} 
                    onLogout={handleLogoutRequest} 
                    resources={resources} 
                />
            )}
            {currentView === AppView.SUPPORT && (
                <Support user={user} />
            )}
            {currentView === AppView.RESULTS && lastExamResult && (
               <ExamResults result={lastExamResult} onBack={() => setCurrentView(AppView.HISTORY)} />
            )}
            {currentView === AppView.SETTINGS && (
                <Settings 
                    user={user} 
                    isDarkMode={isDarkMode} 
                    toggleTheme={toggleTheme} 
                    onLogout={handleLogoutRequest} 
                />
            )}
          </div>
        </main>

        {/* Floating Mobile Bottom Navigation - Kept for quick access, but drawer adds full functionality */}
        <div className="lg:hidden fixed bottom-6 left-4 right-4 z-40 pb-safe">
             <nav className="bg-white/90 dark:bg-slate-900/95 rounded-[2rem] shadow-2xl shadow-indigo-200/50 dark:shadow-none h-[72px] flex items-center justify-around px-2 border border-white/40 dark:border-white/10 backdrop-blur-xl transition-all duration-300 ring-1 ring-black/5 dark:ring-white/5">
              <BottomNavItem view={AppView.DASHBOARD} icon={LayoutDashboard} label="Home" />
              <BottomNavItem view={AppView.RESOURCE_LIBRARY} icon={BookOpen} label="Library" />
              <BottomNavItem view={AppView.EXAM_CENTER} icon={FileText} label="Exams" />
              <BottomNavItem view={AppView.HISTORY} icon={Trophy} label="Results" />
              <BottomNavItem view={AppView.SUPPORT} icon={LifeBuoy} label="Support" />
           </nav>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl border border-gray-100 dark:border-slate-700 transform scale-100 transition-all">
                <div className="text-center">
                    <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <LogOut className="w-8 h-8 text-red-500 dark:text-red-400" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Sign Out?</h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
                        Are you sure you want to end your session? You will need to log in again to access your exams.
                    </p>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setShowLogoutConfirm(false)}
                            className="flex-1 px-4 py-3 rounded-xl font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors touch-manipulation"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={confirmLogout}
                            className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 shadow-lg shadow-red-200 dark:shadow-none transition-transform active:scale-95 touch-manipulation"
                        >
                            Log Out
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* App Credits Modal */}
      {showCredits && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setShowCredits(false)}>
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-gray-100 dark:border-slate-700 relative overflow-hidden animate-scale-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">App Credits</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">The team behind this platform.</p>
                    </div>
                    <button onClick={() => setShowCredits(false)} className="p-2 bg-gray-100 dark:bg-slate-700 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <CreditCard 
                        title="Creator"
                        data={credits?.creator}
                        onViewImage={setViewingCreditImage}
                    />
                    <CreditCard 
                        title="Lead Developer"
                        data={credits?.developer}
                        onViewImage={setViewingCreditImage}
                    />
                </div>
                
                <div className="mt-6 text-center">
                     <p className="text-xs text-gray-400">© 2024 LMS Portal. All rights reserved.</p>
                </div>
            </div>
        </div>
      )}

      {/* Image Viewer Modal */}
      {viewingCreditImage && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setViewingCreditImage(null)}>
            <button onClick={() => setViewingCreditImage(null)} className="absolute top-4 right-4 p-2 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors z-[120]">
                <X className="w-6 h-6" />
            </button>
            <img 
                src={viewingCreditImage} 
                alt="Full View" 
                className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain animate-scale-up" 
                onClick={(e) => e.stopPropagation()} 
            />
        </div>
      )}
    </div>
  );
}

export default App;