'use client';

import React from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export default function ToastContainer() {
  const { toasts, removeToast } = useResourceStore();
  if (!toasts.length) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--status-success)' }} />;
      case 'alert':   return <AlertTriangle className="w-5 h-5 shrink-0" style={{ color: 'var(--status-warning)' }} />;
      default:        return <Info className="w-5 h-5 shrink-0" style={{ color: 'var(--status-info)' }} />;
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 max-w-sm">
      {toasts.map((toast) => (
        <div key={toast.id} className="card-glass p-4 animate-toast-in flex items-start gap-3">
          {getIcon(toast.type)}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{toast.title}</p>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{toast.message}</p>
            <div className="mt-2 h-0.5 rounded-full overflow-hidden" style={{ background: 'rgba(168,153,138,0.06)' }}>
              <div className="progress-bar" />
            </div>
          </div>
          <button onClick={() => removeToast(toast.id)} className="cursor-pointer shrink-0 p-0.5 transition"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; }}>
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
