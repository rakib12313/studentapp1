import React, { useState, useEffect } from 'react';
import { UserProfile, HelpRequest } from '../types';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Send, MessageSquare, CheckCircle, AlertCircle, Loader2, Clock, Check, X } from 'lucide-react';

interface SupportProps {
  user: UserProfile;
}

const Support: React.FC<SupportProps> = ({ user }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [history, setHistory] = useState<HelpRequest[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Fetch Support History
  useEffect(() => {
    if (!user.uid) return;

    // Use client-side sorting to avoid requiring a composite index in Firestore
    const q = query(
      collection(db, 'help_requests'), 
      where('studentId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HelpRequest[];
      
      // Sort by createdAt descending (newest first)
      requests.sort((a, b) => {
          const timeA = a.createdAt?.seconds || (a.createdAt instanceof Date ? a.createdAt.getTime() / 1000 : 0);
          const timeB = b.createdAt?.seconds || (b.createdAt instanceof Date ? b.createdAt.getTime() / 1000 : 0);
          return timeB - timeA;
      });

      setHistory(requests);
      setHistoryLoading(false);
    }, (error) => {
      console.error("Error fetching support history:", error);
      setHistoryLoading(false);
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setLoading(true);
    setStatus('idle');

    try {
      await addDoc(collection(db, 'help_requests'), {
        studentId: user.uid,
        studentName: user.displayName || 'Unknown Student',
        email: user.email || 'No Email',
        subject: subject.trim(),
        message: message.trim(),
        status: 'open',
        createdAt: serverTimestamp()
      });
      
      setStatus('success');
      setSubject('');
      setMessage('');
      setTimeout(() => setStatus('idle'), 5000);
    } catch (error) {
      console.error("Error submitting support request:", error);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
      switch(status) {
          case 'resolved':
              return <span className="flex items-center text-xs font-bold text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400 px-2 py-1 rounded-full"><Check className="w-3 h-3 mr-1" /> Resolved</span>;
          case 'closed':
              return <span className="flex items-center text-xs font-bold text-gray-500 bg-gray-100 dark:bg-slate-700 dark:text-gray-400 px-2 py-1 rounded-full"><X className="w-3 h-3 mr-1" /> Closed</span>;
          default:
              return <span className="flex items-center text-xs font-bold text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-1 rounded-full"><Clock className="w-3 h-3 mr-1" /> Open</span>;
      }
  };

  return (
    <div className="max-w-4xl mx-auto pb-20 animate-fade-in space-y-8">
      
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <MessageSquare className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
          Support Center
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Submit a new request or view the status of your existing tickets.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* New Request Form */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-xl shadow-indigo-100/20 dark:shadow-none border border-gray-100 dark:border-slate-700 h-fit">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">New Request</h2>
            
            {status === 'success' && (
              <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl flex items-center text-green-700 dark:text-green-300 animate-slide-down">
                <CheckCircle className="w-6 h-6 mr-3 flex-shrink-0" />
                <div>
                  <p className="font-bold">Request Sent!</p>
                  <p className="text-sm opacity-90">We'll get back to you soon.</p>
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl flex items-center text-red-700 dark:text-red-300 animate-slide-down">
                <AlertCircle className="w-6 h-6 mr-3 flex-shrink-0" />
                <div>
                  <p className="font-bold">Submission Failed</p>
                  <p className="text-sm opacity-90">Please try again later.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1 uppercase tracking-wide">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Issue with Exam #101"
                  className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all font-medium text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-1 uppercase tracking-wide">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your issue in detail..."
                  rows={6}
                  className="w-full px-4 py-3.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all font-medium text-gray-900 dark:text-white resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || !subject || !message}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                Submit Request
              </button>
            </form>
          </div>

          {/* History List */}
          <div className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white px-2">Recent Tickets</h2>
              
              {historyLoading ? (
                  <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                      <Loader2 className="w-8 h-8 animate-spin mb-2" />
                      <p className="text-sm">Loading history...</p>
                  </div>
              ) : history.length === 0 ? (
                  <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border border-gray-100 dark:border-slate-700 opacity-60">
                      <MessageSquare className="w-12 h-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                      <p className="text-gray-500 dark:text-gray-400 font-medium">No tickets found.</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">Your past support requests will appear here.</p>
                  </div>
              ) : (
                  <div className="space-y-4">
                      {history.map((ticket) => {
                          const dateStr = ticket.createdAt?.toDate 
                            ? ticket.createdAt.toDate().toLocaleDateString() 
                            : new Date().toLocaleDateString();

                          return (
                              <div key={ticket.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-slate-700 hover:shadow-md transition-all">
                                  <div className="flex justify-between items-start mb-2">
                                      {getStatusBadge(ticket.status)}
                                      <span className="text-xs font-medium text-gray-400">{dateStr}</span>
                                  </div>
                                  <h3 className="font-bold text-gray-800 dark:text-white mb-1 line-clamp-1">{ticket.subject}</h3>
                                  <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">
                                      {ticket.message}
                                  </p>
                              </div>
                          );
                      })}
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default Support;