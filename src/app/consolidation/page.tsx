'use client';

import React, { useEffect } from 'react';
// import LoadingAnimation from "../../components/ui/common/GlobalLoading";
import { useParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { useInactiveCompany } from '@/hooks/useInactiveCompany';
import { Sidebar } from '@/components/ui/common/sidebar';
import Navbar from '@/components/ui/common/navbar';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { selectIsComponentOpen, toggleComponent } from '@/lib/store/slices/uiSlice';
import { CompanyModal } from '@/components/ui/common/CompanyModal';
import GlobalLoading from '@/components/ui/common/GlobalLoading';
import { useConsolidationLabel } from '@/hooks/useMultiEntity';
import RouteAwareLoading from '@/components/ui/common/RouteAwareLoading';

const page = () => {
  const router = useRouter();
  const params = useParams();
  const selectedCompanyId = useSelector((state: any) => state.user.selectedCompany?.id);
  const consolidationId = params.id as string;
  const dispatch = useAppDispatch();
  const consolidationLabel = useConsolidationLabel();

  const isSidebarOpen = useAppSelector((state) => selectIsComponentOpen(state, 'sidebar-chat'));
  const isSidebarCollapsed = !isSidebarOpen;

  const handleSidebarCollapse = () => {
    dispatch(toggleComponent({ id: 'sidebar-chat' }));
  };

  // Check if company is inactive
  const { isCompanyInactive, InactiveCompanyUI } = useInactiveCompany();

  // Sync URL with selectedCompany
  useEffect(() => {
    if (selectedCompanyId && selectedCompanyId !== consolidationId) {
      router.replace(`/consolidation/${selectedCompanyId}`);
    }
  }, [selectedCompanyId, consolidationId, router]);

  // If company is inactive, show the inactive company UI
  if (isCompanyInactive) {
    return <InactiveCompanyUI title="Mapping" />;
  }

  return (
    <div className="flex select-none h-screen bg-slate-100 overflow-hidden">
      <Sidebar isCollapsed={isSidebarCollapsed} />
      <div className="flex-1 flex flex-col overflow-x-hidden ml-0">
        {/* Header */}
        <Navbar
          title={consolidationLabel}
          isCollapsed={isSidebarCollapsed}
          className="!h-[3.8rem]"
          collpaseSidebar={handleSidebarCollapse}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-auto flex items-center justify-center">
          <GlobalLoading message="Redirecting to Consolidation..." />
        </main>
      </div>
      <CompanyModal />
    </div>
  );
};

export default page;
