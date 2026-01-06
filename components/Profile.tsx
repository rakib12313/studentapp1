import React, { useState } from 'react';
import { UserProfile, Resource } from '../types';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { uploadImageToCloudinary } from '../services/cloudinary';
import { Camera, Save, User, Mail, Loader2, LogOut, Shield, Lock, Phone, Trophy, BookOpen, Target, Activity, Star, Award, CheckCircle, AlertCircle, Calendar, GraduationCap } from 'lucide-react';

interface ProfileProps {
  user: UserProfile;
  resources: Resource[];
  onUpdate: () => void;
  onLogout: () => void;
}

const Profile: React.FC<ProfileProps> = ({ user, resources, onUpdate, onLogout }) => {
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    setMessage(null);
    
    try {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
          throw new Error("File size must be less than 5MB");
      }
      
      const imageUrl = await uploadImageToCloudinary(file);
      if (auth.currentUser) {
        // Update Auth Profile
        await auth.currentUser.updateProfile({ photoURL: imageUrl });
        // Update Firestore Document
        await updateDoc(doc(db, 'users', user.uid), { photoURL: imageUrl });
        
        onUpdate();
        setMessage({ type: 'success', text: 'Profile photo updated successfully!' });
        setTimeout(() => setMessage(null), 4000);
      }
    } catch (error: any) {
      console.error(error);
      setMessage({ type: 'error', text: error.message || 'Upload failed. Please try again.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    setMessage(null);
    try {
      // 1. Update Firebase Auth Profile (Display Name)
      await auth.currentUser.updateProfile({ displayName });
      
      // 2. Update Firestore Document (Display Name & Phone Number)
      // This ensures the Admin app can see these details
      await updateDoc(doc(db, 'users', user.uid), {
          displayName: displayName,
          phoneNumber: phoneNumber
      });

      onUpdate();
      setMessage({ type: 'success', text: 'Profile details updated successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error updating profile:", error);
      setMessage({ type: 'error', text: 'Update failed. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const ALL_BADGES = [
      { id: 'Rookie', label: 'Rookie', icon: '🌱', desc: 'Welcome aboard', color: 'text-emerald-500 bg-emerald-50 border-emerald-200' },
      { id: 'Survivor', label: 'Survivor', icon: '🛡️', desc: 'Complete 5 Exams', color: 'text-blue-500 bg-blue-50 border-blue-200' },
      { id: 'Sniper', label: 'Sniper', icon: '🎯', desc: 'Avg Score > 80%', color: 'text-rose-500 bg-rose-50 border-rose-200' },
      { id: 'Scholar', label: 'Scholar', icon: '🎓', desc: 'Complete 10 Exams', color: 'text-violet-500 bg-violet-50 border-violet-200' },
      { id: 'Bookworm', label: 'Bookworm', icon: '📚', desc: 'View 5+ Resources', color: 'text-amber-500 bg-amber-50 border-amber-200' },
      { id: 'Mastermind', label: 'Mastermind', icon: '🧠', desc: 'Ace a Hard Exam', color: 'text-fuchsia-500 bg-fuchsia-50 border-fuchsia-200' },
  ];

  const StatCard = ({ label, value, icon: Icon, colorClass }: any) => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-all duration-300 flex items-start justify-between group">
        <div>
           <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
           <h4 className="text-2xl font-bold text-gray-900 dark:text-white group-hover:scale-105 transition-transform origin-left">{value}</h4>
        </div>
        <div className={`p-3 rounded-xl ${colorClass} group-hover:rotate-12 transition-transform`}>
           <Icon className="w-5 h-5" />
        </div>
    </div>
  );

  const calculateLevel = () => {
      const badgeCount = user.badges.length;
      if(badgeCount === 0) return 1;
      return Math.min(5, Math.ceil(badgeCount / 1.5)); // Simple level logic
  };

  const currentLevel = calculateLevel();
  const progressToNext = ((user.badges.length % 2) / 2) * 100;

  // Format Join Date
  const joinDate = user.joinedAt 
    ? new Date(user.joinedAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '2024';

  return (
    <div className="space-y-8 animate-fade-in pb-20 max-w-7xl mx-auto">
      {/* Header Profile Card */}
      <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-xl shadow-indigo-100/20 dark:shadow-none border border-gray-100 dark:border-slate-700 overflow-hidden relative group">
        {/* Banner Background */}
        <div className="h-48 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-10 rounded-full -mt-20 -mr-20 blur-3xl animate-blob"></div>
             <div className="absolute bottom-0 left-0 w-64 h-64 bg-black opacity-10 rounded-full -mb-20 -ml-10 blur-2xl animate-blob animation-delay-2000"></div>
             
             {/* Decorative Patterns */}
             <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
        </div>
        
        <div className="px-6 md:px-12 pb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end -mt-20 gap-6">
            
            <div className="flex flex-col md:flex-row items-center md:items-end gap-6 w-full md:w-auto">
                {/* Avatar */}
                <div className="relative group/avatar">
                    <div className="w-36 h-36 md:w-44 md:h-44 rounded-full border-[6px] border-white dark:border-slate-800 overflow-hidden bg-white shadow-2xl relative z-10">
                        <img 
                            src={user.photoURL || `https://ui-avatars.com/api/?name=${displayName || 'User'}&background=random`} 
                            alt="Profile" 
                            className={`w-full h-full object-cover transition-all duration-300 ${uploading ? 'scale-105 opacity-50 blur-[2px]' : 'group-hover/avatar:scale-105'}`}
                        />
                        {uploading && (
                            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm transition-all animate-fade-in">
                                <div className="relative w-12 h-12">
                                    {/* Ring background */}
                                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                                        <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" />
                                        {/* Moving dash for indeterminate state looking like a progress spinner */}
                                        <circle 
                                            cx="50" 
                                            cy="50" 
                                            r="40" 
                                            fill="none" 
                                            stroke="white" 
                                            strokeWidth="8" 
                                            strokeDasharray="250"
                                            strokeDashoffset="75"
                                            strokeLinecap="round"
                                            className="animate-[spin_1.5s_linear_infinite] origin-center"
                                        />
                                    </svg>
                                </div>
                                <span className="text-white text-xs font-bold mt-2 tracking-wider drop-shadow-md">Uploading</span>
                            </div>
                        )}
                    </div>
                    <label className="absolute bottom-2 right-2 z-20 p-3 rounded-full shadow-lg cursor-pointer transition-transform hover:scale-110 active:scale-95 bg-indigo-600 hover:bg-indigo-700 text-white border-4 border-white dark:border-slate-800">
                        <Camera className="w-5 h-5" />
                        <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                    </label>
                </div>
                
                {/* Name & Title */}
                <div className="text-center md:text-left mb-2 md:mb-4">
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-1 tracking-tight">{user.displayName || 'Student'}</h1>
                    
                    {/* Join Date - New Feature */}
                    <div className="flex items-center justify-center md:justify-start text-sm text-gray-500 dark:text-gray-400 mb-3 font-medium">
                        <Calendar className="w-4 h-4 mr-1.5" />
                        Joined {joinDate}
                    </div>

                    <div className="flex flex-wrap justify-center md:justify-start gap-2">
                        {/* Class/Division Badge */}
                        <span className={`flex items-center text-xs font-bold px-3 py-1 rounded-full ${user.assignedClass ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-none' : 'text-gray-500 bg-gray-100 dark:bg-slate-700 dark:text-gray-400'}`}>
                            <GraduationCap className="w-3.5 h-3.5 mr-1.5" /> 
                            {user.assignedClass 
                                ? `${user.assignedClass}${user.assignedDivision ? ` - ${user.assignedDivision}` : ''}`
                                : 'Unassigned'}
                        </span>
                        
                        <span className="flex items-center text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30 px-3 py-1 rounded-full">
                            <Star className="w-3 h-3 mr-1.5" /> Level {currentLevel}
                        </span>
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 w-full md:w-auto mt-4 md:mt-0">
                <button 
                    onClick={onLogout}
                    className="flex-1 md:flex-none px-6 py-3 rounded-xl font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-slate-700 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-all flex items-center justify-center text-sm"
                >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                </button>
            </div>
          </div>
        </div>
      </div>

      {/* Message Banner */}
      {message && (
        <div className={`p-4 rounded-2xl flex items-center text-sm font-bold animate-slide-down shadow-md border 
            ${message.type === 'success' 
                ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-900/30' 
                : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/30'}`}>
            <div className={`p-2 rounded-full mr-3 ${message.type === 'success' ? 'bg-green-100 dark:bg-green-900/40' : 'bg-red-100 dark:bg-red-900/40'}`}>
                {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            </div>
            {message.text}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard 
            label="Exams Taken" 
            value={user.stats.examsTaken} 
            icon={Target} 
            colorClass="bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400"
        />
        <StatCard 
            label="Avg Score" 
            value={`${user.stats.averageScore}%`} 
            icon={Activity} 
            colorClass="bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-400"
        />
        <StatCard 
            label="Resources" 
            value={resources.length} 
            icon={BookOpen} 
            colorClass="bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-400"
        />
        <StatCard 
            label="Achievements" 
            value={user.badges.length} 
            icon={Trophy} 
            colorClass="bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Personal Info */}
        <div className="lg:col-span-1 space-y-6">
             <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-slate-700 h-full">
                <div className="flex items-center space-x-3 mb-6">
                    <div className="p-2.5 bg-gray-100 dark:bg-slate-700 rounded-xl">
                        <User className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Personal Details</h3>
                </div>
                
                <div className="space-y-5">
                    <div className="group">
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 ml-1">Display Name</label>
                        <div className="relative">
                            <User className="absolute left-4 top-3.5 h-5 w-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                            <input
                            type="text"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            className="pl-11 w-full p-3.5 bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium text-gray-800 dark:text-gray-100"
                            placeholder="Your Name"
                            />
                        </div>
                    </div>

                    <div className="group">
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 ml-1">Phone</label>
                        <div className="relative">
                            <Phone className="absolute left-4 top-3.5 h-5 w-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                            <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            className="pl-11 w-full p-3.5 bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium text-gray-800 dark:text-gray-100"
                            placeholder="Your Phone"
                            />
                        </div>
                    </div>

                    <div className="group">
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 ml-1">Email</label>
                        <div className="relative opacity-70">
                            <Mail className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                            <input
                            type="email"
                            value={user.email || ''}
                            disabled
                            className="pl-11 w-full p-3.5 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-xl font-medium text-gray-500 cursor-not-allowed"
                            />
                            <Lock className="absolute right-4 top-3.5 h-4 w-4 text-gray-400" />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-slate-700 flex justify-end">
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="px-5 py-2.5 bg-gray-900 dark:bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-gray-800 dark:hover:bg-indigo-500 transition-colors disabled:opacity-50 flex items-center shadow-lg shadow-gray-200 dark:shadow-indigo-500/20"
                        >
                            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                            Save Details
                        </button>
                    </div>
                </div>
             </div>
        </div>

        {/* Right Column: Achievements & Badges */}
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-slate-700 h-full">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                    <div className="flex items-center space-x-3">
                         <div className="p-2.5 bg-amber-100 dark:bg-amber-900/30 rounded-xl">
                            <Award className="w-5 h-5 text-amber-600 dark:text-amber-500" />
                         </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Badges & Achievements</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {user.badges.length}/{ALL_BADGES.length} Unlocked
                            </p>
                        </div>
                    </div>
                    {/* Level Progress */}
                    <div className="w-full sm:w-auto flex items-center gap-3 bg-gray-50 dark:bg-slate-700/50 p-2 rounded-xl">
                        <div className="text-xs font-bold text-gray-500 dark:text-gray-300 px-1">Lvl {currentLevel}</div>
                        <div className="w-32 h-2.5 bg-gray-200 dark:bg-slate-600 rounded-full overflow-hidden">
                             <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: `${progressToNext}%` }}></div>
                        </div>
                        <div className="text-xs font-bold text-gray-400 px-1">Lvl {currentLevel + 1}</div>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {ALL_BADGES.map((badge) => {
                        const isUnlocked = user.badges.includes(badge.id);
                        return (
                            <div 
                                key={badge.id} 
                                className={`relative overflow-hidden rounded-2xl border-2 transition-all duration-300 group hover:-translate-y-1
                                ${isUnlocked 
                                    ? `bg-white dark:bg-slate-800 ${badge.color.split(' ')[2]} border-transparent shadow-sm hover:shadow-md` 
                                    : 'bg-gray-50 dark:bg-slate-900 border-dashed border-gray-200 dark:border-slate-700 opacity-60 hover:opacity-80'}`}
                            >
                                <div className="p-5 flex flex-col items-center text-center h-full relative z-10">
                                    <div className={`w-14 h-14 mb-3 rounded-2xl flex items-center justify-center text-3xl transition-transform duration-500 shadow-sm
                                        ${isUnlocked 
                                            ? `${badge.color} group-hover:scale-110 group-hover:rotate-6` 
                                            : 'bg-gray-200 dark:bg-slate-700 text-gray-400 grayscale'}`}>
                                        {badge.icon}
                                    </div>
                                    
                                    <h4 className={`text-sm font-bold mb-1 ${isUnlocked ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                                        {badge.label}
                                    </h4>
                                    
                                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium leading-tight px-2">
                                        {badge.desc}
                                    </p>
                                    
                                    {/* Locked Overlay Icon */}
                                    {!isUnlocked && (
                                        <div className="absolute top-2 right-2 text-gray-300 dark:text-slate-600">
                                            <Lock className="w-3.5 h-3.5" />
                                        </div>
                                    )}
                                    
                                    {/* Unlocked Check */}
                                    {isUnlocked && (
                                        <div className="absolute top-2 right-2 text-green-500 dark:text-green-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <CheckCircle className="w-3.5 h-3.5" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};

export default Profile;