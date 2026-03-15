import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { createNotification, updateStudentStatus, sendWhatsApp } from '../services/api';
import { Student } from '../types';
import { useAuth } from '../components/AuthGuard';
import { FileCheck, ShieldCheck, Send, CheckCircle2 } from 'lucide-react';

export const Marksheet: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;

    const q = user.role === 'super_admin'
      ? query(
          collection(db, 'students'), 
          where('status', '==', 'admitted')
        )
      : user.branchId 
        ? query(
            collection(db, 'students'), 
            where('status', '==', 'admitted'),
            where('branchId', '==', user.branchId)
          )
        : null;

    if (!q) {
      setStudents([]);
      return;
    }

    const unsub = onSnapshot(q, (snapshot) => {
      setStudents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)));
    });

    return () => unsub();
  }, [user]);

  const handleSendOtp = async () => {
    if (!selectedStudent) return;
    setLoading(true);
    // Mock OTP sending
    const mockOtp = Math.floor(1000 + Math.random() * 9000).toString();
    console.log(`[OTP Mock] Sent to ${selectedStudent.phone}: ${mockOtp}`);
    await sendWhatsApp(selectedStudent.phone, `Your OTP for marksheet verification is ${mockOtp}. Valid for 10 minutes.`);
    setOtpSent(true);
    setLoading(false);
  };

  const handleVerifyAndIssue = async () => {
    if (!selectedStudent) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'marksheet_logs'), {
        studentId: selectedStudent.id,
        issuedBy: user?.uid,
        timestamp: serverTimestamp()
      });

      await updateStudentStatus(selectedStudent.id, 'marksheet_issued');
      await createNotification('social_media', `Student ${selectedStudent.name} received marksheet. Ready for review.`, selectedStudent.branchId, selectedStudent.id);

      setSelectedStudent(null);
      setOtpSent(false);
      setOtp('');
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-4">
        <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
          <FileCheck className="w-5 h-5 text-emerald-600" /> Students Passed
        </h3>
        <div className="space-y-3">
          {students.map((student) => (
            <div 
              key={student.id}
              className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                selectedStudent?.id === student.id 
                  ? 'bg-emerald-50 border-emerald-200 shadow-sm' 
                  : 'bg-white border-stone-200 hover:border-emerald-200'
              }`}
              onClick={() => {
                setSelectedStudent(student);
                setOtpSent(false);
              }}
            >
              <h4 className="font-bold text-stone-900">{student.name}</h4>
              <p className="text-xs text-stone-500 mt-1">{student.studentId}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2">
        {selectedStudent ? (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-8 bg-stone-50 border-b border-stone-200">
              <h2 className="text-2xl font-bold text-stone-900">Marksheet Verification</h2>
              <p className="text-stone-500">Student: <span className="text-emerald-600 font-semibold">{selectedStudent.name}</span></p>
            </div>
            <div className="p-8 space-y-8">
              {!otpSent ? (
                <div className="text-center py-12">
                  <ShieldCheck className="w-16 h-16 text-emerald-100 mx-auto mb-6" />
                  <h3 className="text-xl font-bold text-stone-900 mb-2">Security Verification Required</h3>
                  <p className="text-stone-500 mb-8 max-w-sm mx-auto">To issue the marksheet, we need to verify the student's identity via OTP sent to their registered phone number.</p>
                  <button
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg flex items-center gap-2 mx-auto"
                  >
                    <Send className="w-5 h-5" />
                    {loading ? 'Sending...' : 'Send OTP to Student'}
                  </button>
                </div>
              ) : (
                <div className="max-w-sm mx-auto space-y-6">
                  <div className="space-y-2 text-center">
                    <label className="text-sm font-bold text-stone-700">Enter 4-Digit OTP</label>
                    <input
                      type="text"
                      maxLength={4}
                      className="w-full text-center text-4xl font-bold tracking-[1em] py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={otp}
                      onChange={e => setOtp(e.target.value)}
                    />
                    <p className="text-xs text-stone-400 mt-2">OTP sent to {selectedStudent.phone}</p>
                  </div>
                  <button
                    onClick={handleVerifyAndIssue}
                    disabled={loading || otp.length !== 4}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    {loading ? 'Verifying...' : 'Verify & Issue Marksheet'}
                  </button>
                  <button 
                    onClick={() => setOtpSent(false)}
                    className="w-full text-sm text-stone-400 hover:text-stone-600 font-medium"
                  >
                    Resend OTP
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-white rounded-3xl border border-dashed border-stone-200 p-12 text-center">
            <FileCheck className="w-12 h-12 text-stone-300 mb-4" />
            <h3 className="text-xl font-bold text-stone-900 mb-2">Issue Certificates</h3>
            <p className="text-stone-500">Select a student who has passed their exam to start the verification process.</p>
          </div>
        )}
      </div>
    </div>
  );
};
