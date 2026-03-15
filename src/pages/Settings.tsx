import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, doc, updateDoc, query, where } from 'firebase/firestore';
import { UserProfile, Branch, UserRole } from '../types';
import { useAuth } from '../components/AuthGuard';
import { Settings as SettingsIcon, User, Shield, Building2, Save } from 'lucide-react';

export const Settings: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!currentUser) return;

    const usersQuery = currentUser.role === 'super_admin'
      ? query(collection(db, 'users'))
      : currentUser.branchId 
        ? query(collection(db, 'users'), where('branchId', '==', currentUser.branchId))
        : null;

    if (!usersQuery) {
      setUsers([]);
      return;
    }

    const unsubUsers = onSnapshot(usersQuery, (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
    });

    const unsubBranches = onSnapshot(collection(db, 'branches'), (snapshot) => {
      setBranches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch)));
    });

    return () => {
      unsubUsers();
      unsubBranches();
    };
  }, []);

  const handleUpdateUser = async (uid: string, data: Partial<UserProfile>) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', uid), data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (currentUser?.role !== 'super_admin' && currentUser?.role !== 'branch_admin') {
    return <div>Access Denied</div>;
  }

  const filteredUsers = currentUser.role === 'super_admin' 
    ? users 
    : users.filter(u => u.branchId === currentUser.branchId);

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-stone-100 bg-stone-50">
          <h3 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-600" /> User Management
          </h3>
          <p className="text-sm text-stone-500 mt-1">Manage roles and branch assignments for your team.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-stone-50/50 border-b border-stone-100">
                <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">User</th>
                <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Role</th>
                <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Branch</th>
                <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {filteredUsers.map((user) => (
                <tr key={user.uid} className="hover:bg-stone-50/50 transition-colors">
                  <td className="px-8 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center text-stone-500 font-bold">
                        {user.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-stone-900">{user.name}</p>
                        <p className="text-xs text-stone-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-4">
                    <select
                      className="bg-white border border-stone-200 rounded-lg px-3 py-1.5 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={user.role}
                      onChange={(e) => handleUpdateUser(user.uid, { role: e.target.value as UserRole })}
                      disabled={currentUser.role !== 'super_admin' && user.uid !== currentUser.uid}
                    >
                      <option value="super_admin">Super Admin</option>
                      <option value="branch_admin">Branch Admin</option>
                      <option value="receptionist">Receptionist</option>
                      <option value="counsellor">Counsellor</option>
                      <option value="admission_manager">Admission Manager</option>
                      <option value="marksheet_dept">Marksheet Dept</option>
                      <option value="social_media">Social Media</option>
                    </select>
                  </td>
                  <td className="px-8 py-4">
                    <select
                      className="bg-white border border-stone-200 rounded-lg px-3 py-1.5 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={user.branchId || ''}
                      onChange={(e) => handleUpdateUser(user.uid, { branchId: e.target.value })}
                      disabled={currentUser.role !== 'super_admin'}
                    >
                      <option value="">No Branch (Global)</option>
                      {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </td>
                  <td className="px-8 py-4">
                    <button className="p-2 text-stone-400 hover:text-emerald-600 transition-colors">
                      <Save className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
