import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ExamResult } from '../types';
import { Trophy, Calendar, ChevronRight, Target, Search, Filter, ArrowUp, ArrowDown, TrendingUp, X, CheckCircle, XCircle } from 'lucide-react';

interface ResultsHistoryProps {
  history: ExamResult[];
  onViewResult: (result: ExamResult) => void;
}

type SortOption = 'date' | 'score' | 'name';
type SortDirection = 'asc' | 'desc';

const ResultsHistory: React.FC<ResultsHistoryProps> = ({ history, onViewResult }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  // Close sort menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) {
        setIsSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter and Sort Logic
  const processedHistory = useMemo(() => {
    let results = [...history];

    // 1. Search Filter
    if (searchTerm.trim()) {
      const lowerTerm = searchTerm.toLowerCase();
      results = results.filter(r => 
        r.examTitle.toLowerCase().includes(lowerTerm) || 
        new Date(r.date).toLocaleDateString().includes(lowerTerm)
      );
    }

    // 2. Sorting
    results.sort((a, b) => {
      let comparison = 0;
      switch (sortOption) {
        case 'date':
          const dateA = new Date(a.date).getTime() || 0;
          const dateB = new Date(b.date).getTime() || 0;
          comparison = dateA - dateB;
          break;
        case 'score':
          comparison = a.percentage - b.percentage;
          break;
        case 'name':
          comparison = a.examTitle.localeCompare(b.examTitle);
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return results;
  }, [history, searchTerm, sortOption, sortDirection]);

  // Dynamic Stats based on filtered results
  const stats = useMemo(() => {
    if (processedHistory.length === 0) return null;
    const avg = Math.round(processedHistory.reduce((acc, curr) => acc + curr.percentage, 0) / processedHistory.length);
    const passed = processedHistory.filter(r => r.percentage >= 70).length;
    return { avg, passed, total: processedHistory.length };
  }, [processedHistory]);

  const handleSortChange = (option: SortOption) => {
    if (sortOption === option) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortOption(option);
      setSortDirection('desc'); // Default to desc for new criteria usually feels better
    }
    setIsSortMenuOpen(false);
  };

  const SortIcon = ({ active }: { active: boolean }) => {
    if (!active) return null;
    return sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 ml-1" /> : <ArrowDown className="w-3 h-3 ml-1" />;
  };

  return (
    <div className="space-y-6 animate-fade-in pb-24 min-h-[80vh]">
      {/* Header & Controls */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white tracking-tight">Your Results</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Track your progress and review past performance.</p>
            </div>
            
            {/* Quick Stats Summary */}
            {history.length > 0 && stats && (
                <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
                    <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 px-4 py-2 rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-lg">
                            <TrendingUp className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Average</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{stats.avg}%</p>
                        </div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 px-4 py-2 rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-lg">
                            <CheckCircle className="w-4 h-4" />
                        </div>
                        <div>
                             <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Pass Rate</p>
                             <p className="text-sm font-bold text-gray-900 dark:text-white">{Math.round((stats.passed / stats.total) * 100)}%</p>
                        </div>
                    </div>
                </div>
            )}
        </div>

        {/* Search & Sort Bar */}
        {history.length > 0 && (
            <div className="flex flex-col md:flex-row gap-3 relative z-20">
                <div className="relative flex-1 group">
                    <Search className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    <input 
                        type="text" 
                        placeholder="Search by exam title..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 focus:border-indigo-500 outline-none transition-all shadow-sm text-gray-800 dark:text-white placeholder:text-gray-400"
                    />
                    {searchTerm && (
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="absolute right-3 top-3 p-0.5 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-400 hover:text-gray-600 hover:bg-gray-200 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                <div className="relative" ref={sortMenuRef}>
                    <button 
                        onClick={() => setIsSortMenuOpen(!isSortMenuOpen)}
                        className={`w-full md:w-auto px-5 py-3 flex items-center justify-between md:justify-center gap-2 rounded-xl font-semibold border shadow-sm transition-all
                            ${isSortMenuOpen 
                                ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300' 
                                : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                    >
                        <span className="flex items-center">
                            <Filter className="w-4 h-4 mr-2" />
                            <span className="mr-1">Sort:</span> 
                            <span className="capitalize">{sortOption}</span>
                        </span>
                        {isSortMenuOpen ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                    </button>

                    {isSortMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-full md:w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-100 dark:border-slate-700 overflow-hidden animate-slide-down z-30">
                            <div className="p-1">
                                <button 
                                    onClick={() => handleSortChange('date')}
                                    className={`w-full text-left px-4 py-2.5 text-sm rounded-lg flex items-center justify-between ${sortOption === 'date' ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-bold' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                                >
                                    <span>Date</span>
                                    <SortIcon active={sortOption === 'date'} />
                                </button>
                                <button 
                                    onClick={() => handleSortChange('score')}
                                    className={`w-full text-left px-4 py-2.5 text-sm rounded-lg flex items-center justify-between ${sortOption === 'score' ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-bold' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                                >
                                    <span>Score</span>
                                    <SortIcon active={sortOption === 'score'} />
                                </button>
                                <button 
                                    onClick={() => handleSortChange('name')}
                                    className={`w-full text-left px-4 py-2.5 text-sm rounded-lg flex items-center justify-between ${sortOption === 'name' ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-bold' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                                >
                                    <span>Name</span>
                                    <SortIcon active={sortOption === 'name'} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>

      {/* Results Grid */}
      {history.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-10 text-center shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col items-center justify-center min-h-[400px]">
          <div className="w-24 h-24 bg-gray-50 dark:bg-slate-700 rounded-full flex items-center justify-center mb-6">
            <Trophy className="w-10 h-10 text-gray-300 dark:text-gray-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No exams taken yet</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-xs mx-auto">
            Visit the Exam Center to take your first test and start building your history!
          </p>
        </div>
      ) : processedHistory.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-10 text-center shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col items-center justify-center min-h-[300px]">
             <div className="w-16 h-16 bg-gray-50 dark:bg-slate-700/50 rounded-full flex items-center justify-center mb-4">
                <Search className="w-8 h-8 text-gray-300 dark:text-gray-500" />
             </div>
             <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1">No matches found</h3>
             <p className="text-gray-500 dark:text-gray-400 text-sm">
                We couldn't find any results matching "{searchTerm}".
             </p>
             <button 
                onClick={() => setSearchTerm('')}
                className="mt-4 text-indigo-600 dark:text-indigo-400 text-sm font-bold hover:underline"
             >
                 Clear Search
             </button>
          </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {processedHistory.map((result) => {
            const isPassed = result.percentage >= 70;
            return (
            <button
              key={result.id}
              onClick={() => onViewResult(result)}
              className="group relative w-full bg-white dark:bg-slate-800 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 dark:border-slate-700 text-left touch-manipulation hover:-translate-y-1"
            >
              {/* Status Indicator Strip */}
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isPassed ? 'bg-emerald-500' : 'bg-red-500'}`} />
              
              <div className="p-5 pl-7">
                  <div className="flex justify-between items-start mb-4">
                      <div>
                          <h3 className="font-bold text-gray-800 dark:text-white text-lg leading-tight mb-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1 pr-2">
                              {result.examTitle}
                          </h3>
                          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
                             <Calendar className="w-3.5 h-3.5 mr-1.5 opacity-70" />
                             {new Date(result.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                      </div>
                      
                      {/* Score Badge */}
                      <div className={`flex items-center justify-center w-12 h-12 rounded-full border-4 font-bold text-sm shadow-sm
                          ${isPassed 
                             ? 'border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' 
                             : 'border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20'}`}>
                          {result.percentage}%
                      </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50 dark:border-slate-700/50">
                      <div className="flex items-center gap-3">
                           <div className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1.5
                               ${isPassed 
                                   ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900/30' 
                                   : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-100 dark:border-red-900/30'}`}>
                                {isPassed ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                                {isPassed ? 'Passed' : 'Failed'}
                           </div>
                           <div className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center">
                               <Target className="w-3.5 h-3.5 mr-1" />
                               {result.score}/{result.totalMarks}
                           </div>
                      </div>
                      
                      <div className="flex items-center text-indigo-600 dark:text-indigo-400 text-xs font-bold group-hover:translate-x-1 transition-transform">
                          View Details <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </div>
                  </div>
              </div>
            </button>
          )})}
        </div>
      )}
    </div>
  );
};

export default ResultsHistory;