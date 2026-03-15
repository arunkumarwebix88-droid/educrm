import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, doc, updateDoc, query, where, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { UserProfile, Branch, UserRole, BrandSettings } from '../types';
import { useAuth } from '../components/AuthGuard';
import { Settings as SettingsIcon, User, Shield, Building2, Save, Trash2, Plus, Globe, Phone, MapPin, Image as ImageIcon } from 'lucide-react';

export const Settings: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [brandSettings, setBrandSettings] = useState<BrandSettings>({
    name: 'EduFlow Pro',
    address: '',
    phone: '',
    logoUrl: ''
  });
  const [loading, setLoading] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [branchFormData, setBranchFormData] = useState({ name: '', location: '', code: '', phone: '' });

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

    const unsubBrand = onSnapshot(doc(db, 'settings', 'brand'), (docSnap) => {
      if (docSnap.exists()) {
        setBrandSettings(docSnap.data() as BrandSettings);
      }
    });

    return () => {
      unsubUsers();
      unsubBranches();
      unsubBrand();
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

  const handleUpdateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await setDoc(doc(db, 'settings', 'brand'), brandSettings);
      alert('Brand settings updated successfully!');
    } catch (error) {
      console.error(error);
      alert('Failed to update brand settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleBranchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingBranch) {
        await updateDoc(doc(db, 'branches', editingBranch.id), branchFormData);
      } else {
        const branchesRef = collection(db, 'branches');
        await setDoc(doc(branchesRef), branchFormData);
      }
      setShowBranchModal(false);
      setEditingBranch(null);
      setBranchFormData({ name: '', location: '', code: '', phone: '' });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBranch = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this branch? This action cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'branches', id));
    } catch (error) {
      console.error(error);
    }
  };

  if (currentUser?.role !== 'super_admin' && currentUser?.role !== 'branch_admin') {
    return <div>Access Denied</div>;
  }

  const filteredUsers = currentUser.role === 'super_admin' 
    ? users 
    : users.filter(u => u.branchId === currentUser.branchId);

  return (
    <div className="space-y-12 pb-20">
      {/* Brand Settings - Super Admin Only */}
      {currentUser.role === 'super_admin' && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-stone-100 bg-stone-50">
            <h3 className="text-xl font-bold text-stone-900 flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-600" /> Brand Identity
            </h3>
            <p className="text-sm text-stone-500 mt-1">Configure your organization's public profile and branding.</p>
          </div>
          <form onSubmit={handleUpdateBrand} className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Brand Name</label>
                <input
                  required
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  value={brandSettings.name}
                  onChange={e => setBrandSettings({...brandSettings, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Logo URL</label>
                <div className="relative">
                  <ImageIcon className="absolute left-4 top-3.5 w-5 h-5 text-stone-400" />
                  <input
                    className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="https://example.com/logo.png"
                    value={brandSettings.logoUrl}
                    onChange={e => setBrandSettings({...brandSettings, logoUrl: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Contact Phone</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-3.5 w-5 h-5 text-stone-400" />
                  <input
                    className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    value={brandSettings.phone}
                    onChange={e => setBrandSettings({...brandSettings, phone: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">Head Office Address</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-3.5 w-5 h-5 text-stone-400" />
                  <input
                    className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    value={brandSettings.address}
                    onChange={e => setBrandSettings({...brandSettings, address: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-100 flex items-center gap-2"
              >
                <Save className="w-5 h-5" />
                {loading ? 'Saving...' : 'Save Brand Settings'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Branch Management - Super Admin Only */}
      {currentUser.role === 'super_admin' && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-stone-100 bg-stone-50 flex justify-between items-center">
            <div>
              <h3 className="text-xl font-bold text-stone-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" /> Branch Network
              </h3>
              <p className="text-sm text-stone-500 mt-1">Add, edit, or remove branches from your network.</p>
            </div>
            <button
              onClick={() => {
                setEditingBranch(null);
                setBranchFormData({ name: '', location: '', code: '', phone: '' });
                setShowBranchModal(true);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md text-sm"
            >
              <Plus className="w-4 h-4" /> Add Branch
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-stone-50/50 border-b border-stone-100">
                  <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Branch Name</th>
                  <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Code</th>
                  <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Location</th>
                  <th className="px-8 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {branches.map((branch) => (
                  <tr key={branch.id} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-8 py-4 font-bold text-stone-900">{branch.name}</td>
                    <td className="px-8 py-4 font-mono text-sm text-stone-500">{branch.code}</td>
                    <td className="px-8 py-4 text-sm text-stone-500">{branch.location}</td>
                    <td className="px-8 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => {
                            setEditingBranch(branch);
                            setBranchFormData({ 
                              name: branch.name, 
                              location: branch.location, 
                              code: branch.code, 
                              phone: branch.phone || '' 
                            });
                            setShowBranchModal(true);
                          }}
                          className="p-2 text-stone-400 hover:text-emerald-600 transition-colors"
                        >
                          <SettingsIcon className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteBranch(branch.id)}
                          className="p-2 text-stone-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Management */}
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

      {/* Branch Modal */}
      {showBranchModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-stone-900">{editingBranch ? 'Edit Branch' : 'Add New Branch'}</h2>
                <button onClick={() => setShowBranchModal(false)} className="text-stone-400 hover:text-stone-600">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <form onSubmit={handleBranchSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Branch Name</label>
                  <input
                    required
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Downtown Branch"
                    value={branchFormData.name}
                    onChange={e => setBranchFormData({...branchFormData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Branch Code</label>
                  <input
                    required
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                    placeholder="e.g. DT01"
                    value={branchFormData.code}
                    onChange={e => setBranchFormData({...branchFormData, code: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Phone Number</label>
                  <input
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. +91 98765 43210"
                    value={branchFormData.phone}
                    onChange={e => setBranchFormData({...branchFormData, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Location</label>
                  <textarea
                    required
                    rows={3}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="Full address..."
                    value={branchFormData.location}
                    onChange={e => setBranchFormData({...branchFormData, location: e.target.value})}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  {loading ? 'Saving...' : (editingBranch ? 'Update Branch' : 'Create Branch')}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
