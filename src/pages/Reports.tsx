import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, query, orderBy, where } from 'firebase/firestore';
import { Student, AdmissionRecord, Branch, CounsellingLog } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { 
  TrendingUp, Users, CreditCard, Target, 
  Calendar, Filter, Download, ChevronDown,
  ArrowUpRight, ArrowDownRight, Building2,
  GraduationCap, MessageSquare, CheckCircle2
} from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export const Reports: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [logs, setLogs] = useState<CounsellingLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [studentsSnap, admissionsSnap, branchesSnap, logsSnap] = await Promise.all([
          getDocs(collection(db, 'students')),
          getDocs(query(collection(db, 'admissions'), orderBy('timestamp', 'asc'))),
          getDocs(collection(db, 'branches')),
          getDocs(collection(db, 'counselling_logs'))
        ]);

        setStudents(studentsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Student)));
        setAdmissions(admissionsSnap.docs.map(d => ({ id: d.id, ...d.data() } as AdmissionRecord)));
        setBranches(branchesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Branch)));
        setLogs(logsSnap.docs.map(d => ({ id: d.id, ...d.data() } as CounsellingLog)));
      } catch (error) {
        console.error("Error fetching report data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  // --- Data Processing ---

  // 1. Admissions by Status
  const statusData = [
    { name: 'Registered', value: students.filter(s => s.status === 'registered').length },
    { name: 'Counselling', value: students.filter(s => s.status === 'counselling').length },
    { name: 'Pending', value: students.filter(s => s.status === 'admission_pending').length },
    { name: 'Admitted', value: students.filter(s => s.status === 'admitted').length },
  ].filter(d => d.value > 0);

  // 2. Revenue over time (Daily)
  const revenueByDay = admissions.reduce((acc: any, curr) => {
    if (!curr.timestamp) return acc;
    const date = format(curr.timestamp.toDate(), 'MMM dd');
    acc[date] = (acc[date] || 0) + curr.paymentAmount;
    return acc;
  }, {});

  const revenueChartData = Object.keys(revenueByDay).map(date => ({
    date,
    amount: revenueByDay[date]
  })).slice(-15); // Last 15 days

  // 3. Branch Performance
  const branchData = branches.map(branch => {
    const branchStudents = students.filter(s => s.branchId === branch.id);
    const branchAdmissions = admissions.filter(a => {
      const student = students.find(s => s.id === a.studentId);
      return student?.branchId === branch.id;
    });

    return {
      name: branch.name,
      students: branchStudents.length,
      admitted: branchStudents.filter(s => s.status === 'admitted').length,
      revenue: branchAdmissions.reduce((sum, a) => sum + a.paymentAmount, 0)
    };
  });

  // 4. Conversion Metrics
  const totalLeads = students.length;
  const totalAdmissions = students.filter(s => s.status === 'admitted').length;
  const conversionRate = totalLeads > 0 ? ((totalAdmissions / totalLeads) * 100).toFixed(1) : 0;
  const totalRevenue = admissions.reduce((sum, a) => sum + a.paymentAmount, 0);

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Analytics Dashboard</h1>
          <p className="text-stone-500">Comprehensive overview of institutional performance</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-white border border-stone-200 rounded-xl p-1 shadow-sm">
            {(['7d', '30d', '90d'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  timeRange === range 
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' 
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {range.toUpperCase()}
              </button>
            ))}
          </div>
          <button className="p-2.5 bg-white border border-stone-200 rounded-xl text-stone-600 hover:bg-stone-50 shadow-sm">
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard 
          title="Total Students" 
          value={totalLeads.toString()} 
          change="+12%" 
          isPositive={true}
          icon={Users}
          color="emerald"
        />
        <MetricCard 
          title="Total Revenue" 
          value={`₹${(totalRevenue / 100000).toFixed(2)}L`} 
          change="+8.4%" 
          isPositive={true}
          icon={CreditCard}
          color="blue"
        />
        <MetricCard 
          title="Conversion Rate" 
          value={`${conversionRate}%`} 
          change="-2.1%" 
          isPositive={false}
          icon={Target}
          color="amber"
        />
        <MetricCard 
          title="Active Branches" 
          value={branches.length.toString()} 
          change="Stable" 
          isPositive={true}
          icon={Building2}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Trend */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold text-stone-900 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-emerald-600" /> Revenue Collection Trend
            </h3>
            <select className="bg-stone-50 border border-stone-200 rounded-lg px-3 py-1 text-xs font-bold text-stone-600 outline-none">
              <option>Daily</option>
              <option>Weekly</option>
              <option>Monthly</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 10, fill: '#94a3b8'}}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 10, fill: '#94a3b8'}}
                  tickFormatter={(value) => `₹${value/1000}k`}
                />
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                  formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Revenue']}
                />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorRev)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm">
          <h3 className="text-xl font-bold text-stone-900 mb-8 flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-emerald-600" /> Student Status
          </h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 space-y-3">
            {statusData.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[index % COLORS.length]}} />
                  <span className="text-sm text-stone-600">{item.name}</span>
                </div>
                <span className="text-sm font-bold text-stone-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Branch Performance Table */}
      <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm">
        <div className="p-8 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" /> Branch Performance Comparison
          </h3>
          <button className="text-emerald-600 text-sm font-bold hover:underline">View All Branches</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-100">
                <th className="px-8 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Branch Name</th>
                <th className="px-8 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Total Students</th>
                <th className="px-8 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Admitted</th>
                <th className="px-8 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Revenue</th>
                <th className="px-8 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Efficiency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {branchData.map((branch) => {
                const efficiency = branch.students > 0 ? ((branch.admitted / branch.students) * 100).toFixed(1) : 0;
                return (
                  <tr key={branch.name} className="hover:bg-stone-50 transition-colors">
                    <td className="px-8 py-5 font-bold text-stone-900">{branch.name}</td>
                    <td className="px-8 py-5 text-stone-600">{branch.students}</td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        <span className="text-stone-900 font-medium">{branch.admitted}</span>
                        <div className="w-16 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500 rounded-full" 
                            style={{width: `${efficiency}%`}}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 font-mono font-bold text-emerald-600">₹{branch.revenue.toLocaleString()}</td>
                    <td className="px-8 py-5">
                      <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                        Number(efficiency) > 50 ? 'bg-emerald-100 text-emerald-700' : 
                        Number(efficiency) > 30 ? 'bg-amber-100 text-amber-700' : 
                        'bg-red-100 text-red-700'
                      }`}>
                        {efficiency}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface MetricCardProps {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: React.ElementType;
  color: 'emerald' | 'blue' | 'amber' | 'purple';
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, isPositive, icon: Icon, color }) => {
  const colorClasses = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600'
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className={`flex items-center gap-1 text-xs font-bold ${isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {change}
        </div>
      </div>
      <p className="text-stone-400 text-xs font-bold uppercase tracking-widest">{title}</p>
      <h4 className="text-2xl font-black text-stone-900 mt-1">{value}</h4>
    </div>
  );
};
