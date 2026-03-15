import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { doc, getDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Student, CounsellingLog, AdmissionRecord, ReviewRecord, Branch } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { 
  User, Phone, MapPin, GraduationCap, BookOpen, 
  Calendar, ArrowLeft, Building2, ClipboardList, 
  CheckCircle2, AlertCircle, FileText, Video, IndianRupee
} from 'lucide-react';
import { format } from 'date-fns';

export const StudentDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [logs, setLogs] = useState<CounsellingLog[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [review, setReview] = useState<ReviewRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        // Fetch Student
        const studentDoc = await getDoc(doc(db, 'students', id));
        if (!studentDoc.exists()) {
          setLoading(false);
          return;
        }
        const studentData = { id: studentDoc.id, ...studentDoc.data() } as Student;
        setStudent(studentData);

        // Fetch Branch
        const branchDoc = await getDoc(doc(db, 'branches', studentData.branchId));
        if (branchDoc.exists()) {
          setBranch({ id: branchDoc.id, ...branchDoc.data() } as Branch);
        }

        // Fetch Counselling Logs
        const logsQuery = query(
          collection(db, 'counselling_logs'), 
          where('studentId', '==', id),
          orderBy('timestamp', 'desc')
        );
        const logsSnap = await getDocs(logsQuery);
        setLogs(logsSnap.docs.map(d => ({ id: d.id, ...d.data() } as CounsellingLog)));

        // Fetch Admissions (Payment History)
        const admissionQuery = query(
          collection(db, 'admissions'), 
          where('studentId', '==', id),
          orderBy('timestamp', 'desc')
        );
        const admissionSnap = await getDocs(admissionQuery);
        setAdmissions(admissionSnap.docs.map(d => ({ id: d.id, ...d.data() } as AdmissionRecord)));

        // Fetch Review
        const reviewQuery = query(collection(db, 'reviews'), where('studentId', '==', id));
        const reviewSnap = await getDocs(reviewQuery);
        if (!reviewSnap.empty) {
          setReview({ id: reviewSnap.docs[0].id, ...reviewSnap.docs[0].data() } as ReviewRecord);
        }

      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `students/${id}`);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-16 h-16 text-stone-300 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-stone-900">Student not found</h2>
        <button onClick={() => navigate(-1)} className="mt-4 text-emerald-600 font-semibold flex items-center gap-2 mx-auto">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-stone-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-stone-600" />
        </button>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-stone-900">{student.name}</h1>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 uppercase tracking-wider">
              {student.status.replace('_', ' ')}
            </span>
          </div>
          <p className="text-stone-500 font-mono text-sm">{student.studentId}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Profile Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" /> Basic Information
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-stone-400 mt-1" />
                <div>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">Phone</p>
                  <p className="text-stone-900 font-medium">{student.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-stone-400 mt-1" />
                <div>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">Address</p>
                  <p className="text-stone-900 font-medium">{student.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-stone-400 mt-1" />
                <div>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">Class</p>
                  <p className="text-stone-900 font-medium">{student.class}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <BookOpen className="w-4 h-4 text-stone-400 mt-1" />
                <div>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">Course Interest</p>
                  <p className="text-stone-900 font-medium">{student.courseInterest}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="w-4 h-4 text-stone-400 mt-1" />
                <div>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">Branch</p>
                  <p className="text-stone-900 font-medium">{branch?.name || '...'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-stone-400 mt-1" />
                <div>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">Registered On</p>
                  <p className="text-stone-900 font-medium">
                    {student.createdAt ? format(student.createdAt.toDate(), 'MMMM dd, yyyy') : '...'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Billing & Payment Summary */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-emerald-600" /> Billing Summary
            </h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-stone-50 rounded-xl">
                <span className="text-sm text-stone-500">Total Fees</span>
                <span className="font-bold text-stone-900">₹{student.totalFees?.toLocaleString() || 0}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-xl">
                <span className="text-sm text-emerald-600">Total Paid</span>
                <span className="font-bold text-emerald-700">₹{student.paidAmount?.toLocaleString() || 0}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-xl">
                <span className="text-sm text-red-600">Balance Due</span>
                <span className="font-bold text-red-700">₹{((student.totalFees || 0) - (student.paidAmount || 0)).toLocaleString()}</span>
              </div>
            </div>

            {admissions.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-stone-100">
                <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">Payment History</p>
                {admissions.map(payment => (
                  <div key={payment.id} className="flex justify-between items-center text-sm p-2 hover:bg-stone-50 rounded-lg transition-colors">
                    <div>
                      <p className="font-bold text-stone-900">₹{payment.paymentAmount.toLocaleString()}</p>
                      <p className="text-[10px] text-stone-400 font-mono">{payment.receiptNo}</p>
                    </div>
                    <p className="text-[10px] text-stone-500">
                      {payment.timestamp ? format(payment.timestamp.toDate(), 'MMM dd, yy') : '...'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Social Media Review if exists */}
          {review && (
            <div className="bg-stone-900 rounded-3xl p-6 text-white space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Video className="w-5 h-5 text-emerald-400" /> Review Status
              </h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${review.videoReviewTaken ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span className="font-medium">{review.videoReviewTaken ? 'Video Review Taken' : 'Review Not Taken'}</span>
                </div>
                {review.remarks && (
                  <p className="text-sm text-stone-400 italic">"{review.remarks}"</p>
                )}
                {review.reasonIfNotTaken && (
                  <p className="text-xs text-red-400">Reason: {review.reasonIfNotTaken}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Timeline/Logs */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm">
            <h3 className="text-xl font-bold text-stone-900 mb-8 flex items-center gap-2">
              <ClipboardList className="w-6 h-6 text-emerald-600" /> Counselling History
            </h3>

            {logs.length === 0 ? (
              <div className="text-center py-12 bg-stone-50 rounded-2xl border border-dashed border-stone-200">
                <FileText className="w-12 h-12 text-stone-300 mx-auto mb-2" />
                <p className="text-stone-500">No counselling logs found for this student.</p>
              </div>
            ) : (
              <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-emerald-500 before:via-stone-200 before:to-transparent">
                {logs.map((log) => (
                  <div key={log.id} className="relative pl-12">
                    <div className="absolute left-0 top-0 w-10 h-10 bg-white border-2 border-emerald-500 rounded-full flex items-center justify-center z-10">
                      <div className="w-3 h-3 bg-emerald-500 rounded-full" />
                    </div>
                    <div className="bg-stone-50 rounded-2xl p-6 border border-stone-100">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            log.interestLevel === 'high' ? 'bg-emerald-100 text-emerald-700' :
                            log.interestLevel === 'medium' ? 'bg-amber-100 text-amber-700' :
                            'bg-stone-100 text-stone-700'
                          }`}>
                            {log.interestLevel} Interest
                          </span>
                          <h4 className="font-bold text-stone-900 mt-1">{log.courseSuggested}</h4>
                        </div>
                        <span className="text-xs text-stone-400 font-medium">
                          {log.timestamp ? format(log.timestamp.toDate(), 'MMM dd, yyyy HH:mm') : '...'}
                        </span>
                      </div>
                      <p className="text-stone-600 text-sm leading-relaxed whitespace-pre-wrap">
                        {log.notes}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
