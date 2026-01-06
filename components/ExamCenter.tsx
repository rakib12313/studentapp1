import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Exam, Question, ExamResult, UserProfile } from '../types';
import { Clock, AlertTriangle, CheckCircle, ChevronRight, Zap, Award, FileText, Filter, Loader2, Flag, Grid, Type, X, ChevronLeft, LogOut, Lock, Calendar, ShieldAlert } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

interface ExamCenterProps {
    user: UserProfile;
    exams: Exam[];
    onExamComplete: (result: ExamResult) => void;
    quickStartId?: string | null;
    onQuickStartHandled?: () => void;
    history?: ExamResult[]; // Added history prop to check attempts
}

const ExamCenter: React.FC<ExamCenterProps> = ({ user, exams, onExamComplete, quickStartId, onQuickStartHandled, history = [] }) => {
    const [activeExam, setActiveExam] = useState<Exam | null>(null);
    const [isTakingExam, setIsTakingExam] = useState(false);
    const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
    const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
    const [error, setError] = useState<string | null>(null);

    // 1. Filter: Only show published exams
    // 2. Filter: Only show exams matching User Class/Division
    // 3. Sort: Newest scheduled exams first
    const availableExams = useMemo(() => {
        // Basic Publish check
        let filtered = exams.filter(e => e.isPublished !== false);

        // Class & Division check
        filtered = filtered.filter(e => {
            // If no target class is set, it's public/global
            if (!e.targetClass) return true;

            // If target class is set, it MUST match user's assigned class
            if (e.targetClass !== user.assignedClass) return false;

            // If target division is set, it MUST match user's assigned division
            // (Note: If targetDivision is empty, it means "All divisions in this class")
            if (e.targetDivision && e.targetDivision !== user.assignedDivision) return false;

            return true;
        });

        return filtered.sort((a, b) => {
            // Sort by scheduledDate descending (Newest/Future dates first)
            const dateA = a.scheduledDate ? new Date(a.scheduledDate).getTime() : 0;
            const dateB = b.scheduledDate ? new Date(b.scheduledDate).getTime() : 0;

            if (dateA && dateB) {
                return dateB - dateA;
            }
            // If one has a date and the other doesn't, prioritize the one with date
            if (dateA) return -1;
            if (dateB) return 1;

            // Fallback to title
            return a.title.localeCompare(b.title);
        });
    }, [exams, user.assignedClass, user.assignedDivision]);

    useEffect(() => {
        if (quickStartId && availableExams.length > 0) {
            const targetExam = availableExams.find(e => e.id === quickStartId);
            if (targetExam) {
                validateAndStart(targetExam);
            }
            if (onQuickStartHandled) {
                onQuickStartHandled();
            }
        }
    }, [quickStartId, availableExams, onQuickStartHandled]);

    // Ensure fullscreen is exited when component unmounts if exam was active
    useEffect(() => {
        return () => {
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => { });
            }
        };
    }, []);

    const validateAndStart = (exam: Exam) => {
        // 2. Logic: Check Scheduled Date
        if (exam.scheduledDate) {
            const scheduledTime = new Date(exam.scheduledDate).getTime();
            const now = Date.now();
            if (scheduledTime > now) {
                setError(`This exam is scheduled for ${new Date(exam.scheduledDate).toLocaleString()}. You cannot start it yet.`);
                return;
            }
        }

        // 3. Logic: Check Max Attempts
        if (exam.maxAttempts) {
            const attemptsTaken = history.filter(h => h.examId === exam.id).length;
            if (attemptsTaken >= exam.maxAttempts) {
                setError(`You have reached the maximum attempts (${exam.maxAttempts}) for this exam.`);
                return;
            }
        }

        startExam(exam);
    };

    const startExam = async (exam: Exam) => {
        setIsLoadingQuestions(true);
        setError(null);

        // Create a timeout promise to reject after 15 seconds
        const timeoutPromise = new Promise<Question[]>((_, reject) =>
            setTimeout(() => reject(new Error("Network timeout: Could not load questions. Please check your connection.")), 15000)
        );

        try {
            // Fetch Logic wrapped in a closure
            const fetchQuestionsLogic = async (): Promise<Question[]> => {
                // 1. Check if questions are already embedded
                if (exam.questions && Array.isArray(exam.questions) && exam.questions.length > 0) {
                    return exam.questions;
                }

                // 2. Fetch from Firestore subcollection
                const questionsRef = collection(db, 'exams', exam.id, 'questions');
                const snapshot = await getDocs(questionsRef);

                return snapshot.docs.map(doc => {
                    const data = doc.data();
                    // Handle potential data inconsistency
                    let options = data.options;
                    if (options && !Array.isArray(options) && typeof options === 'object') {
                        try { options = Object.keys(options).sort().map(k => options[k]); } catch (e) { options = []; }
                    }

                    return {
                        id: doc.id,
                        ...data,
                        options: Array.isArray(options) ? options : []
                    } as Question;
                });
            };

            // Race between fetch and timeout
            const questionsToUse = await Promise.race([fetchQuestionsLogic(), timeoutPromise]);

            // Validation
            if (!questionsToUse || questionsToUse.length === 0) {
                throw new Error("No questions found for this exam.");
            }

            const validQuestions = questionsToUse.filter(q => q.text && Array.isArray(q.options) && q.options.length > 0);

            if (validQuestions.length === 0) {
                throw new Error("Exam data is incomplete or invalid.");
            }

            // Initialize Exam
            setActiveExam({ ...exam, questions: validQuestions });
            setIsTakingExam(true);

            // Request fullscreen with safe type casting
            const docEl = document.documentElement as any;
            if (!document.fullscreenElement) {
                if (docEl.requestFullscreen) {
                    docEl.requestFullscreen().catch(() => { });
                } else if (docEl.webkitRequestFullscreen) {
                    docEl.webkitRequestFullscreen();
                }
            }
        } catch (error: any) {
            console.error("Error starting exam:", error);
            setError(error.message || 'Failed to start exam.');
        } finally {
            setIsLoadingQuestions(false);
        }
    };

    const filteredExams = availableExams.filter(exam => difficultyFilter === 'All' || exam.difficulty === difficultyFilter);

    const DifficultyBadge = ({ level }: { level: string }) => {
        const colors = {
            'Easy': 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
            'Medium': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
            'Hard': 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
        }[level] || 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300';

        return (
            <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${colors}`}>
                {level}
            </span>
        );
    };

    if (isTakingExam && activeExam) {
        return <ActiveExamSession exam={activeExam} onComplete={(res) => {
            setIsTakingExam(false);
            setActiveExam(null);
            if (document.fullscreenElement) document.exitFullscreen().catch(console.error);
            onExamComplete(res);
        }} />;
    }

    return (
        <div className="space-y-8 animate-fade-in pb-20 relative">
            {/* Loading Overlay */}
            {isLoadingQuestions && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-2xl flex flex-col items-center">
                        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
                        <p className="text-gray-800 dark:text-white font-semibold">Loading Exam Questions...</p>
                        <p className="text-xs text-gray-400 mt-2">Please wait...</p>
                    </div>
                </div>
            )}

            {/* Error Message Display */}
            {error && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-2xl flex flex-col items-center max-w-sm text-center border-2 border-red-100 dark:border-red-900/50">
                        <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                            <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Notice</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">{error}</p>
                        <button
                            onClick={() => setError(null)}
                            className="w-full bg-gray-900 dark:bg-slate-700 text-white font-bold py-3 rounded-xl hover:bg-gray-800 transition-colors"
                        >
                            Dismiss
                        </button>
                    </div>
                </div>
            )}

            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full -mt-20 -mr-20 blur-3xl"></div>
                <div className="relative z-10">
                    <h2 className="text-2xl md:text-3xl font-bold mb-2">Exam Center</h2>
                    <p className="text-indigo-100 max-w-xl text-sm md:text-base">Challenge yourself with our curated exams. Full-screen mode is enforced during exams.</p>
                </div>
            </div>

            <div className="flex items-center space-x-3 overflow-x-auto pb-4 pt-2 no-scrollbar px-1 touch-pan-x">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-2 flex items-center shrink-0">
                    <Filter className="w-3.5 h-3.5 mr-1.5" /> Filter:
                </span>
                {['All', 'Easy', 'Medium', 'Hard'].map((level) => {
                    const isActive = difficultyFilter === level;
                    let activeClass = 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-200/50 dark:shadow-none ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900';
                    let inactiveClass = 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-slate-700';

                    if (level === 'Easy') {
                        activeClass = 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-green-200/50 dark:shadow-none ring-2 ring-offset-2 ring-green-500 dark:ring-offset-slate-900';
                        inactiveClass += ' hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-200 dark:hover:border-emerald-900/50';
                    } else if (level === 'Medium') {
                        activeClass = 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-orange-200/50 dark:shadow-none ring-2 ring-offset-2 ring-orange-500 dark:ring-offset-slate-900';
                        inactiveClass += ' hover:text-orange-600 dark:hover:text-orange-400 hover:border-orange-200 dark:hover:border-orange-900/50';
                    } else if (level === 'Hard') {
                        activeClass = 'bg-gradient-to-r from-rose-500 to-red-600 text-white shadow-lg shadow-red-200/50 dark:shadow-none ring-2 ring-offset-2 ring-red-500 dark:ring-offset-slate-900';
                        inactiveClass += ' hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/50';
                    } else {
                        inactiveClass += ' hover:bg-gray-50 dark:hover:bg-slate-700 hover:border-indigo-200 dark:hover:border-indigo-900';
                    }

                    return (
                        <button
                            key={level}
                            onClick={() => setDifficultyFilter(level as any)}
                            className={`px-5 py-2.5 rounded-2xl text-sm font-bold transition-all duration-300 whitespace-nowrap transform active:scale-95
                    ${isActive ? activeClass : inactiveClass}
                    ${!isActive ? 'hover:-translate-y-0.5 hover:shadow-md' : ''}
                `}
                        >
                            {level}
                        </button>
                    )
                })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredExams.length > 0 ? (
                    filteredExams.map((exam) => {
                        // Determine if exam is locked based on date
                        const isFuture = exam.scheduledDate && new Date(exam.scheduledDate).getTime() > Date.now();
                        const attempts = history.filter(h => h.examId === exam.id).length;
                        const isMaxAttempts = exam.maxAttempts && attempts >= exam.maxAttempts;
                        const isLocked = isFuture || isMaxAttempts;

                        return (
                            <div key={exam.id} className={`group bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-slate-700 transition-all duration-300 flex flex-col ${!isLocked ? 'hover:shadow-xl hover:-translate-y-1' : 'opacity-80'}`}>
                                <div className="flex justify-between items-start mb-6">
                                    <div className={`p-4 rounded-2xl transition-colors duration-300 ${isLocked ? 'bg-gray-100 dark:bg-slate-700 text-gray-400' : 'bg-indigo-50 dark:bg-indigo-900/30 group-hover:bg-indigo-600 text-indigo-600 dark:text-indigo-400 group-hover:text-white'}`}>
                                        {isLocked ? <Lock className="h-6 w-6" /> : <FileText className="h-6 w-6" />}
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <span className="bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                                            {exam.durationMinutes} mins
                                        </span>
                                        <DifficultyBadge level={exam.difficulty} />
                                    </div>
                                </div>

                                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{exam.title}</h3>
                                <p className="text-gray-500 dark:text-gray-400 text-sm mb-4 line-clamp-2 leading-relaxed">{exam.description}</p>

                                {exam.scheduledDate && (
                                    <div className="mb-4 flex items-center text-xs text-orange-600 dark:text-orange-400 font-medium bg-orange-50 dark:bg-orange-900/20 px-3 py-2 rounded-lg">
                                        <Calendar className="w-3.5 h-3.5 mr-2" />
                                        <span>Scheduled: {new Date(exam.scheduledDate).toLocaleString()}</span>
                                    </div>
                                )}

                                {exam.maxAttempts && (
                                    <div className="mb-4 text-xs font-medium text-gray-500">
                                        Attempts: {attempts} / {exam.maxAttempts}
                                    </div>
                                )}

                                <div className="mt-auto">
                                    <div className="flex items-center space-x-4 text-xs font-medium text-gray-400 mb-6">
                                        <span className="flex items-center"><Zap className="w-3 h-3 mr-1" /> {exam.questionCount} Questions</span>
                                        <span className="flex items-center"><Award className="w-3 h-3 mr-1" /> {exam.totalMarks} Marks</span>
                                    </div>

                                    <button
                                        onClick={() => validateAndStart(exam)}
                                        disabled={!!isLocked}
                                        className={`w-full font-semibold py-3.5 px-4 rounded-xl flex items-center justify-between transition-all duration-300 touch-manipulation
                              ${isLocked
                                                ? 'bg-gray-200 dark:bg-slate-700 text-gray-400 cursor-not-allowed'
                                                : 'bg-gray-900 dark:bg-slate-900 dark:border dark:border-slate-600 hover:bg-indigo-600 dark:hover:bg-indigo-500 text-white group-hover:shadow-lg group-hover:shadow-indigo-500/30'}`}
                                    >
                                        <span>{isFuture ? 'Coming Soon' : isMaxAttempts ? 'Max Attempts Reached' : 'Start Now'}</span>
                                        {!isLocked && (
                                            <div className="bg-white/20 p-1 rounded-full">
                                                <ChevronRight className="w-4 h-4" />
                                            </div>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <div className="col-span-full py-12 text-center text-gray-500 dark:text-gray-400 animate-fade-in">
                        <div className="w-20 h-20 bg-gray-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileText className="w-10 h-10 text-gray-300 dark:text-gray-500" />
                        </div>
                        <p>No exams found matching your criteria.</p>
                        <button
                            onClick={() => setDifficultyFilter('All')}
                            className="mt-4 text-indigo-600 font-bold hover:underline"
                        >
                            Clear Filter
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Question Renderer Component with MathJax ---
export const QuestionRenderer = ({ content, fontSize = 'normal' }: { content: string, fontSize?: 'normal' | 'large' }) => {
    const containerRef = useRef<HTMLDivElement>(null);

    // Function to process text to preserve newlines for plain text questions
    // while ignoring HTML-formatted questions
    const formattedContent = useMemo(() => {
        if (!content) return '';
        // Heuristic: If it has HTML tags, assume it's formatted. If not, treat newlines as <br>
        const hasTags = /<[a-z][\s\S]*>/i.test(content);
        if (!hasTags) {
            return content.replace(/\n/g, '<br />');
        }
        return content;
    }, [content]);

    useEffect(() => {
        if (containerRef.current && (window as any).MathJax) {
            // Use typesetPromise for MathJax 3
            (window as any).MathJax.typesetPromise([containerRef.current])
                .catch((err: any) => {
                    console.debug('MathJax error, retrying:', err);
                    // Clear and retry logic if needed
                    if ((window as any).MathJax.typesetClear) {
                        (window as any).MathJax.typesetClear();
                    }
                    return (window as any).MathJax.typesetPromise([containerRef.current]);
                })
                .catch((e: any) => { /* ignore fatal errors */ });
        }
    }, [formattedContent]); // Re-run when content changes

    const baseClasses = "prose dark:prose-invert max-w-none text-gray-800 dark:text-gray-100 font-medium tracking-wide break-words select-none";
    const sizeClasses = fontSize === 'large'
        ? 'text-xl md:text-2xl leading-loose'
        : 'text-lg md:text-xl leading-relaxed';

    return (
        <div
            ref={containerRef}
            className={`${baseClasses} ${sizeClasses}`}
            dangerouslySetInnerHTML={{ __html: formattedContent }}
            onCopy={(e) => e.preventDefault()}
        />
    );
};


interface ActiveExamProps {
    exam: Exam;
    onComplete: (result: ExamResult) => void;
}

const ActiveExamSession: React.FC<ActiveExamProps> = ({ exam, onComplete }) => {
    const STORAGE_KEY = `exam_session_${exam.id}`;
    const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const idx = JSON.parse(saved).index;
                if (typeof idx === 'number' && idx >= 0 && idx < exam.questions.length) {
                    return idx;
                }
            }
            return 0;
        } catch { return 0; }
    });

    const [answers, setAnswers] = useState<number[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const savedAnswers = JSON.parse(saved).answers;
                if (Array.isArray(savedAnswers) && savedAnswers.length === exam.questions.length) {
                    return savedAnswers;
                }
            }
            return new Array(exam.questions.length).fill(-1);
        } catch { return new Array(exam.questions.length).fill(-1); }
    });

    const [flaggedQuestions, setFlaggedQuestions] = useState<number[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved).flags : [];
        } catch { return []; }
    });

    // Calculate remaining time on mount or load from storage
    const getInitialTimeLeft = () => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const data = JSON.parse(saved);
                const now = Date.now();
                const savedTimestamp = data.timestamp || now;
                const elapsedSeconds = Math.floor((now - savedTimestamp) / 1000);
                return Math.max(0, data.timeLeft - elapsedSeconds);
            }
            return exam.durationMinutes * 60;
        } catch { return exam.durationMinutes * 60; }
    };

    const [timeLeft, setTimeLeft] = useState(getInitialTimeLeft);

    // Store the absolute end time to prevent drift due to inactive tabs/throttling
    const endTimeRef = useRef<number>(Date.now() + getInitialTimeLeft() * 1000);

    const [strikes, setStrikes] = useState<number>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved).strikes : 0;
        } catch { return 0; }
    });

    const [activeViolation, setActiveViolation] = useState<{ count: number; reason: string } | null>(null);
    const violationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [isSubmitted, setIsSubmitted] = useState(false);
    const [timerState, setTimerState] = useState<'normal' | 'warning' | 'critical'>('normal');
    const [showPalette, setShowPalette] = useState(false);
    const [fontSize, setFontSize] = useState<'normal' | 'large'>('normal');
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

    useEffect(() => {
        if (!isSubmitted) {
            const state = {
                index: currentQuestionIndex,
                answers,
                flags: flaggedQuestions,
                timeLeft,
                strikes,
                timestamp: Date.now()
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } else {
            localStorage.removeItem(STORAGE_KEY);
        }
    }, [currentQuestionIndex, answers, flaggedQuestions, timeLeft, strikes, isSubmitted, STORAGE_KEY]);

    useEffect(() => {
        return () => {
            if (autoAdvanceTimerRef.current) {
                clearTimeout(autoAdvanceTimerRef.current);
            }
        };
    }, [currentQuestionIndex]);

    useEffect(() => {
        return () => {
            if (violationTimeoutRef.current) clearTimeout(violationTimeoutRef.current);
        };
    }, []);

    useEffect(() => {
        const handlePopState = (e: PopStateEvent) => {
            e.preventDefault();
            window.history.pushState(null, '', window.location.href);
            setShowExitConfirm(true);
        };

        window.history.pushState(null, '', window.location.href);
        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, []);

    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!isSubmitted) {
                e.preventDefault();
                e.returnValue = '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isSubmitted]);

    const playAlertSound = useCallback((type: 'beep' | 'alarm') => {
        try {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioContext) return;

            const ctx = new AudioContext();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.connect(gain);
            gain.connect(ctx.destination);

            if (type === 'alarm') {
                osc.frequency.value = 800;
                osc.type = 'sawtooth';
                gain.gain.setValueAtTime(0.1, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.5);
                osc.start();
                osc.stop(ctx.currentTime + 0.5);
            } else {
                osc.frequency.value = 440; // A4
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.1, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.3);
                osc.start();
                osc.stop(ctx.currentTime + 0.3);
            }
        } catch (e) {
            console.error("Audio play failed", e);
        }
    }, []);

    const submitExam = useCallback((forced = false) => {
        if (isSubmitted) return;
        setIsSubmitted(true);
        setShowExitConfirm(false);
        setShowSubmitConfirm(false);
        localStorage.removeItem(STORAGE_KEY);
        if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);

        // Calculate Time Taken
        const timeTakenSeconds = (exam.durationMinutes * 60) - timeLeft;

        let score = 0;
        exam.questions.forEach((q, idx) => {
            if (answers[idx] === q.correctAnswer) {
                score += exam.totalMarks / exam.questions.length;
            }
        });

        const result: ExamResult = {
            id: Date.now().toString(),
            examId: exam.id,
            examTitle: exam.title,
            score: Math.round(score),
            totalMarks: exam.totalMarks,
            percentage: Math.round((score / exam.totalMarks) * 100),
            date: new Date().toISOString(),
            submittedAt: new Date().toISOString(), // Schema compliance
            answers: answers,
            timeTaken: timeTakenSeconds,
            timeTakenSeconds: timeTakenSeconds, // Schema compliance
            questions: exam.questions
        };

        setTimeout(() => onComplete(result), 2000);
    }, [answers, exam, isSubmitted, onComplete, STORAGE_KEY, timeLeft]);

    // Robust Timer Logic using Timestamp Delta to prevent drift
    useEffect(() => {
        const timer = setInterval(() => {
            if (isSubmitted) {
                clearInterval(timer);
                return;
            }

            const now = Date.now();
            const secondsRemaining = Math.ceil((endTimeRef.current - now) / 1000);

            // Use functional update or direct value
            const newTime = Math.max(0, secondsRemaining);
            setTimeLeft(newTime);

            if (newTime <= 0) {
                clearInterval(timer);
                submitExam();
            }

            // Trigger alerts
            if (newTime === 300) {
                setTimerState('warning');
                playAlertSound('beep');
            } else if (newTime === 60) {
                setTimerState('critical');
                playAlertSound('alarm');
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [isSubmitted, playAlertSound, submitExam]); // Dependencies updated

    // Security & Anti-Cheat Logic
    useEffect(() => {
        const handleViolation = (reason: string) => {
            if (!isSubmitted) {
                setStrikes((prev) => {
                    const newStrikes = prev + 1;

                    if (violationTimeoutRef.current) {
                        clearTimeout(violationTimeoutRef.current);
                    }

                    setActiveViolation({ count: newStrikes, reason });
                    playAlertSound('alarm');

                    violationTimeoutRef.current = setTimeout(() => {
                        setActiveViolation(null);
                    }, 5000);

                    if (newStrikes >= 3) {
                        setTimeout(() => submitExam(true), 2000);
                    }
                    return newStrikes;
                });
            }
        };

        const handleVisibilityChange = () => {
            if (document.hidden) handleViolation('Tab switch detected');
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            // Detect PrintScreen
            if (e.key === 'PrintScreen') {
                handleViolation('Screenshot attempt detected');
                e.preventDefault();
                navigator.clipboard.writeText(''); // Attempt to clear clipboard
                return;
            }

            // Detect macOS Screenshot Shortcuts (Cmd+Shift+3/4/5)
            if ((e.metaKey || e.ctrlKey) && e.shiftKey && ['3', '4', '5'].includes(e.key)) {
                handleViolation('Screenshot shortcut detected');
                e.preventDefault();
                return;
            }

            // Detect Windows Snipping Tool (Win+Shift+S - Browser dependent)
            if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 's') {
                handleViolation('Screen snipping detected');
                e.preventDefault();
                return;
            }

            // Detect Ctrl+P (Print)
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
                handleViolation('Printing attempt detected');
                e.preventDefault();
                return;
            }

            // Detect Copy/Paste shortcuts
            if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x'].includes(e.key.toLowerCase())) {
                e.preventDefault(); // Just block, no strike needed usually, but could add strict mode
                // Optional: handleViolation('Copy/Paste disabled');
            }
        };

        const handleContextMenu = (e: Event) => {
            e.preventDefault();
            // Silent block or warning
        };

        const handleCopyCutPaste = (e: ClipboardEvent) => {
            e.preventDefault();
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("contextmenu", handleContextMenu);
        document.addEventListener("copy", handleCopyCutPaste);
        document.addEventListener("cut", handleCopyCutPaste);
        document.addEventListener("paste", handleCopyCutPaste);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("contextmenu", handleContextMenu);
            document.removeEventListener("copy", handleCopyCutPaste);
            document.removeEventListener("cut", handleCopyCutPaste);
            document.removeEventListener("paste", handleCopyCutPaste);
        };
    }, [isSubmitted, playAlertSound, submitExam]);

    const handleAnswer = (optionIndex: number) => {
        const newAnswers = [...answers];
        newAnswers[currentQuestionIndex] = optionIndex;
        setAnswers(newAnswers);

        if (currentQuestionIndex < exam.questions.length - 1) {
            if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);

            autoAdvanceTimerRef.current = setTimeout(() => {
                setCurrentQuestionIndex(prev => prev + 1);
            }, 800);
        }
    };

    const toggleFlag = (e: React.MouseEvent) => {
        e.stopPropagation();
        setFlaggedQuestions(prev => {
            if (prev.includes(currentQuestionIndex)) {
                return prev.filter(i => i !== currentQuestionIndex);
            }
            return [...prev, currentQuestionIndex];
        });
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Safe question access
    const currentQuestion = exam.questions[currentQuestionIndex];

    // Safeguard against corrupted state
    if (!currentQuestion) {
        localStorage.removeItem(STORAGE_KEY);
        return (
            <div className="fixed inset-0 flex flex-col items-center justify-center bg-gray-50 dark:bg-slate-900 text-center p-6 z-[60]">
                <AlertTriangle className="w-16 h-16 text-amber-500 mb-4" />
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Session Error</h2>
                <p className="text-gray-600 dark:text-gray-300 mb-6">We encountered a problem with your saved session. Please restart the exam.</p>
                <button
                    onClick={() => window.location.reload()}
                    className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
                >
                    Restart Application
                </button>
            </div>
        );
    }

    const answeredCount = answers.filter(a => a !== -1).length;
    const progressPercentage = (answeredCount / exam.questions.length) * 100;
    const isFlagged = flaggedQuestions.includes(currentQuestionIndex);

    const renderQuestionGrid = () => (
        <div className="grid grid-cols-5 gap-2">
            {exam.questions.map((_, idx) => {
                const isAnswered = answers[idx] !== -1;
                const isCurrent = currentQuestionIndex === idx;
                const isFlag = flaggedQuestions.includes(idx);

                let bgClass = "bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400";
                let borderClass = "";

                if (isCurrent) {
                    bgClass = "bg-indigo-600 text-white shadow-md shadow-indigo-300 dark:shadow-indigo-900/50 scale-110 z-10";
                    borderClass = "ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-800";
                }
                else if (isFlag) {
                    bgClass = "bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400";
                    borderClass = "border border-yellow-400 dark:border-yellow-600";
                }
                else if (isAnswered) {
                    bgClass = "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300";
                    borderClass = "border border-green-200 dark:border-green-800";
                }

                return (
                    <button
                        key={idx}
                        onClick={() => { setCurrentQuestionIndex(idx); setShowPalette(false); }}
                        className={`aspect-square rounded-lg text-sm font-bold flex flex-col items-center justify-center transition-all relative ${bgClass} ${borderClass}`}
                    >
                        {idx + 1}
                        {isFlag && <Flag className={`w-2 h-2 absolute top-1 right-1 ${isCurrent ? 'text-white' : 'text-yellow-600 dark:text-yellow-400'} fill-current`} />}
                        {isAnswered && !isFlag && <div className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${isCurrent ? 'bg-white' : 'bg-green-500'}`}></div>}
                    </button>
                );
            })}
        </div>
    );

    const renderLegend = () => (
        <div className="mt-6 space-y-3 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center"><div className="w-3 h-3 bg-indigo-600 rounded mr-3 shadow-sm"></div> Current Question</div>
            <div className="flex items-center"><div className="w-3 h-3 bg-green-100 dark:bg-green-900/30 border border-green-400 rounded mr-3"></div> Answered</div>
            <div className="flex items-center"><div className="w-3 h-3 bg-yellow-100 dark:bg-yellow-900/40 border border-yellow-400 rounded mr-3"></div> Flagged for Review</div>
            <div className="flex items-center"><div className="w-3 h-3 bg-gray-100 dark:bg-slate-700 rounded mr-3"></div> Not Visited</div>
        </div>
    );

    if (isSubmitted) {
        return (
            <div className="fixed inset-0 bg-white dark:bg-slate-900 z-[60] flex items-center justify-center">
                <div className="text-center animate-pulse px-6">
                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${strikes >= 3 ? 'bg-red-100 dark:bg-red-900/30' : 'bg-indigo-100 dark:bg-indigo-900/30'}`}>
                        {strikes >= 3 ? <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" /> : <CheckCircle className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />}
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {strikes >= 3 ? "Auto-Submitting..." : "Submitting Exam..."}
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-2">
                        {strikes >= 3 ? "Maximum cheating strikes reached." : "Please wait while we calculate your score."}
                    </p>
                </div>
            </div>
        );
    }

    // Calculate dynamic classes for timer to create pulsing/flashing effects
    const timerAlertClass = timeLeft <= 60
        ? 'bg-red-600 text-white animate-pulse shadow-lg shadow-red-500/40 ring-2 ring-red-400 dark:ring-red-500 scale-105 border-transparent'
        : timeLeft <= 300
            ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 animate-pulse border-red-200 dark:border-red-900/50'
            : 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-200 border-transparent';

    return (
        <div className={`fixed inset-0 bg-gray-50 dark:bg-slate-900 z-[50] flex flex-col h-[100dvh] overflow-hidden select-none ${timerState === 'critical' ? 'ring-4 ring-inset ring-red-500/30' : ''}`} onContextMenu={(e) => e.preventDefault()}>

            {showExitConfirm && (
                <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-scale-up border border-gray-100 dark:border-slate-700">
                        <div className="text-center">
                            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                <LogOut className="w-8 h-8 text-red-600 dark:text-red-400" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Exit Exam?</h3>
                            <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
                                You are about to leave the exam session. Your progress will be submitted as-is. Are you sure?
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowExitConfirm(false)}
                                    className="flex-1 py-3 px-4 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => submitExam(true)}
                                    className="flex-1 py-3 px-4 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 shadow-lg shadow-red-200 dark:shadow-none transition-colors"
                                >
                                    Exit & Submit
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showSubmitConfirm && (
                <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-scale-up border border-gray-100 dark:border-slate-700">
                        <div className="text-center">
                            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Ready to Submit?</h3>
                            <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
                                You are about to submit your exam. Please ensure you have reviewed your answers. This action cannot be undone.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowSubmitConfirm(false)}
                                    className="flex-1 py-3 px-4 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => submitExam()}
                                    className="flex-1 py-3 px-4 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 shadow-lg shadow-green-200 dark:shadow-none transition-colors"
                                >
                                    Submit Now
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeViolation && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[100] animate-slide-down w-[90%] max-w-md">
                    <div className="bg-red-600 text-white px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-red-400 backdrop-blur-md bg-opacity-95">
                        <div className="bg-white/20 p-2.5 rounded-full shrink-0">
                            <ShieldAlert className="w-6 h-6 animate-pulse" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-lg leading-tight truncate">
                                Strike {activeViolation.count}/3
                            </h4>
                            <p className="text-sm opacity-90 leading-tight mt-1 truncate">
                                {activeViolation.reason}
                            </p>
                        </div>
                        <button
                            onClick={() => {
                                if (violationTimeoutRef.current) clearTimeout(violationTimeoutRef.current);
                                setActiveViolation(null);
                            }}
                            className="ml-2 hover:bg-white/20 p-2 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            {(timerState === 'warning' || timerState === 'critical') && (
                <div className={`w-full py-2 px-4 text-center font-bold text-xs md:text-sm sticky top-0 z-[80] shadow-md animate-slide-down flex items-center justify-center gap-2
          ${timerState === 'critical' ? 'bg-red-600 text-white animate-pulse' : 'bg-orange-500 text-white'}`}>
                    <Clock className="w-4 h-4" />
                    <span>
                        {timerState === 'critical' ? 'CRITICAL: Less than 1 minute remaining!' : 'WARNING: 5 minutes remaining.'}
                    </span>
                </div>
            )}

            {/* --- MOBILE Header (< lg) --- */}
            <div className="lg:hidden bg-white dark:bg-slate-800 shadow-sm border-b dark:border-slate-700 px-4 py-3 flex justify-between items-center z-20 shrink-0">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowPalette(!showPalette)}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-600"
                        title="Questions Palette"
                    >
                        <Grid className="w-5 h-5" />
                    </button>

                    <div className="min-w-0">
                        <h2 className="text-base font-bold text-gray-900 dark:text-white truncate max-w-[100px] sm:max-w-[150px]">{exam.title}</h2>
                        <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            <span>Q{currentQuestionIndex + 1}/{exam.questions.length}</span>
                            <span className="w-1 h-1 bg-gray-300 dark:bg-slate-600 rounded-full"></span>
                            <span>{Math.round(progressPercentage)}%</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className={`px-2 py-1.5 rounded-lg font-mono font-bold text-sm flex items-center gap-1.5 border transition-all duration-300 ${timerAlertClass}`}>
                        <Clock className="w-3.5 h-3.5" />
                        {formatTime(timeLeft)}
                    </div>

                    <button
                        onClick={() => setFontSize(fontSize === 'normal' ? 'large' : 'normal')}
                        className="hidden sm:block p-2 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                        title="Toggle Font Size"
                    >
                        <Type className="w-4 h-4" />
                    </button>

                    <button
                        onClick={() => setShowExitConfirm(true)}
                        className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/30"
                        title="Quit Exam"
                    >
                        <LogOut className="w-4 h-4" />
                    </button>

                    {strikes > 0 && (
                        <div className="flex items-center text-red-600 dark:text-red-400 text-xs font-bold bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-full animate-pulse border border-red-100 dark:border-red-900/30">
                            <AlertTriangle className="w-3 h-3 mr-1" /> {strikes}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden relative">
                {/* Sidebar Palette (Desktop) */}
                <div className={`
            absolute inset-y-0 left-0 w-72 bg-white dark:bg-slate-800 shadow-xl transform transition-transform duration-300 z-30 border-r border-gray-100 dark:border-slate-700
            md:relative md:translate-x-0 md:w-80 md:flex flex-col
            ${showPalette ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}>
                    <div className="p-6 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center">
                        <div>
                            <h3 className="font-bold text-gray-800 dark:text-white">Question Palette</h3>
                            <p className="text-xs text-gray-400">Time Left: {formatTime(timeLeft)}</p>
                        </div>
                        <button onClick={() => setShowPalette(false)} className="md:hidden p-2 text-gray-400 hover:bg-gray-100 rounded-lg">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                        {renderQuestionGrid()}
                        {renderLegend()}
                    </div>

                    <div className="p-6 border-t border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
                        <button
                            onClick={() => setShowSubmitConfirm(true)}
                            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95"
                        >
                            Submit Exam
                        </button>
                    </div>
                </div>

                {/* Main Question Area */}
                <div className="flex-1 flex flex-col h-full overflow-hidden relative w-full">
                    {/* Desktop Header */}
                    <div className="hidden lg:flex justify-between items-center px-8 py-5 bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700">
                        <div>
                            <h2 className="text-xl font-bold text-gray-800 dark:text-white">{exam.title}</h2>
                            <div className="text-xs text-gray-400 mt-1">Question {currentQuestionIndex + 1} of {exam.questions.length}</div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className={`px-4 py-2 rounded-xl font-mono font-bold text-lg flex items-center gap-2 border transition-all duration-300 ${timerAlertClass}`}>
                                <Clock className="w-5 h-5" />
                                {formatTime(timeLeft)}
                            </div>

                            <div className="h-8 w-px bg-gray-200 dark:bg-slate-700"></div>

                            <button
                                onClick={() => setFontSize(fontSize === 'normal' ? 'large' : 'normal')}
                                className="p-2.5 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                                title="Toggle Font Size"
                            >
                                <Type className="w-5 h-5" />
                            </button>

                            <button
                                onClick={() => setShowExitConfirm(true)}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 font-semibold text-sm transition-colors border border-transparent hover:border-red-100"
                            >
                                <LogOut className="w-4 h-4" /> Exit
                            </button>
                        </div>
                    </div>

                    {/* Progress Bar (Mobile) */}
                    <div className="h-1 w-full bg-gray-200 dark:bg-slate-700 lg:hidden">
                        <div className="h-full bg-indigo-600 transition-all duration-300" style={{ width: `${progressPercentage}%` }}></div>
                    </div>

                    {/* Question Content */}
                    <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 custom-scrollbar">
                        <div className="max-w-4xl mx-auto pb-20">
                            <div className="mb-6 flex justify-between items-start">
                                <span className="inline-block px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-wider">
                                    Question {currentQuestionIndex + 1}
                                </span>
                                <button
                                    onClick={toggleFlag}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border
                            ${isFlagged
                                            ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 border-yellow-200 dark:border-yellow-900/30'
                                            : 'bg-white dark:bg-slate-800 text-gray-400 border-gray-200 dark:border-slate-700 hover:bg-gray-50'}`}
                                >
                                    <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                                    {isFlagged ? 'Flagged' : 'Flag for Review'}
                                </button>
                            </div>

                            <div className="mb-8 text-gray-800 dark:text-white">
                                <QuestionRenderer content={currentQuestion.text} fontSize={fontSize} />
                            </div>

                            <div className="space-y-3">
                                {currentQuestion.options.map((option, idx) => {
                                    const isSelected = answers[currentQuestionIndex] === idx;
                                    return (
                                        <button
                                            key={idx}
                                            onClick={() => handleAnswer(idx)}
                                            className={`w-full text-left p-4 md:p-5 rounded-2xl border-2 transition-all duration-200 flex items-start gap-4 group relative overflow-hidden select-none
                                        ${isSelected
                                                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 dark:border-indigo-500 shadow-md'
                                                    : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-300 dark:hover:border-slate-500 hover:bg-gray-50 dark:hover:bg-slate-700/50'}`}
                                        >
                                            <div className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center mt-0.5 transition-colors
                                        ${isSelected
                                                    ? 'border-indigo-600 bg-indigo-600'
                                                    : 'border-gray-300 dark:border-slate-600 group-hover:border-indigo-400'}`}>
                                                {isSelected && <div className="w-2.5 h-2.5 bg-white rounded-full" />}
                                            </div>
                                            <div className={`text-sm md:text-base font-medium leading-relaxed ${isSelected ? 'text-indigo-900 dark:text-indigo-100' : 'text-gray-700 dark:text-gray-300'}`}>
                                                <QuestionRenderer content={option} />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Navigation Footer */}
                    <div className="bg-white dark:bg-slate-800 border-t border-gray-100 dark:border-slate-700 p-4 md:px-8 md:py-5 flex justify-between items-center z-20">
                        <button
                            onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                            disabled={currentQuestionIndex === 0}
                            className="flex items-center px-4 py-2.5 rounded-xl font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5 mr-1" /> Previous
                        </button>

                        <div className="flex items-center gap-3">
                            {/* Mobile Submit Button */}
                            <button
                                onClick={() => setShowSubmitConfirm(true)}
                                className="lg:hidden px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-200 dark:shadow-none"
                            >
                                Submit
                            </button>

                            <button
                                onClick={() => setCurrentQuestionIndex(prev => Math.min(exam.questions.length - 1, prev + 1))}
                                disabled={currentQuestionIndex === exam.questions.length - 1}
                                className="flex items-center px-6 py-2.5 bg-gray-900 dark:bg-slate-700 text-white rounded-xl font-bold hover:bg-gray-800 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-gray-200 dark:shadow-none"
                            >
                                Next <ChevronRight className="w-5 h-5 ml-1" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExamCenter;