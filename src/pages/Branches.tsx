import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Branch } from '../types';
import { Building2, Plus, MapPin, Hash, CheckCircle2, Phone, Settings as SettingsIcon, Trash2, Save } from 'lucide-react';

export const Branches: React.FC = () => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [formData, setFormData] = useState({ name: '', location: '', code: '', phone: '' });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'branches'), (snapshot) => {
      setBranches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Branch)));
    });
    return () => unsub();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingBranch) {
        await updateDoc(doc(db, 'branches', editingBranch.id), formData);
      } else {
        await addDoc(collection(db, 'branches'), {
          ...formData,
          createdAt: serverTimestamp()
        });
      }
      setShowModal(false);
      setEditingBranch(null);
      setFormData({ name: '', location: '', code: '', phone: '' });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setFormData({
      name: branch.name,
      location: branch.location,
      code: branch.code,
      phone: branch.phone || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this branch? This action cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'branches', id));
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-stone-900">Branch Management</h2>
        <button
          onClick={() => {
            setEditingBranch(null);
            setFormData({ name: '', location: '', code: '', phone: '' });
            setShowModal(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-xl font-semibold flex items-center gap-2 transition-all shadow-md"
        >
          <Plus className="w-5 h-5" />
          Add New Branch
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {branches.map((branch) => (
          <div key={branch.id} className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm hover:shadow-md transition-all group relative">
            <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => handleEdit(branch)}
                className="p-2 bg-stone-50 text-stone-400 hover:text-emerald-600 rounded-lg transition-all"
              >
                <SettingsIcon className="w-4 h-4" />
              </button>
              <button 
                onClick={() => handleDelete(branch.id)}
                className="p-2 bg-stone-50 text-stone-400 hover:text-red-600 rounded-lg transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="w-14 h-14 bg-stone-50 rounded-2xl flex items-center justify-center text-stone-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-all mb-6">
              <Building2 className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-2">{branch.name}</h3>
            <div className="space-y-2 text-stone-500 text-sm">
              <p className="flex items-center gap-2"><Hash className="w-4 h-4" /> Code: <span className="font-mono font-bold text-stone-900">{branch.code}</span></p>
              <p className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {branch.location}</p>
              {branch.phone && <p className="flex items-center gap-2"><Phone className="w-4 h-4" /> {branch.phone}</p>}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-stone-900">{editingBranch ? 'Edit Branch' : 'Add New Branch'}</h2>
                <button onClick={() => setShowModal(false)} className="text-stone-400 hover:text-stone-600">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Branch Name</label>
                  <input
                    required
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Downtown Branch"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Branch Code</label>
                  <input
                    required
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                    placeholder="e.g. DT01"
                    value={formData.code}
                    onChange={e => setFormData({...formData, code: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Phone Number</label>
                  <input
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. +91 98765 43210"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Location</label>
                  <textarea
                    required
                    rows={3}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="Full address..."
                    value={formData.location}
                    onChange={e => setFormData({...formData, location: e.target.value})}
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
