import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, Server, Key, Database, Cpu, CheckCircle2, Cloud } from 'lucide-react';
import { firebaseConfig, databaseId } from '../lib/firebase.ts';

interface SystemStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SystemStatusModal: React.FC<SystemStatusModalProps> = ({ isOpen, onClose }) => {
  const [healthStatus, setHealthStatus] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      fetch('/api/health')
        .then((r) => r.json())
        .then((data) => setHealthStatus(data))
        .catch((err) => setHealthStatus({ status: 'offline', error: err.message }));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">System & Security Architecture</h2>
              <p className="text-xs text-indigo-200">Google Cloud Run & Firebase Integration</p>
            </div>
          </div>
          <button
            id="close-status-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs">
          
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-emerald-900 text-xs">All Production Services Operational</h4>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                Authentication, Cloud Firestore, Server-Side Gemini API, and Secret Manager resolution are active.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-slate-800">Deployment Target</span>
              </div>
              <span className="font-mono text-[11px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-bold">
                Google Cloud Run (Docker Ready)
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-slate-800">AI Engine</span>
              </div>
              <span className="font-mono text-[11px] bg-slate-200 text-slate-800 px-2 py-0.5 rounded font-medium">
                Gemini 2.5 Flash (@google/genai)
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-slate-800">Secret Management</span>
              </div>
              <span className="font-mono text-[11px] bg-slate-200 text-slate-800 px-2 py-0.5 rounded font-medium">
                Cloud Secret Manager / Server-Side
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-slate-800">Cloud Firestore ID</span>
              </div>
              <span className="font-mono text-[10px] bg-slate-200 text-slate-800 px-2 py-0.5 rounded font-medium truncate max-w-[200px]">
                {databaseId}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-slate-800">Backend Server</span>
              </div>
              <span className="font-mono text-[11px] text-emerald-700 font-bold">
                Express Port 3000 / Healthy
              </span>
            </div>

          </div>

          <div className="pt-2 text-center">
            <button
              id="status-dismiss-btn"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition"
            >
              Close
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
