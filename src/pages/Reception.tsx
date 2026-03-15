import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../firebase';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { registerStudent } from '../services/api';
import { Branch, Student } from '../types';
import { useAuth } from '../components/AuthGuard';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { Search, Plus, User, Phone, MapPin, GraduationCap, BookOpen, Share2, Building2, ExternalLink, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { sendWhatsAppMessage, getProcessMessage } from '../services/whatsappService';

export const Reception: React.FC = () => {
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    class: '',
    courseInterest: '',
    branchId: '',
    leadSource: 'Walk-in'
  });

  useEffect(() => {
    if (user?.branchId) {
      setFormData(prev => ({ ...prev, branchId: user.branchId || '' }));
    }
  }, [user]);

  useEffect(() => {
    const unsubBranches = onSnapshot(collection(db, 'branches'), (snapshot) => {
      setBranches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch)));
    });

    const studentsQuery = user?.role === 'super_admin' 
      ? query(collection(db, 'students'), orderBy('createdAt', 'desc'))
      : user?.branchId 
        ? query(collection(db, 'students'), where('branchId', '==', user.branchId), orderBy('createdAt', 'desc'))
        : null;

    if (!studentsQuery) {
      setStudents([]);
      return;
    }

    const unsubStudents = onSnapshot(studentsQuery, (snapshot) => {
      setStudents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'students');
    });

    return () => {
      unsubBranches();
      unsubStudents();
    };
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (!formData.branchId && user?.role !== 'super_admin') {
        throw new Error('Branch ID is missing. Please contact administrator.');
      }
      if (formData.phone.length < 10 || formData.phone.length > 15) {
        throw new Error('Phone number must be between 10 and 15 digits.');
      }
      await registerStudent(formData);
      setShowModal(false);
      setFormData({
        name: '',
        phone: '',
        address: '',
        class: '',
        courseInterest: '',
        branchId: user?.branchId || '',
        leadSource: 'Walk-in'
      });
      alert('Registration Successful!');
    } catch (error: any) {
      console.error(error);
      alert('Registration Failed: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.phone.includes(search) || 
    s.studentId?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="relative w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by name, phone or ID..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-xl font-semibold flex items-center gap-2 transition-all shadow-md"
        >
          <Plus className="w-5 h-5" />
          New Registration
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200">
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Student ID</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Phone</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Class/Course</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filteredStudents.map((student) => (
              <tr key={student.id} className="hover:bg-stone-50 transition-colors group">
                <td className="px-6 py-4 font-mono text-sm text-emerald-600 font-semibold">{student.studentId}</td>
                <td className="px-6 py-4">
                  <Link 
                    to={`/student/${student.id}`}
                    className="flex items-center gap-2 font-medium text-stone-900 hover:text-emerald-600 transition-colors"
                  >
                    {student.name}
                    <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </td>
                <td className="px-6 py-4 text-stone-600">{student.phone}</td>
                <td className="px-6 py-4">
                  <div className="text-sm text-stone-900">{student.class}</div>
                  <div className="text-xs text-stone-500">{student.courseInterest}</div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 capitalize">
                    {student.status.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-stone-500">
                  {student.createdAt ? format(student.createdAt.toDate(), 'MMM dd, yyyy') : '...'}
                </td>
                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => sendWhatsAppMessage(student.phone, getProcessMessage(student.name, 'Counselling Session'))}
                    className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                    title="Send WhatsApp Notification"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-stone-900">New Student Registration</h2>
                <button onClick={() => setShowModal(false)} className="text-stone-400 hover:text-stone-600">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                      <User className="w-4 h-4 text-emerald-600" /> Full Name
                    </label>
                    <input
                      required
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                      <Phone className="w-4 h-4 text-emerald-600" /> Phone Number
                    </label>
                    <input
                      required
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={formData.phone}
                      onChange={e => setFormData({...formData, phone: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-600" /> Address
                  </label>
                  <textarea
                    required
                    rows={2}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    value={formData.address}
                    onChange={e => setFormData({...formData, address: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-emerald-600" /> Class
                    </label>
                    <input
                      required
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={formData.class}
                      onChange={e => setFormData({...formData, class: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-600" /> Course Interest
                    </label>
                    <input
                      required
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={formData.courseInterest}
                      onChange={e => setFormData({...formData, courseInterest: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-emerald-600" /> Branch
                    </label>
                    <select
                      required
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={formData.branchId}
                      onChange={e => setFormData({...formData, branchId: e.target.value})}
                      disabled={user?.role !== 'super_admin'}
                    >
                      <option value="">Select Branch</option>
                      {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700 flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-emerald-600" /> Lead Source
                    </label>
                    <select
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={formData.leadSource}
                      onChange={e => setFormData({...formData, leadSource: e.target.value})}
                    >
                      <option>Walk-in</option>
                      <option>Social Media</option>
                      <option>Referral</option>
                      <option>Website</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-100 disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Complete Registration'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
