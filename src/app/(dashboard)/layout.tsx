'use client';

import { useAuth } from '@/components/providers';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { Loader2 } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  if (!user) {
    return null; // Middleware will redirect
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Floating App Window */}
      <div 
        className="w-full max-w-[1600px] flex overflow-hidden shadow-2xl relative"
        style={{
          height: 'calc(100vh - 4rem)',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '24px',
          border: '1px solid var(--border-default)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.1)'
        }}
      >
        <Sidebar />
        
        <div className="flex-1 flex flex-col relative z-10 overflow-hidden" style={{ marginLeft: 'var(--sidebar-width)' }}>
          <Topbar />
          
          <main
            className="flex-1 p-6 overflow-auto"
            style={{ marginTop: 'var(--topbar-height)' }}
          >
            <div className="max-w-7xl mx-auto animate-fade-in">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
