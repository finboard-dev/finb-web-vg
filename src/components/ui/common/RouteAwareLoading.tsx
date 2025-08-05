'use client';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { selectIsComponentOpen, toggleComponent } from '@/lib/store/slices/uiSlice';
import { Sidebar } from '@/components/ui/common/sidebar';
import { CompanyModal } from '@/components/ui/common/CompanyModal';
import Navbar from '@/components/ui/common/navbar';
import GlobalLoading from '@/components/ui/common/GlobalLoading';
import { useEffect } from 'react';
import { useRouteInfo } from '@/hooks/useRouteInfo';
import { useParams, usePathname } from 'next/navigation';

const RouteAwareLoading = ({ manualTitle }: { manualTitle?: string }) => {
  const pathname = usePathname();
  const params = useParams();
  const dispatch = useAppDispatch();

  // Use component-based sidebar state
  const isSidebarOpen = useAppSelector((state) => selectIsComponentOpen(state, 'sidebar-chat'));
  const isSidebarCollapsed = !isSidebarOpen;

  // Initialize sidebar component if it doesn't exist
  useEffect(() => {
    dispatch({
      type: 'ui/initializeComponent',
      payload: {
        type: 'sidebar',
        id: 'sidebar-chat',
        isOpenFromUrl: true,
      },
    });
  }, [dispatch]);

  const handleSidebarCollapse = () => {
    dispatch(toggleComponent({ id: 'sidebar-chat' }));
  };

  const routeInfo = useRouteInfo();

  return (
    <div className="flex select-none h-screen bg-slate-100 overflow-hidden">
      <Sidebar isCollapsed={isSidebarCollapsed} />
      <div className="flex-1 flex flex-col overflow-x-hidden ml-0">
        {/* Header */}
        <Navbar
          title={manualTitle || routeInfo.title}
          isCollapsed={isSidebarCollapsed}
          className="!h-[3.8rem]"
          collpaseSidebar={handleSidebarCollapse}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-auto flex items-center justify-center">
          <GlobalLoading message={routeInfo.loadingMessage} />
        </main>
      </div>
      <CompanyModal />
    </div>
  );
};

export default RouteAwareLoading;
