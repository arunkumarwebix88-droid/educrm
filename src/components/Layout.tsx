import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from './AuthGuard';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, orderBy, limit, doc, updateDoc } from 'firebase/firestore';
import { Notification, BrandSettings } from '../types';
import { 
  LayoutDashboard, 
  UserPlus, 
  MessageSquare, 
  CreditCard, 
  FileCheck, 
  Share2, 
  Settings, 
  LogOut,
  Bell,
  Building2,
  BarChart3,
  X
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['super_admin', 'branch_admin', 'receptionist', 'counsellor', 'admission_manager', 'marksheet_dept', 'social_media'] },
  { name: 'Reception', path: '/reception', icon: UserPlus, roles: ['super_admin', 'branch_admin', 'receptionist'] },
  { name: 'Counselling', path: '/counselling', icon: MessageSquare, roles: ['super_admin', 'branch_admin', 'counsellor'] },
  { name: 'Admission', path: '/admission', icon: CreditCard, roles: ['super_admin', 'branch_admin', 'admission_manager'] },
  { name: 'Marksheet', path: '/marksheet', icon: FileCheck, roles: ['super_admin', 'branch_admin', 'marksheet_dept'] },
  { name: 'Social Media', path: '/social-media', icon: Share2, roles: ['super_admin', 'branch_admin', 'social_media'] },
  { name: 'Reports', path: '/reports', icon: BarChart3, roles: ['super_admin', 'branch_admin'] },
  { name: 'Branches', path: '/branches', icon: Building2, roles: ['super_admin'] },
  { name: 'Settings', path: '/settings', icon: Settings, roles: ['super_admin', 'branch_admin'] },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [brandSettings, setBrandSettings] = useState<BrandSettings>({
    name: 'EduFlow Pro',
    address: '',
    phone: '',
    logoUrl: ''
  });

  useEffect(() => {
    if (!user) return;

    const q = user.role === 'super_admin'
      ? query(
          collection(db, 'notifications'),
          orderBy('timestamp', 'desc'),
          limit(10)
        )
      : query(
          collection(db, 'notifications'),
          where('targetRole', '==', user.role),
          where('targetBranchId', '==', user.branchId || ''),
          orderBy('timestamp', 'desc'),
          limit(10)
        );

    const unsub = onSnapshot(q, (snapshot) => {
      const allNotifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification));
      // Filter by branch if not super admin
      const filtered = user.role === 'super_admin' 
        ? allNotifications 
        : allNotifications.filter(n => !n.targetBranchId || n.targetBranchId === user.branchId);
      setNotifications(filtered);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    });

    const unsubBrand = onSnapshot(doc(db, 'settings', 'brand'), (docSnap) => {
      if (docSnap.exists()) {
        setBrandSettings(docSnap.data() as BrandSettings);
      }
    });

    return () => {
      unsub();
      unsubBrand();
    };
  }, [user]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAsRead = async (id: string) => {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  };

  const filteredNavItems = navItems.filter(item => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    return item.roles.includes(user.role);
  });

  return (
    <div className="flex h-screen bg-stone-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-stone-200 flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-1">
            {brandSettings.logoUrl ? (
              <img src={brandSettings.logoUrl} alt="Logo" className="w-8 h-8 object-contain" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                <Building2 className="w-5 h-5 text-emerald-600" />
              </div>
            )}
            <h1 className="text-2xl font-bold text-emerald-600 tracking-tight truncate">{brandSettings.name}</h1>
          </div>
          <p className="text-xs text-stone-400 font-medium uppercase tracking-widest">Management System</p>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                  isActive 
                    ? "bg-emerald-50 text-emerald-700 font-semibold" 
                    : "text-stone-500 hover:bg-stone-50 hover:text-stone-900"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-emerald-600" : "text-stone-400 group-hover:text-stone-600")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-100">
          <div className="flex items-center gap-3 px-4 py-3 bg-stone-50 rounded-xl mb-4">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xs">
              {user?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-stone-900 truncate">{user?.name}</p>
              <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-tighter">Role: {user?.role.replace('_', ' ')}</p>
              <p className="text-[9px] text-stone-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-3 w-full px-4 py-3 text-stone-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
          
          {/* Debug Info */}
          <div className="mt-4 p-2 bg-stone-100 rounded-lg text-[8px] font-mono text-stone-400 overflow-hidden">
            <p>UID: {user?.uid.substring(0, 8)}...</p>
            <p>Role: {user?.role}</p>
            <p>Branch: {user?.branchId || 'none'}</p>
            <p>NavItems: {filteredNavItems.length}</p>
            {user?.email.toLowerCase().trim() === 'arunkumarwebix88@gmail.com' && user?.role !== 'super_admin' && (
              <button 
                onClick={async () => {
                  await updateDoc(doc(db, 'users', user.uid), { role: 'super_admin' });
                  window.location.reload();
                }}
                className="mt-2 w-full py-1 bg-emerald-600 text-white rounded text-[8px]"
              >
                Reset to Super Admin
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-stone-200 flex items-center justify-between px-8 relative z-40">
          <h2 className="text-lg font-semibold text-stone-800">
            {navItems.find(item => item.path === location.pathname)?.name || 'Page'}
          </h2>
          <div className="flex items-center gap-4">
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-stone-400 hover:text-stone-600 relative"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden">
                  <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                    <h3 className="font-bold text-stone-900">Notifications</h3>
                    <button onClick={() => setShowNotifications(false)}><X className="w-4 h-4 text-stone-400" /></button>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-8 text-center text-stone-400 text-sm">No notifications</p>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => markAsRead(n.id)}
                          className={cn(
                            "p-4 border-b border-stone-50 cursor-pointer transition-colors",
                            !n.read ? "bg-emerald-50/30" : "hover:bg-stone-50"
                          )}
                        >
                          <p className="text-sm text-stone-800">{n.message}</p>
                          <p className="text-[10px] text-stone-400 mt-1">
                            {n.timestamp ? new Date(n.timestamp.toDate()).toLocaleTimeString() : '...'}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

