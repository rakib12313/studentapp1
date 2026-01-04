import React, { useState } from 'react';
import { ExamResult } from '../types';
import { CheckCircle, XCircle, ChevronLeft, Award, List, Eye, EyeOff, Info, Circle, Minus, AlertTriangle } from 'lucide-react';
import { QuestionRenderer } from './ExamCenter';

interface ExamResultsProps {
  result: ExamResult;
  onBack: () => void;
}

const ExamResults: React.FC<ExamResultsProps> = ({ result, onBack }) => {
  const [showReview, setShowReview] = useState(false);

  const formatTimeTaken = (seconds?: number) => {
      if (typeof seconds !== 'number') return 'N/A';
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}m ${s}s`;
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="mb-6">
        <button 
          onClick={onBack}
          className="flex items-center text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mb-4 text-sm font-medium touch-manipulation p-2 -ml-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800/50"
        >
          <ChevronLeft className="w-5 h-5 mr-1" /> Back to Results History
        </button>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Result Summary</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Score Card */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col items-center justify-center text-center relative overflow-hidden transition-colors">
            <div className={`absolute inset-0 opacity-5 ${result.percentage >= 70 ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <div className={`w-32 h-32 rounded-full border-8 flex items-center justify-center mb-4 ${result.percentage >= 70 ? 'border-green-100 dark:border-green-900/30 text-green-600 dark:text-green-400' : 'border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400'}`}>
                <span className="text-4xl font-bold">{result.percentage}%</span>
            </div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-1">{result.percentage >= 70 ? 'Great Job!' : 'Keep Practicing'}</h2>
            <p className="text-gray-500 dark:text-gray-400">You scored {result.score} out of {result.totalMarks}</p>
        </div>

        {/* Details Card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col justify-center transition-colors">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6 flex items-center">
                <Award className="w-5 h-5 mr-2 text-indigo-600 dark:text-indigo-400" /> Exam Details
            </h3>
            <div className="grid grid-cols-2 gap-4 md:gap-6">
                <div className="bg-gray-50 dark:bg-slate-700/50 rounded-2xl p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Exam Title</p>
                    <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm md:text-base">{result.examTitle}</p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-700/50 rounded-2xl p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Date Taken</p>
                    <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm md:text-base">{new Date(result.date).toLocaleDateString()}</p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-700/50 rounded-2xl p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Time Taken</p>
                    <p className="font-semibold text-indigo-600 dark:text-indigo-400 text-sm md:text-base">
                        {formatTimeTaken(result.timeTaken)}
                    </p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-700/50 rounded-2xl p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Performance</p>
                    <p className={`font-semibold text-sm md:text-base ${result.percentage >= 70 ? 'text-green-600 dark:text-green-400' : 'text-orange-500 dark:text-orange-400'}`}>
                        {result.percentage >= 90 ? 'Excellent' : result.percentage >= 70 ? 'Good' : 'Needs Improvement'}
                    </p>
                </div>
            </div>
        </div>
      </div>

      {/* Review Toggle Button */}
      <div className="mb-6 flex justify-center">
         <button 
            onClick={() => setShowReview(!showReview)}
            className="flex items-center px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 dark:shadow-none hover:bg-indigo-700 hover:scale-105 transition-all touch-manipulation"
         >
             {showReview ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
             {showReview ? 'Hide Answer Review' : 'Review Correct Answers'}
         </button>
      </div>

      {/* Review Section */}
      {showReview && (
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden animate-fade-in transition-colors">
            <div className="p-6 border-b border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-700/30 flex justify-between items-center">
                <h3 className="font-bold text-gray-800 dark:text-white flex items-center">
                    <List className="w-5 h-5 mr-2 text-indigo-600 dark:text-indigo-400" /> Question Breakdown
                </h3>
            </div>
            
            {result.questions ? (
                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                    {result.questions.map((q, qIdx) => {
                        const userSelectedIdx = result.answers[qIdx];
                        const isCorrect = userSelectedIdx === q.correctAnswer;
                        const isSkipped = userSelectedIdx === -1;

                        return (
                            <div key={q.id} className="p-5 md:p-8 hover:bg-gray-50/50 dark:hover:bg-slate-700/20 transition-colors">
                                <div className="flex flex-col gap-4">
                                    
                                    {/* Question Header */}
                                    <div className="flex items-start gap-4">
                                        <div className="mt-1">
                                            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-300 font-bold text-sm">
                                                {qIdx + 1}
                                            </span>
                                        </div>
                                        <div className="flex-1">
                                             <div className="text-gray-800 dark:text-gray-100 font-bold text-base md:text-lg leading-relaxed mb-2">
                                                 <QuestionRenderer content={q.text} />
                                             </div>
                                             
                                             <div className="flex items-center gap-2 mb-6">
                                                {isCorrect ? (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800">
                                                        <CheckCircle className="w-3 h-3 mr-1.5" /> Correct
                                                    </span>
                                                ) : isSkipped ? (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-slate-600">
                                                        <Minus className="w-3 h-3 mr-1.5" /> Skipped
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800">
                                                        <XCircle className="w-3 h-3 mr-1.5" /> Incorrect
                                                    </span>
                                                )}
                                             </div>

                                             {/* Options List */}
                                             <div className="grid grid-cols-1 gap-3">
                                                 {q.options.map((opt, optIdx) => {
                                                     const isOptionSelected = userSelectedIdx === optIdx;
                                                     const isOptionCorrect = q.correctAnswer === optIdx;
                                                     
                                                     let containerClass = "border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 opacity-80";
                                                     let icon = <Circle className="w-5 h-5 text-gray-300 dark:text-slate-600" />;
                                                     let badge = null;

                                                     if (isOptionCorrect) {
                                                         containerClass = "border-green-500 bg-green-50 dark:bg-green-900/10 dark:border-green-500/50 ring-1 ring-green-500/50 opacity-100";
                                                         icon = <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 fill-green-100 dark:fill-green-900/20" />;
                                                         badge = <span className="ml-auto text-[10px] font-bold uppercase bg-green-200 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-0.5 rounded">Correct Answer</span>;
                                                     } 
                                                     else if (isOptionSelected && !isOptionCorrect) {
                                                         containerClass = "border-red-500 bg-red-50 dark:bg-red-900/10 dark:border-red-500/50 opacity-100";
                                                         icon = <XCircle className="w-5 h-5 text-red-500 dark:text-red-400 fill-red-100 dark:fill-red-900/20" />;
                                                         badge = <span className="ml-auto text-[10px] font-bold uppercase bg-red-200 dark:bg-red-900 text-red-800 dark:text-red-200 px-2 py-0.5 rounded">Your Answer</span>;
                                                     }
                                                     else if (isOptionSelected && isOptionCorrect) {
                                                         badge = (
                                                            <div className="ml-auto flex gap-2">
                                                                <span className="text-[10px] font-bold uppercase bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-2 py-0.5 rounded">You Selected</span>
                                                                <span className="text-[10px] font-bold uppercase bg-green-200 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-0.5 rounded">Correct</span>
                                                            </div>
                                                         );
                                                     }

                                                     return (
                                                         <div key={optIdx} className={`p-4 rounded-xl border-2 flex items-center gap-4 transition-colors ${containerClass}`}>
                                                             <div className="flex-shrink-0 pt-1 self-start">
                                                                 {icon}
                                                             </div>
                                                             <div className="flex-grow text-sm md:text-base text-gray-700 dark:text-gray-200 font-medium">
                                                                 <QuestionRenderer content={opt} />
                                                             </div>
                                                             {badge}
                                                         </div>
                                                     )
                                                 })}
                                             </div>

                                             {/* Explanation */}
                                             {q.explanation && (
                                                <div className="mt-6 p-5 rounded-2xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20">
                                                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold text-xs uppercase tracking-wide mb-3">
                                                        <Info className="w-4 h-4" /> Explanation
                                                    </div>
                                                    <div className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                                                         <QuestionRenderer content={q.explanation} />
                                                    </div>
                                                </div>
                                             )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="p-12 text-center text-gray-500 flex flex-col items-center">
                    <AlertTriangle className="w-12 h-12 text-gray-300 mb-4" />
                    <p>Detailed breakdown is not available for this exam.</p>
                </div>
            )}
          </div>
      )}
    </div>
  );
};

export default ExamResults;