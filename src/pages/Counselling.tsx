import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { createNotification, updateStudentStatus } from '../services/api';
import { Student, CounsellingLog } from '../types';
import { useAuth } from '../components/AuthGuard';
import { MessageSquare, User, Clock, CheckCircle2, AlertCircle, ExternalLink, Hand } from 'lucide-react';
import { format } from 'date-fns';
import { sendWhatsAppMessage, getProcessMessage } from '../services/whatsappService';

export const Counselling: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    notes: '',
    interestLevel: 'medium' as 'low' | 'medium' | 'high',
    courseSuggested: '',
    totalFees: ''
  });

  useEffect(() => {
    if (!user) return;

    const q = user.role === 'super_admin'
      ? query(
          collection(db, 'students'), 
          where('status', 'in', ['registered', 'counselling'])
        )
      : user.branchId 
        ? query(
            collection(db, 'students'), 
            where('status', 'in', ['registered', 'counselling']),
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

  const handleClaim = async (student: Student) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'students', student.id), {
        status: 'counselling',
        assignedCounsellorId: user.uid,
        assignedCounsellorName: user.name
      });
      setSelectedStudent({
        ...student,
        status: 'counselling',
        assignedCounsellorId: user.uid,
        assignedCounsellorName: user.name
      });
    } catch (error) {
      console.error("Error claiming student:", error);
    }
  };

  const handleStartCounselling = (student: Student) => {
    setSelectedStudent(student);
  };

  const unclaimedStudents = students.filter(s => !s.assignedCounsellorId);
  const myStudents = students.filter(s => s.assignedCounsellorId === user?.uid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setLoading(true);

    try {
      await addDoc(collection(db, 'counselling_logs'), {
        studentId: selectedStudent.id,
        counsellorId: user?.uid,
        notes: formData.notes,
        interestLevel: formData.interestLevel,
        courseSuggested: formData.courseSuggested,
        timestamp: serverTimestamp()
      });

      await updateDoc(doc(db, 'students', selectedStudent.id), {
        status: 'admission_pending',
        totalFees: Number(formData.totalFees) || 0
      });
      
      await createNotification('admission_manager', `Student ${selectedStudent.name} ready for admission. Suggested Fees: ₹${formData.totalFees}`, selectedStudent.branchId, selectedStudent.id);
      await createNotification('branch_admin', `Counselling completed for ${selectedStudent.name}. Sent to Admission.`, selectedStudent.branchId, selectedStudent.id);

      setSelectedStudent(null);
      setFormData({ notes: '', interestLevel: 'medium', courseSuggested: '', totalFees: '' });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Sidebar List */}
      <div className="lg:col-span-1 space-y-8">
        {/* My Active Sessions */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" /> My Active Sessions
          </h3>
          <div className="space-y-3">
            {myStudents.length === 0 && (
              <div className="bg-stone-50 border border-dashed border-stone-200 rounded-2xl p-6 text-center">
                <p className="text-stone-400 text-xs font-medium">No active sessions</p>
              </div>
            )}
            {myStudents.map((student) => (
              <div 
                key={student.id}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  selectedStudent?.id === student.id 
                    ? 'bg-emerald-50 border-emerald-200 shadow-sm' 
                    : 'bg-white border-stone-200 hover:border-emerald-200'
                }`}
                onClick={() => handleStartCounselling(student)}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-stone-900">{student.name}</h4>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                    Active
                  </span>
                </div>
                <div className="text-xs text-stone-500 space-y-1">
                  <p className="flex items-center gap-1"><User className="w-3 h-3" /> {student.class}</p>
                  <p className="flex items-center gap-1"><MessageSquare className="w-3 h-3" /> {student.courseInterest}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Waiting List (Unclaimed) */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600" /> Waiting List (Unclaimed)
          </h3>
          <div className="space-y-3">
            {unclaimedStudents.length === 0 && (
              <div className="bg-stone-50 border border-dashed border-stone-200 rounded-2xl p-6 text-center">
                <p className="text-stone-400 text-xs font-medium">No students waiting</p>
              </div>
            )}
            {unclaimedStudents.map((student) => (
              <div 
                key={student.id}
                className="p-4 rounded-2xl border border-stone-200 bg-white hover:border-amber-200 transition-all group"
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-stone-900">{student.name}</h4>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClaim(student);
                    }}
                    className="flex items-center gap-1 px-3 py-1 bg-amber-600 text-white text-[10px] font-bold rounded-lg hover:bg-amber-700 transition-all shadow-sm shadow-amber-100"
                  >
                    <Hand className="w-3 h-3" /> Claim
                  </button>
                </div>
                <div className="text-xs text-stone-500 space-y-1">
                  <p className="flex items-center gap-1"><User className="w-3 h-3" /> {student.class}</p>
                  <p className="flex items-center gap-1"><MessageSquare className="w-3 h-3" /> {student.courseInterest}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Counselling Form */}
      <div className="lg:col-span-2">
        {selectedStudent ? (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-8 bg-stone-50 border-b border-stone-200 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-stone-900">Counselling Session</h2>
                <p className="text-stone-500">Student: <span className="text-emerald-600 font-semibold">{selectedStudent.name}</span> ({selectedStudent.studentId})</p>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  type="button"
                  onClick={() => sendWhatsAppMessage(selectedStudent.phone, getProcessMessage(selectedStudent.name, 'Admission & Fee Payment'))}
                  className="flex items-center gap-2 text-sm font-bold text-emerald-600 hover:bg-emerald-50 transition-colors bg-white px-4 py-2 rounded-xl border border-emerald-200 shadow-sm"
                  title="Send WhatsApp Notification"
                >
                  <MessageSquare className="w-4 h-4" />
                  Notify
                </button>
                <Link 
                  to={`/student/${selectedStudent.id}`}
                  className="flex items-center gap-2 text-sm font-bold text-stone-500 hover:text-emerald-600 transition-colors bg-white px-4 py-2 rounded-xl border border-stone-200 shadow-sm"
                >
                  View Full Profile
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Interest Level</label>
                <div className="flex gap-4">
                  {['low', 'medium', 'high'].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setFormData({...formData, interestLevel: level as any})}
                      className={`flex-1 py-3 rounded-xl font-bold capitalize transition-all border ${
                        formData.interestLevel === level 
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' 
                          : 'bg-white text-stone-500 border-stone-200 hover:border-emerald-200'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Course Suggested</label>
                <input
                  required
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="e.g. Advanced Web Development"
                  value={formData.courseSuggested}
                  onChange={e => setFormData({...formData, courseSuggested: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Total Fees Agreed (₹)</label>
                <input
                  required
                  type="number"
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold"
                  placeholder="e.g. 15000"
                  value={formData.totalFees}
                  onChange={e => setFormData({...formData, totalFees: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Counselling Notes</label>
                <textarea
                  required
                  rows={6}
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Enter detailed notes about the student's requirements and background..."
                  value={formData.notes}
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="flex-1 py-4 border border-stone-200 text-stone-600 font-bold rounded-2xl hover:bg-stone-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {loading ? 'Saving...' : 'Send to Admission'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-white rounded-3xl border border-dashed border-stone-200 p-12 text-center">
            <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mb-6">
              <AlertCircle className="w-10 h-10 text-stone-300" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-2">No Student Selected</h3>
            <p className="text-stone-500 max-w-xs">Select a student from the waiting list on the left to start a counselling session.</p>
          </div>
        )}
      </div>
    </div>
  );
};
