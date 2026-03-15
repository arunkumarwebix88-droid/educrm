import { collection, addDoc, serverTimestamp, query, where, onSnapshot, doc, updateDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Student, StudentStatus, Notification, UserRole } from '../types';

export const sendWhatsApp = async (phone: string, message: string) => {
  try {
    const response = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message }),
    });
    return await response.json();
  } catch (error) {
    console.error('WhatsApp Error:', error);
    return { success: false };
  }
};

export const createNotification = async (
  targetRole: UserRole, 
  message: string, 
  branchId?: string, 
  studentId?: string
) => {
  await addDoc(collection(db, 'notifications'), {
    targetRole,
    targetBranchId: branchId || '',
    message,
    studentId: studentId || '',
    read: false,
    timestamp: serverTimestamp(),
  });
};

export const registerStudent = async (studentData: Omit<Student, 'id' | 'studentId' | 'status' | 'createdAt'>) => {
  const studentId = `STU${Math.floor(100000 + Math.random() * 900000)}`;
  
  const docRef = await addDoc(collection(db, 'students'), {
    ...studentData,
    studentId,
    status: 'registered',
    createdAt: serverTimestamp(),
  });

  // Automation: WhatsApp (Non-blocking)
  sendWhatsApp(studentData.phone, `Welcome ${studentData.name} to EduFlow Pro! Your ID is ${studentId}. A counsellor will contact you soon.`).catch(console.error);

  // Automation: Notification (Non-blocking)
  createNotification('counsellor', `New student registered: ${studentData.name}`, studentData.branchId, docRef.id).catch(console.error);
  createNotification('branch_admin', `New student registered: ${studentData.name}`, studentData.branchId, docRef.id).catch(console.error);

  return docRef.id;
};

export const updateStudentStatus = async (id: string, status: StudentStatus) => {
  await updateDoc(doc(db, 'students', id), { status });
};
