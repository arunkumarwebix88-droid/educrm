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
  phone?: string;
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
  assignedCounsellorName?: string;
  totalFees?: number;
  paidAmount?: number;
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
  paymentAmount: number;
  totalFees: number;
  balance: number;
  receiptNo: string;
  paymentMethod: string;
  timestamp: any;
  documents?: string[];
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

export interface BrandSettings {
  name: string;
  address: string;
  phone: string;
  logoUrl: string;
}
