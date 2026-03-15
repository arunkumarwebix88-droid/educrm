import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { createNotification, updateStudentStatus } from '../services/api';
import { Student } from '../types';
import { useAuth } from '../components/AuthGuard';
import { CreditCard, Upload, CheckCircle2, FileText, IndianRupee } from 'lucide-react';

export const Admission: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    paymentAmount: '',
    receiptNo: `REC-${Date.now().toString().slice(-6)}`,
    documents: [] as string[]
  });

  useEffect(() => {
    if (!user) return;

    const q = user.role === 'super_admin'
      ? query(
          collection(db, 'students'), 
          where('status', '==', 'admission_pending')
        )
      : user.branchId 
        ? query(
            collection(db, 'students'), 
            where('status', '==', 'admission_pending'),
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
      await addDoc(collection(db, 'admissions'), {
        studentId: selectedStudent.id,
        paymentAmount: Number(formData.paymentAmount),
        receiptNo: formData.receiptNo,
        documents: ['doc_placeholder_url'], // Mock upload
        timestamp: serverTimestamp()
      });

      await updateStudentStatus(selectedStudent.id, 'admitted');
      await createNotification('marksheet_dept', `Student ${selectedStudent.name} admitted. Awaiting exam results.`, selectedStudent.branchId, selectedStudent.id);

      setSelectedStudent(null);
      setFormData({ paymentAmount: '', receiptNo: `REC-${Date.now().toString().slice(-6)}`, documents: [] });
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
          <FileText className="w-5 h-5 text-emerald-600" /> Pending Admissions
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
            <div className="p-8 bg-stone-50 border-b border-stone-200">
              <h2 className="text-2xl font-bold text-stone-900">Complete Admission</h2>
              <p className="text-stone-500">Student: <span className="text-emerald-600 font-semibold">{selectedStudent.name}</span></p>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-emerald-600" /> Payment Amount
                  </label>
                  <input
                    required
                    type="number"
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-lg font-bold"
                    placeholder="0.00"
                    value={formData.paymentAmount}
                    onChange={e => setFormData({...formData, paymentAmount: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Receipt Number</label>
                  <input
                    readOnly
                    className="w-full px-4 py-3 bg-stone-100 border border-stone-200 rounded-xl outline-none text-stone-500 font-mono"
                    value={formData.receiptNo}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-bold text-stone-700">Required Documents</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {['ID Proof', 'Previous Marksheet', 'Passport Photo'].map(doc => (
                    <div key={doc} className="flex items-center justify-between p-4 bg-stone-50 border border-stone-200 rounded-xl">
                      <span className="text-sm text-stone-600 font-medium">{doc}</span>
                      <button type="button" className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">
                        <Upload className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                {loading ? 'Processing...' : 'Confirm Admission & Generate Receipt'}
              </button>
            </form>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-white rounded-3xl border border-dashed border-stone-200 p-12 text-center">
            <CreditCard className="w-12 h-12 text-stone-300 mb-4" />
            <h3 className="text-xl font-bold text-stone-900 mb-2">Ready for Payment</h3>
            <p className="text-stone-500">Select a student from the pending list to record payment and documents.</p>
          </div>
        )}
      </div>
    </div>
  );
};
