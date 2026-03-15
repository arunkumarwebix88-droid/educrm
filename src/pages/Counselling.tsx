import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { createNotification, updateStudentStatus } from '../services/api';
import { Student, CounsellingLog } from '../types';
import { useAuth } from '../components/AuthGuard';
import { MessageSquare, User, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export const Counselling: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    notes: '',
    interestLevel: 'medium' as 'low' | 'medium' | 'high',
    courseSuggested: ''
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

  const handleStartCounselling = async (student: Student) => {
    setSelectedStudent(student);
    await updateStudentStatus(student.id, 'counselling');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setLoading(true);

    try {
      await addDoc(collection(db, 'counselling_logs'), {
        studentId: selectedStudent.id,
        counsellorId: user?.uid,
        ...formData,
        timestamp: serverTimestamp()
      });

      await updateStudentStatus(selectedStudent.id, 'admission_pending');
      await createNotification('admission_manager', `Student ${selectedStudent.name} ready for admission`, selectedStudent.branchId, selectedStudent.id);

      setSelectedStudent(null);
      setFormData({ notes: '', interestLevel: 'medium', courseSuggested: '' });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Waiting List */}
      <div className="lg:col-span-1 space-y-4">
        <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-emerald-600" /> Waiting List
        </h3>
        <div className="space-y-3">
          {students.length === 0 && (
            <div className="bg-stone-50 border border-dashed border-stone-200 rounded-2xl p-8 text-center">
              <p className="text-stone-400 text-sm">No students waiting</p>
            </div>
          )}
          {students.map((student) => (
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
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  student.status === 'counselling' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {student.status}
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

      {/* Counselling Form */}
      <div className="lg:col-span-2">
        {selectedStudent ? (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-8 bg-stone-50 border-b border-stone-200">
              <h2 className="text-2xl font-bold text-stone-900">Counselling Session</h2>
              <p className="text-stone-500">Student: <span className="text-emerald-600 font-semibold">{selectedStudent.name}</span> ({selectedStudent.studentId})</p>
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
