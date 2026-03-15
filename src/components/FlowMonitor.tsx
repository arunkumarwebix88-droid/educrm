import React from 'react';
import { Student } from '../types';
import { AlertCircle, CheckCircle2, MessageSquare } from 'lucide-react';
import { sendWhatsAppMessage, getStaffAlertMessage } from '../services/whatsappService';

interface FlowMonitorProps {
  students: Student[];
}

export const FlowMonitor: React.FC<FlowMonitorProps> = ({ students }) => {
  const departments = [
    { 
      name: 'Reception', 
      status: 'registered', 
      label: 'New Leads',
      staffPhone: '9876543210' // Placeholder
    },
    { 
      name: 'Counselling', 
      status: 'counselling', 
      label: 'In Counselling',
      staffPhone: '9876543211' // Placeholder
    },
    { 
      name: 'Admission', 
      status: 'admission_pending', 
      label: 'Pending Payment',
      staffPhone: '9876543212' // Placeholder
    },
    { 
      name: 'Marksheet', 
      status: 'admitted', 
      label: 'Awaiting Results',
      staffPhone: '9876543213' // Placeholder
    },
    { 
      name: 'Social Media', 
      status: 'marksheet_issued', 
      label: 'Pending Review',
      staffPhone: '9876543214' // Placeholder
    }
  ];

  return (
    <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-xl font-bold text-stone-900 flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          Department Flow Monitor
        </h3>
        <p className="text-xs text-stone-400 font-bold uppercase tracking-widest">Real-time Status</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
        {departments.map((dept) => {
          const pendingCount = students.filter(s => s.status === dept.status).length;
          const isStuck = pendingCount > 5; // Threshold for "stuck"
          const isWorking = pendingCount > 0;

          return (
            <div key={dept.name} className="relative group">
              <div className={`p-6 rounded-2xl border transition-all ${
                isStuck 
                  ? 'bg-red-50 border-red-100' 
                  : isWorking 
                    ? 'bg-amber-50 border-amber-100' 
                    : 'bg-emerald-50 border-emerald-100'
              }`}>
                <div className="flex justify-between items-start mb-4">
                  <div className={`w-3 h-3 rounded-full ${
                    isStuck 
                      ? 'bg-red-500 animate-ping' 
                      : isWorking 
                        ? 'bg-amber-500' 
                        : 'bg-emerald-500'
                  }`}></div>
                  <span className="text-[10px] font-bold text-stone-400 uppercase">{dept.name}</span>
                </div>
                
                <h4 className="text-2xl font-black text-stone-900">{pendingCount}</h4>
                <p className="text-[10px] font-bold text-stone-500 uppercase mt-1">{dept.label}</p>

                {isStuck && (
                  <button 
                    onClick={() => sendWhatsAppMessage(dept.staffPhone, getStaffAlertMessage(dept.name, pendingCount))}
                    className="mt-4 w-full py-2 bg-red-600 text-white text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 hover:bg-red-700 transition-all"
                  >
                    <MessageSquare className="w-3 h-3" /> Alert Staff
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
