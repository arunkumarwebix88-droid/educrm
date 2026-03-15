import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { updateStudentStatus } from '../services/api';
import { Student } from '../types';
import { useAuth } from '../components/AuthGuard';
import { Share2, Video, MessageSquare, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

export const SocialMedia: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    videoReviewTaken: true,
    remarks: '',
    reasonIfNotTaken: ''
  });

  useEffect(() => {
    if (!user) return;

    const q = user.role === 'super_admin'
      ? query(
          collection(db, 'students'), 
          where('status', '==', 'marksheet_issued')
        )
      : user.branchId 
        ? query(
            collection(db, 'students'), 
            where('status', '==', 'marksheet_issued'),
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setLoading(true);

    try {
      await addDoc(collection(db, 'reviews'), {
        studentId: selectedStudent.id,
        ...formData,
        timestamp: serverTimestamp()
      });

      await updateStudentStatus(selectedStudent.id, 'review_completed');

      setSelectedStudent(null);
      setFormData({ videoReviewTaken: true, remarks: '', reasonIfNotTaken: '' });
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
          <Share2 className="w-5 h-5 text-emerald-600" /> Pending Reviews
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
              onClick={() => setSelectedStudent(student)}
            >
              <h4 className="font-bold text-stone-900">{student.name}</h4>
              <p className="text-xs text-stone-500 mt-1">{student.courseInterest}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2">
        {selectedStudent ? (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-8 bg-stone-50 border-b border-stone-200 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-stone-900">Social Media Review</h2>
                <p className="text-stone-500">Student: <span className="text-emerald-600 font-semibold">{selectedStudent.name}</span></p>
              </div>
              <Link 
                to={`/student/${selectedStudent.id}`}
                className="flex items-center gap-2 text-sm font-bold text-stone-500 hover:text-emerald-600 transition-colors bg-white px-4 py-2 rounded-xl border border-stone-200 shadow-sm"
              >
                View Full Profile
                <ExternalLink className="w-4 h-4" />
              </Link>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              <div className="space-y-4">
                <label className="text-sm font-bold text-stone-700">Video Review Taken?</label>
                <div className="flex gap-4">
                  {[true, false].map((val) => (
                    <button
                      key={val.toString()}
                      type="button"
                      onClick={() => setFormData({...formData, videoReviewTaken: val})}
                      className={`flex-1 py-4 rounded-2xl font-bold transition-all border flex items-center justify-center gap-2 ${
                        formData.videoReviewTaken === val 
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' 
                          : 'bg-white text-stone-500 border-stone-200 hover:border-emerald-200'
                      }`}
                    >
                      {val ? <Video className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                      {val ? 'Yes, Taken' : 'No, Not Taken'}
                    </button>
                  ))}
                </div>
              </div>

              {formData.videoReviewTaken ? (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-600" /> Remarks
                  </label>
                  <textarea
                    required
                    rows={4}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="Enter student feedback and review details..."
                    value={formData.remarks}
                    onChange={e => setFormData({...formData, remarks: e.target.value})}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Reason for not taking review</label>
                  <textarea
                    required
                    rows={4}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Student was in a hurry, Student refused..."
                    value={formData.reasonIfNotTaken}
                    onChange={e => setFormData({...formData, reasonIfNotTaken: e.target.value})}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                {loading ? 'Saving...' : 'Complete Review Pipeline'}
              </button>
            </form>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-white rounded-3xl border border-dashed border-stone-200 p-12 text-center">
            <Share2 className="w-12 h-12 text-stone-300 mb-4" />
            <h3 className="text-xl font-bold text-stone-900 mb-2">Final Review Step</h3>
            <p className="text-stone-500">Select a student who has received their marksheet to record their social media review.</p>
          </div>
        )}
      </div>
    </div>
  );
};
