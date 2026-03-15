import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, addDoc, serverTimestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { createNotification, updateStudentStatus } from '../services/api';
import { Student, AdmissionRecord, Branch, BrandSettings } from '../types';
import { useAuth } from '../components/AuthGuard';
import { CreditCard, Upload, CheckCircle2, FileText, IndianRupee, ExternalLink, Printer, X, Phone, MapPin, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { sendWhatsAppMessage, getProcessMessage } from '../services/whatsappService';

export const Admission: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [brandSettings, setBrandSettings] = useState<BrandSettings>({
    name: 'EduFlow Pro',
    address: '',
    phone: '',
    logoUrl: ''
  });
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);
  const [showReceipt, setShowReceipt] = useState<AdmissionRecord | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    paymentAmount: '',
    receiptNo: `REC-${Date.now().toString().slice(-6)}`,
    paymentMethod: 'Cash',
    totalFees: 0
  });

  useEffect(() => {
    if (!user) return;

    const q = user.role === 'super_admin'
      ? query(
          collection(db, 'students'), 
          where('status', 'in', ['admission_pending', 'admitted'])
        )
      : user.branchId 
        ? query(
            collection(db, 'students'), 
            where('status', 'in', ['admission_pending', 'admitted']),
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

    const unsubBranches = onSnapshot(collection(db, 'branches'), (snapshot) => {
      setBranches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch)));
    });

    const unsubBrand = onSnapshot(doc(db, 'settings', 'brand'), (docSnap) => {
      if (docSnap.exists()) {
        setBrandSettings(docSnap.data() as BrandSettings);
      }
    });

    return () => {
      unsub();
      unsubBranches();
      unsubBrand();
    };
  }, [user]);

  useEffect(() => {
    if (selectedStudent) {
      setFormData(prev => ({
        ...prev,
        totalFees: selectedStudent.totalFees || 0,
        paymentAmount: ''
      }));
    }
  }, [selectedStudent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setLoading(true);

    const paid = Number(formData.paymentAmount);
    const total = Number(formData.totalFees);
    const currentPaid = selectedStudent.paidAmount || 0;
    const newPaidTotal = currentPaid + paid;
    const balance = total - newPaidTotal;

    try {
      const admissionData = {
        studentId: selectedStudent.id,
        paymentAmount: paid,
        totalFees: total,
        balance: balance,
        receiptNo: formData.receiptNo,
        paymentMethod: formData.paymentMethod,
        timestamp: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'admissions'), admissionData);

      await updateDoc(doc(db, 'students', selectedStudent.id), {
        status: balance <= 0 ? 'admitted' : 'admission_pending',
        paidAmount: increment(paid),
        totalFees: total
      });

      if (balance <= 0) {
        await createNotification('marksheet_dept', `Student ${selectedStudent.name} fully admitted. Awaiting exam results.`, selectedStudent.branchId, selectedStudent.id);
        await createNotification('social_media', `New admission: ${selectedStudent.name}. Ready for video review/remarks.`, selectedStudent.branchId, selectedStudent.id);
        await createNotification('branch_admin', `Admission completed for ${selectedStudent.name}. Fees fully paid.`, selectedStudent.branchId, selectedStudent.id);
      } else {
        await createNotification('branch_admin', `Partial payment received for ${selectedStudent.name}. Balance: ₹${balance}`, selectedStudent.branchId, selectedStudent.id);
      }

      setShowReceipt({ id: docRef.id, ...admissionData, timestamp: { toDate: () => new Date() } } as any);
      setSelectedStudent(null);
      setFormData({ 
        paymentAmount: '', 
        receiptNo: `REC-${Date.now().toString().slice(-6)}`, 
        paymentMethod: 'Cash',
        totalFees: 0 
      });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    const printContent = receiptRef.current;
    const student = students.find(s => s.id === showReceipt?.studentId);
    const branch = branches.find(b => b.id === student?.branchId);
    
    const windowUrl = 'about:blank';
    const uniqueName = new Date();
    const windowName = 'Print' + uniqueName.getTime();
    const printWindow = window.open(windowUrl, windowName, 'left=50000,top=50000,width=0,height=0');

    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Payment Receipt - ${showReceipt?.receiptNo}</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <style>
              @media print {
                body { padding: 10px; }
                .no-print { display: none; }
              }
            </style>
          </head>
          <body class="bg-white">
            <div class="max-w-md mx-auto p-6 border border-stone-200 rounded-2xl">
              <div class="text-center mb-6">
                <div class="flex flex-col items-center gap-2 mb-2">
                  ${brandSettings.logoUrl ? `<img src="${brandSettings.logoUrl}" alt="Logo" class="w-12 h-12 object-contain" />` : ''}
                  <h1 class="text-xl font-black text-emerald-600 uppercase tracking-tighter">${brandSettings.name}</h1>
                </div>
                <p class="text-[10px] text-stone-500 font-bold uppercase tracking-widest">Official Payment Receipt</p>
                <div class="mt-2 text-[10px] text-stone-400 space-y-0.5">
                  <p class="font-bold text-stone-600">${branch?.name || ''}</p>
                  <p>${branch?.location || brandSettings.address}</p>
                  <p>${branch?.phone || brandSettings.phone}</p>
                </div>
              </div>
              ${printContent?.innerHTML}
            </div>
            <script>
              window.onload = function() {
                window.print();
                window.close();
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative">
      <div className="lg:col-span-1 space-y-4">
        <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-emerald-600" /> Admissions & Billing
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
              <div className="flex justify-between items-start">
                <h4 className="font-bold text-stone-900">{student.name}</h4>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  (student.totalFees || 0) - (student.paidAmount || 0) <= 0 
                    ? 'bg-emerald-100 text-emerald-700' 
                    : 'bg-amber-100 text-amber-700'
                }`}>
                  {(student.totalFees || 0) - (student.paidAmount || 0) <= 0 ? 'Fully Paid' : 'Pending'}
                </span>
              </div>
              <div className="flex justify-between text-[10px] mt-2 text-stone-500">
                <span>Total: ₹{student.totalFees || 0}</span>
                <span>Paid: ₹{student.paidAmount || 0}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2">
        {selectedStudent ? (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-8 bg-stone-50 border-b border-stone-200 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-stone-900">Payment & Billing</h2>
                <p className="text-stone-500">Student: <span className="text-emerald-600 font-semibold">{selectedStudent.name}</span></p>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  type="button"
                  onClick={() => sendWhatsAppMessage(selectedStudent.phone, getProcessMessage(selectedStudent.name, 'Marksheet & Certificate Processing'))}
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
            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Total Fees (₹)</label>
                  <input
                    type="number"
                    className="w-full px-4 py-3 bg-stone-100 border border-stone-200 rounded-xl outline-none font-bold text-stone-600"
                    value={formData.totalFees}
                    onChange={e => setFormData({...formData, totalFees: Number(e.target.value)})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Already Paid (₹)</label>
                  <div className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl font-bold text-emerald-600">
                    ₹{selectedStudent.paidAmount || 0}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Current Balance (₹)</label>
                  <div className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl font-bold text-red-600">
                    ₹{formData.totalFees - (selectedStudent.paidAmount || 0)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-emerald-600" /> Amount to Pay Now
                  </label>
                  <input
                    required
                    type="number"
                    max={formData.totalFees - (selectedStudent.paidAmount || 0)}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-lg font-bold"
                    placeholder="0.00"
                    value={formData.paymentAmount}
                    onChange={e => setFormData({...formData, paymentAmount: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Payment Method</label>
                  <select
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    value={formData.paymentMethod}
                    onChange={e => setFormData({...formData, paymentMethod: e.target.value})}
                  >
                    <option>Cash</option>
                    <option>Online/UPI</option>
                    <option>Bank Transfer</option>
                    <option>Cheque</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Receipt Number</label>
                <input
                  readOnly
                  className="w-full px-4 py-3 bg-stone-100 border border-stone-200 rounded-xl outline-none text-stone-500 font-mono"
                  value={formData.receiptNo}
                />
              </div>

              <button
                type="submit"
                disabled={loading || !formData.paymentAmount || Number(formData.paymentAmount) <= 0}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <CreditCard className="w-5 h-5" />
                {loading ? 'Processing...' : 'Collect Payment & Generate Receipt'}
              </button>
            </form>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-white rounded-3xl border border-dashed border-stone-200 p-12 text-center">
            <CreditCard className="w-12 h-12 text-stone-300 mb-4" />
            <h3 className="text-xl font-bold text-stone-900 mb-2">Billing Center</h3>
            <p className="text-stone-500">Select a student from the list to manage their fees and payments.</p>
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {showReceipt && (() => {
        const student = students.find(s => s.id === showReceipt.studentId);
        const branch = branches.find(b => b.id === student?.branchId);
        
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden">
              <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                <h3 className="font-bold text-stone-900 text-sm">Payment Receipt</h3>
                <button onClick={() => setShowReceipt(null)} className="p-2 hover:bg-stone-200 rounded-full transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div ref={receiptRef} className="p-6 space-y-4">
                <div className="text-center space-y-1">
                  <h2 className="text-lg font-black text-emerald-600 uppercase tracking-tighter">{branch?.name || 'EduFlow Pro'}</h2>
                  <p className="text-[9px] text-stone-500 font-bold uppercase tracking-widest">Official Payment Receipt</p>
                  <div className="pt-1 space-y-0.5">
                    {branch?.location && (
                      <p className="text-[8px] text-stone-400 flex items-center justify-center gap-1">
                        <MapPin className="w-2 h-2" /> {branch.location}
                      </p>
                    )}
                    {branch?.phone && (
                      <p className="text-[8px] text-stone-400 flex items-center justify-center gap-1">
                        <Phone className="w-2 h-2" /> {branch.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-between text-[9px] font-mono border-y border-stone-100 py-3">
                  <div>
                    <p className="text-stone-400">RECEIPT NO</p>
                    <p className="font-bold text-stone-900">{showReceipt.receiptNo}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-stone-400">DATE</p>
                    <p className="font-bold text-stone-900">{format(showReceipt.timestamp.toDate(), 'MMM dd, yyyy')}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-end border-b border-stone-100 pb-2">
                    <div>
                      <p className="text-[8px] font-bold text-stone-400 uppercase">Student Name</p>
                      <p className="text-sm font-bold text-stone-900">{student?.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[8px] font-bold text-stone-400 uppercase">Student ID</p>
                      <p className="font-mono font-bold text-stone-900 text-[10px]">{student?.studentId}</p>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-stone-500">Total Course Fees</span>
                      <span className="font-bold text-stone-900">₹{showReceipt.totalFees.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-stone-500">Amount Paid Now</span>
                      <span className="font-bold text-emerald-600">₹{showReceipt.paymentAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-[11px] pt-1 border-t border-stone-100">
                      <span className="font-bold text-stone-900">Remaining Balance</span>
                      <span className="font-bold text-red-600">₹{showReceipt.balance.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-stone-50 p-3 rounded-xl flex justify-between items-center">
                  <div>
                    <p className="text-[8px] font-bold text-stone-400 uppercase">Payment Method</p>
                    <p className="font-bold text-stone-900 text-[10px]">{showReceipt.paymentMethod}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[8px] font-bold text-stone-400 uppercase">Status</p>
                    <p className="font-bold text-emerald-600 text-[10px]">SUCCESS</p>
                  </div>
                </div>

                <div className="text-[8px] text-stone-400 text-center pt-2">
                  This is a computer-generated receipt and does not require a physical signature.
                </div>
              </div>

              <div className="p-4 bg-stone-50 border-t border-stone-100 flex gap-3">
                <button 
                  onClick={handlePrint}
                  className="flex-1 py-2 bg-stone-900 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-black transition-all"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button 
                  onClick={() => setShowReceipt(null)}
                  className="flex-1 py-2 bg-white border border-stone-200 text-stone-600 rounded-xl font-bold text-xs hover:bg-stone-100 transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
