import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Student, Branch } from '../types';
import { useAuth } from '../components/AuthGuard';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, TrendingUp, Building2, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { FlowMonitor } from '../components/FlowMonitor';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBranch] = useState<Branch | null>(null);

  useEffect(() => {
    const unsubBranches = onSnapshot(collection(db, 'branches'), (snapshot) => {
      const allBranches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch));
      setBranches(allBranches);
      
      if (user?.branchId) {
        const currentBranch = allBranches.find(b => b.id === user.branchId);
        if (currentBranch) setBranch(currentBranch);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'branches');
    });

    const studentsQuery = user?.role === 'super_admin' 
      ? query(collection(db, 'students'))
      : user?.branchId
        ? query(collection(db, 'students'), where('branchId', '==', user.branchId))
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

  const statusCounts = students.reduce((acc, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(statusCounts).map(([name, value]) => ({ name: name.replace('_', ' '), value }));
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

  const branchData = branches.map(b => ({
    name: b.name,
    students: students.filter(s => s.branchId === b.id).length
  }));

  const admittedCount = students.filter(s => s.status === 'admitted' || s.status === 'passed' || s.status === 'marksheet_issued' || s.status === 'review_completed').length;
  const conversionRate = students.length > 0 ? ((admittedCount / students.length) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-stone-900">
          {user?.role === 'super_admin' ? 'Global Dashboard' : `${branch?.name || 'Branch'} Dashboard`}
        </h2>
        {user?.role !== 'super_admin' && (
          <span className="px-4 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-bold border border-emerald-100">
            {user?.role.replace('_', ' ')}
          </span>
        )}
      </div>

      <FlowMonitor students={students} />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-500">Total Leads</p>
              <p className="text-2xl font-bold text-stone-900">{students.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-500">Conversion</p>
              <p className="text-2xl font-bold text-stone-900">{conversionRate}%</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-500">Counselling</p>
              <p className="text-2xl font-bold text-stone-900">{statusCounts['counselling'] || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-500">Admitted</p>
              <p className="text-2xl font-bold text-stone-900">{admittedCount}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pipeline Chart */}
        <div className={`bg-white p-8 rounded-3xl border border-stone-200 shadow-sm ${user?.role === 'super_admin' ? '' : 'lg:col-span-2'}`}>
          <h3 className="text-lg font-bold text-stone-900 mb-8">Student Pipeline Distribution</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  innerRadius={80}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            {pieData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                <span className="text-xs font-bold text-stone-600 capitalize">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Branch Performance - Only for Super Admin */}
        {user?.role === 'super_admin' && (
          <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
            <h3 className="text-lg font-bold text-stone-900 mb-8">Branch Performance</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="students" fill="#10b981" radius={[8, 8, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
