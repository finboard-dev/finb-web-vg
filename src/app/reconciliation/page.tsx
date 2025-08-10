'use client';

import React, { useEffect } from 'react';
import { Sidebar } from '@/components/ui/common/sidebar';
import { CompanyModal } from '@/components/ui/common/CompanyModal';
import Navbar from '@/components/ui/common/navbar';
import { useAppDispatch } from '@/lib/store/hooks';
import { selectIsComponentOpen, toggleComponent } from '@/lib/store/slices/uiSlice';
import { useSelector } from 'react-redux';

export default function ReconciliationPage() {
  const dispatch = useAppDispatch();
  const isSidebarCollapsed = !useSelector((state: any) => selectIsComponentOpen(state, 'sidebar-chat'));

  useEffect(() => {
    dispatch({
      type: 'ui/initializeComponent',
      payload: { type: 'sidebar', id: 'sidebar-chat', isOpenFromUrl: true },
    });
  }, [dispatch]);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar isCollapsed={isSidebarCollapsed} />
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Navbar */}
        <Navbar
          title="Reconciliation"
          isCollapsed={isSidebarCollapsed}
          className="!h-[3.8rem]"
          collpaseSidebar={() => dispatch(toggleComponent({ id: 'sidebar-chat' }))}
        />
        
        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="container mx-auto px-6 py-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900">Reconciliation</h1>
              <p className="text-gray-600 mt-2">
                Bank and account reconciliation tools to match your financial records
              </p>
            </div>
            
            <div className="bg-white rounded-lg border border-gray-200 p-8">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <svg 
                    className="w-8 h-8 text-gray-400" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
                    />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  Reconciliation Page Loaded Successfully!
                </h2>
                <p className="text-gray-500 max-w-md mx-auto">
                  If you can see this message, the reconciliation page is working correctly. 
                  The routing issue has been resolved.
                </p>
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
                  <p className="text-green-800 text-sm">
                    ✅ Page loaded successfully at: {new Date().toLocaleString()}
                  </p>
                  <p className="text-green-800 text-sm mt-2">
                    Current path: {typeof window !== 'undefined' ? window.location.pathname : 'Loading...'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
      
      {/* Company Modal */}
      <CompanyModal />
    </div>
  );
}
