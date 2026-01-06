export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  role: 'student' | 'admin';
  status?: 'active' | 'suspended'; // Added for Ban Check
  assignedClass?: string; // e.g. "Grade 10"
  assignedDivision?: string; // e.g. "A"
  joinedAt?: string; 
  isOnline?: boolean;
  lastSeen?: string;
  lastLogin?: string; // Added for Heartbeat
  badges: string[];
  stats: {
    examsTaken: number;
    averageScore: number;
    resourcesViewed: number;
  };
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  date: string;
  priority: 'low' | 'medium' | 'high';
  isPinned?: boolean;
}

export interface Resource {
  id: string;
  title: string;
  type: 'pdf' | 'image';
  url: string;
  isProtected: boolean;
  downloadable?: boolean; 
  canDownload?: boolean; // Added alias to support Admin App field
  category: string;
  targetClass?: string; // Optional filtering
  targetDivision?: string; // Optional filtering
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number; 
  explanation?: string; 
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  questionCount: number;
  questions: Question[]; 
  totalMarks: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  scheduledDate?: string; 
  isPublished?: boolean; // Added to filter exams
  maxAttempts?: number; // Added to limit attempts
  targetClass?: string; // Optional filtering
  targetDivision?: string; // Optional filtering
}

export interface ExamResult {
  id: string;
  studentId?: string; 
  studentName?: string; 
  studentEmail?: string; 
  examId: string;
  examTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  date: string;
  answers: number[]; 
  timeTaken?: number; 
  timeTakenSeconds?: number; // Strictly adhere to prompt
  submittedAt?: string; // Strictly adhere to prompt
  questions?: Question[]; 
}

export interface HelpRequest {
  id?: string; // Added id for list rendering
  studentId: string;
  studentName: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved' | 'closed'; // Expanded status types
  createdAt: any;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  EXAM_CENTER = 'EXAM_CENTER',
  RESOURCE_LIBRARY = 'RESOURCE_LIBRARY',
  PROFILE = 'PROFILE',
  RESULTS = 'RESULTS',
  HISTORY = 'HISTORY',
  SETTINGS = 'SETTINGS',
  SUPPORT = 'SUPPORT',
}