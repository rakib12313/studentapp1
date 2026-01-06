import React, { useState, useMemo, useEffect } from 'react';
import { UserProfile, Notice, Exam, ExamResult, Resource } from '../types';
import { Bell, Trophy, BookOpen, Activity, ArrowUpRight, CalendarClock, Clock, Play, Pin, PinOff, BarChart2, Megaphone, AlertCircle, FileText } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from 'recharts';

interface DashboardProps {
  user: UserProfile;
  notices: Notice[];
  exams: Exam[];
  resources: Resource[];
  history: ExamResult[];
  onQuickStart: (examId: string) => void;
  isDarkMode?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ user, notices: initialNotices, exams, resources, history, onQuickStart, isDarkMode = false }) => {
  const [notices, setNotices] = useState<Notice[]>(initialNotices);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Using requestAnimationFrame ensures the browser has painted the layout
    // and parent containers have calculated dimensions before Recharts tries to measure them.
    const timer = requestAnimationFrame(() => {
        setMounted(true);
    });
    return () => cancelAnimationFrame(timer);
  }, []);

  useMemo(() => {
     setNotices(initialNotices);
  }, [initialNotices]);

  const sortedNotices = useMemo(() => {
    return [...notices].sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
        return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [notices]);

  const togglePin = (id: string) => {
      setNotices(prev => prev.map(n => n.id === id ? { ...n, isPinned: !n.isPinned } : n));
  };

  // Filter exams based on class/division before showing in upcoming
  const upcomingExams = useMemo(() => {
      let filtered = exams.filter(e => e.isPublished !== false);
      
      // Class & Division Filtering
      filtered = filtered.filter(e => {
          if (!e.targetClass) return true;
          if (e.targetClass !== user.assignedClass) return false;
          if (e.targetDivision && e.targetDivision !== user.assignedDivision) return false;
          return true;
      });

      return filtered.slice(0, 3).map(exam => ({
          ...exam,
          scheduledDate: exam.scheduledDate || new Date(Date.now() + 86400000 * Math.floor(Math.random() * 5 + 1)).toISOString()
      }));
  }, [exams, user.assignedClass, user.assignedDivision]);

  const scoreData = useMemo(() => {
      if (history.length === 0) return [];
      return history.slice(0, 7).reverse().map((res) => ({
          name: new Date(res.date).toLocaleDateString(undefined, { weekday: 'short'}),
          score: res.percentage
      }));
  }, [history]);

  const difficultyData = useMemo(() => {
      if (history.length === 0) return [];
      
      const counts: Record<string, { total: number, count: number }> = {
          'Easy': { total: 0, count: 0 },
          'Medium': { total: 0, count: 0 },
          'Hard': { total: 0, count: 0 }
      };

      history.forEach(res => {
          const exam = exams.find(e => e.id === res.examId);
          if (exam && counts[exam.difficulty]) {
              counts[exam.difficulty].total += res.percentage;
              counts[exam.difficulty].count += 1;
          }
      });

      return Object.keys(counts).map(key => ({
          name: key,
          score: counts[key].count > 0 ? Math.round(counts[key].total / counts[key].count) : 0,
          count: counts[key].count
      })).filter(d => d.count > 0);
  }, [history, exams]);

  const StatCard = ({ title, value, subtext, icon: Icon, gradient }: any) => (
    <div className={`relative overflow-hidden rounded-2xl p-4 md:p-6 text-white shadow-xl transform transition hover:scale-[1.02] duration-300 ${gradient}`}>
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white opacity-10 rounded-full blur-xl"></div>
      <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-24 h-24 bg-black opacity-5 rounded-full blur-xl"></div>
      
      <div className="relative z-10 flex flex-col h-full justify-between">
        <div className="flex justify-between items-start mb-3 md:mb-4">
           <div className="bg-white/20 backdrop-blur-sm p-2 md:p-2.5 rounded-xl border border-white/10">
             <Icon className="h-5 w-5 md:h-6 md:w-6 text-white" />
           </div>
           <div className="bg-white/10 px-2 py-0.5 rounded text-[9px] md:text-[10px] font-bold backdrop-blur-md">
             LIVE
           </div>
        </div>
        <div>
           <h3 className="text-2xl md:text-3xl font-bold tracking-tight mb-0.5 md:mb-1">{value}</h3>
           <p className="text-xs md:text-sm font-medium opacity-90">{title}</p>
           <p className="text-[10px] md:text-xs opacity-60 mt-1 md:mt-2 flex items-center">{subtext} <ArrowUpRight className="w-3 h-3 ml-1" /></p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white transition-colors">Welcome back, {user.displayName?.split(' ')[0] || 'Student'}! 👋</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm md:text-base">You have <span className="font-semibold text-indigo-600 dark:text-indigo-400">{upcomingExams.length} upcoming exams</span> this week.</p>
        </div>
        <div className="hidden md:flex items-center space-x-2 text-sm bg-white dark:bg-slate-800 px-4 py-2 rounded-full shadow-sm border border-gray-100 dark:border-slate-700 text-gray-600 dark:text-gray-300 transition-colors">
           <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
           <span>System Online v2.4</span>
        </div>
      </div>

       <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-gray-100/50 dark:border-slate-700 p-5 md:p-6 flex flex-col transition-colors">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                <Megaphone className="w-5 h-5 mr-2 text-indigo-600 dark:text-indigo-400" />
                Latest Announcements 
                <span className="ml-2 text-xs font-bold text-white bg-indigo-600 px-2 py-0.5 rounded-full">{sortedNotices.length}</span>
            </h3>
            <div className="bg-white dark:bg-slate-700 p-2 rounded-full shadow-sm border border-gray-100 dark:border-slate-600 animate-bounce-slight">
                <Bell className="h-5 w-5 text-indigo-500 dark:text-indigo-400" />
            </div>
          </div>
          
          {sortedNotices.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {sortedNotices.slice(0, 3).map((notice) => {
                    // Determine styles based on priority
                    let bgGradient = 'bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900';
                    let borderClass = 'border-blue-100 dark:border-slate-700';
                    let textClass = 'text-blue-800 dark:text-blue-100';
                    let iconColor = 'text-blue-500';
                    let badgeClass = 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300';

                    if (notice.priority === 'high') {
                        bgGradient = 'bg-gradient-to-br from-rose-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/10';
                        borderClass = 'border-rose-100 dark:border-rose-900/30';
                        textClass = 'text-rose-800 dark:text-rose-100';
                        iconColor = 'text-rose-500';
                        badgeClass = 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
                    } else if (notice.priority === 'medium') {
                        bgGradient = 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-orange-900/20 dark:to-amber-900/10';
                        borderClass = 'border-amber-100 dark:border-amber-900/30';
                        textClass = 'text-amber-800 dark:text-amber-100';
                        iconColor = 'text-amber-500';
                        badgeClass = 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300';
                    }

                    return (
                        <div key={notice.id} className={`group p-5 rounded-3xl border ${borderClass} ${bgGradient} transition-all duration-300 hover:shadow-lg hover:-translate-y-1 relative flex flex-col overflow-hidden touch-manipulation`}>
                            {/* Animated Background Blob */}
                            <div className={`absolute -right-4 -top-4 w-20 h-20 rounded-full opacity-10 blur-xl ${iconColor.replace('text-', 'bg-')}`}></div>
                            
                            <div className="flex justify-between items-start mb-3 z-10">
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${badgeClass}`}>
                                    {notice.priority === 'high' && <AlertCircle className="w-3 h-3" />}
                                    {notice.priority}
                                </span>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 bg-white/50 dark:bg-black/20 px-2 py-1 rounded-md backdrop-blur-sm">
                                        {new Date(notice.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric'})}
                                    </span>
                                    <button 
                                        onClick={() => togglePin(notice.id)}
                                        className={`p-1.5 rounded-full transition-all ${notice.isPinned ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-400 hover:bg-white/50'}`}
                                    >
                                        {notice.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                            </div>

                            <h4 className={`font-bold text-lg mb-2 ${textClass} flex items-center gap-2 leading-tight z-10`}>
                                {notice.isPinned && <Pin className="w-4 h-4 text-indigo-500 fill-indigo-500 rotate-45" />}
                                {notice.title}
                            </h4>
                            <p className="text-xs md:text-sm text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-3 z-10 opacity-90">
                                {notice.content}
                            </p>
                        </div>
                    );
                })}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 dark:bg-slate-700/30 rounded-2xl border border-dashed border-gray-200 dark:border-slate-600">
                <Bell className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No new announcements at this time.</p>
            </div>
          )}
          
          {sortedNotices.length > 3 && (
            <button className="mt-6 self-center text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/20 px-8 py-3 rounded-xl transition-all hover:shadow-md touch-manipulation">
                View All Notifications
            </button>
          )}
       </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6">
        <StatCard 
          title="Active Exams" 
          value={exams.length} 
          subtext="Available Now"
          icon={BookOpen} 
          gradient="bg-gradient-to-br from-rose-500 via-pink-600 to-red-600" 
        />
        <StatCard 
          title="Total Resources" 
          value={resources.length} 
          subtext="Library Items"
          icon={FileText} 
          gradient="bg-gradient-to-br from-orange-500 via-amber-600 to-yellow-600" 
        />
        <div className="col-span-2 md:col-span-1">
            <StatCard 
            title="Rank" 
            value={user.badges.length > 0 ? user.badges[user.badges.length - 1] : 'Rookie'} 
            subtext="Current Badge"
            icon={Trophy} 
            gradient="bg-gradient-to-br from-indigo-500 via-blue-600 to-sky-500" 
            />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        <div className="lg:col-span-2 space-y-8">
            <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-gray-100/50 dark:border-slate-700 p-5 md:p-8 transition-colors">
                <div className="flex items-center justify-between mb-8">
                    <div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">Performance Analytics</h3>
                    <p className="text-sm text-gray-400">Track your learning progress</p>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-6">
                    <div className="w-full flex flex-col min-w-0">
                         <p className="text-xs font-semibold text-gray-400 mb-2 text-center uppercase shrink-0">Score Trend</p>
                         <div className="w-full h-[250px] relative">
                            {scoreData.length > 0 && mounted ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={scoreData}>
                                        <defs>
                                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                        </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#f1f5f9'} />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} domain={[0, 100]} />
                                        <Tooltip 
                                        contentStyle={{ 
                                            borderRadius: '12px', 
                                            border: 'none', 
                                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                                            padding: '12px',
                                            backgroundColor: isDarkMode ? '#1e293b' : '#fff',
                                            color: isDarkMode ? '#fff' : '#000'
                                        }}
                                        cursor={{ stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '5 5' }}
                                        />
                                        <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 dark:text-gray-600 bg-gray-50 dark:bg-slate-900/50 rounded-xl">
                                    <BarChart2 className="w-10 h-10 mb-2 opacity-50" />
                                    <span className="text-xs">{!mounted ? 'Loading...' : 'No data available yet'}</span>
                                </div>
                            )}
                         </div>
                    </div>

                    <div className="w-full border-l-0 md:border-l border-gray-100 dark:border-slate-700 pl-0 md:pl-6 flex flex-col min-w-0">
                        <p className="text-xs font-semibold text-gray-400 mb-2 text-center uppercase shrink-0">By Difficulty</p>
                        <div className="w-full h-[250px] relative">
                            {difficultyData.length > 0 && mounted ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={difficultyData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#f1f5f9'} />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                                        <Tooltip 
                                            cursor={{fill: isDarkMode ? '#334155' : '#f1f5f9'}}
                                            contentStyle={{ 
                                                borderRadius: '12px', 
                                                border: 'none', 
                                                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', 
                                                padding: '8px',
                                                backgroundColor: isDarkMode ? '#1e293b' : '#fff',
                                                color: isDarkMode ? '#fff' : '#000'
                                            }}
                                        />
                                        <Bar dataKey="score" fill="#818cf8" radius={[4, 4, 0, 0]} barSize={30} name="Avg Score" />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 dark:text-gray-600 bg-gray-50 dark:bg-slate-900/50 rounded-xl">
                                    <BarChart2 className="w-10 h-10 mb-2 opacity-50" />
                                    <span className="text-xs">{!mounted ? 'Loading...' : 'Take exams to see stats'}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div className="lg:col-span-1">
             <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-gray-100/50 dark:border-slate-700 p-5 md:p-6 h-full">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center transition-colors">
                    <CalendarClock className="w-5 h-5 mr-2 text-indigo-600 dark:text-indigo-400" /> Upcoming Exams
                </h3>
                {upcomingExams.length > 0 ? (
                    <div className="space-y-4">
                        {upcomingExams.map((exam) => {
                            return (
                                <div key={exam.id} className="bg-gray-50 dark:bg-slate-700/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-600/50 hover:shadow-md transition-all group relative overflow-hidden touch-manipulation">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                                    <div className="flex justify-between items-start mb-2">
                                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg uppercase tracking-wide
                                            ${exam.difficulty === 'Hard' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' : 
                                            exam.difficulty === 'Medium' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'}`}>
                                            {exam.difficulty}
                                        </span>
                                        <span className="text-[10px] font-semibold text-gray-400 flex items-center">
                                            <Clock className="w-3 h-3 mr-1" /> {exam.durationMinutes} min
                                        </span>
                                    </div>
                                    <h4 className="font-bold text-gray-800 dark:text-white mb-1 text-sm">{exam.title}</h4>
                                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mb-3 flex items-center">
                                        Scheduled: {new Date(exam.scheduledDate!).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric'})}
                                    </p>
                                    
                                    <button 
                                        onClick={() => onQuickStart(exam.id!)}
                                        className="w-full py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center justify-center touch-manipulation"
                                    >
                                        <Play className="w-3 h-3 mr-1.5 fill-current" /> Quick Start
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-8 text-gray-400 text-sm">
                        No upcoming exams scheduled.
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;