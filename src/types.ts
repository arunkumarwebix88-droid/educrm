export type UserRole = 
  | 'super_admin' 
  | 'branch_admin' 
  | 'receptionist' 
  | 'counsellor' 
  | 'admission_manager' 
  | 'marksheet_dept' 
  | 'social_media';

export type StudentStatus = 
  | 'registered' 
  | 'counselling' 
  | 'admission_pending' 
  | 'admitted' 
  | 'passed' 
  | 'marksheet_issued' 
  | 'review_completed';

export interface Branch {
  id: string;
  name: string;
  location: string;
  code: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  branchId?: string;
  name: string;
}

export interface Student {
  id: string;
  studentId: string;
  name: string;
  phone: string;
  address: string;
  class: string;
  courseInterest: string;
  branchId: string;
  leadSource: string;
  status: StudentStatus;
  createdAt: any;
  assignedCounsellorId?: string;
}

export interface CounsellingLog {
  id: string;
  studentId: string;
  counsellorId: string;
  notes: string;
  interestLevel: 'low' | 'medium' | 'high';
  courseSuggested: string;
  timestamp: any;
}

export interface AdmissionRecord {
  id: string;
  studentId: string;
  documents: string[];
  paymentAmount: number;
  receiptNo: string;
  timestamp: any;
}

export interface ReviewRecord {
  id: string;
  studentId: string;
  videoReviewTaken: boolean;
  remarks: string;
  reasonIfNotTaken?: string;
  timestamp: any;
}

export interface Notification {
  id: string;
  targetRole: UserRole;
  targetBranchId?: string;
  message: string;
  studentId?: string;
  read: boolean;
  timestamp: any;
}
