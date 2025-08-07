'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { selectIsComponentOpen, toggleComponent } from '@/lib/store/slices/uiSlice';
import { Sidebar } from '@/components/ui/common/sidebar';
import { CompanyModal } from '@/components/ui/common/CompanyModal';
import Navbar from '@/components/ui/common/navbar';
import { Input } from '@/components/ui/input';
import { Search, ChevronRight, ChevronDown, FileText, ExternalLink } from 'lucide-react';
import { useReports } from '@/hooks/query-hooks/useReports';
import { useInactiveCompany } from '@/hooks/useInactiveCompany';
import { useCompanyData } from '@/hooks/query-hooks/useCompany';
import { useSelector } from 'react-redux';
import LoadingAnimation from '@/components/ui/common/GlobalLoading';
import RouteAwareLoading from '@/components/ui/common/RouteAwareLoading';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import router from 'next/router';
// import LoadingAnimation from "@/components/ui/common/GlobalLoading";

// Format date strings for display in the table
// const formatDate = (dateString: string) => {
//   return new Date(dateString).toLocaleDateString('en-US', {
//     year: 'numeric',
//     month: 'short',
//     day: '2-digit',
//     hour: '2-digit',
//     minute: '2-digit',
//   });
// };

const formatDate = (dateString: string) => {
  return dateString;
};

// Utility function to truncate text to specified length
const truncateText = (text: string, maxLength: number = 24) => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};

// Component for displaying truncated text with tooltip
const TruncatedText = ({ text, maxLength = 24 }: { text: string; maxLength?: number }) => {
  const truncated = truncateText(text, maxLength);
  const isTruncated = text.length > maxLength;

  if (!isTruncated) {
    return <span className="text-sm text-gray-900">{text}</span>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="text-sm text-gray-900 cursor-help">{truncated}</span>
      </TooltipTrigger>
      <TooltipContent>
        <p>{text}</p>
      </TooltipContent>
    </Tooltip>
  );
};

export default function ReportsPage() {
  const dispatch = useAppDispatch();
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedPackages, setExpandedPackages] = useState<Set<string>>(new Set());

  const selectedCompanyId = useSelector((state: any) => state.user.selectedCompany?.id);
  const isStateCompaniesArrayEmpty = useSelector((state: any) => state.user.companies.length === 0);

  // Fetch company data
  const { isLoading: isCompanyDataLoading } = useCompanyData(selectedCompanyId);

  // Check if company is inactive
  const { isCompanyInactive, InactiveCompanyUI } = useInactiveCompany();

  const { data: reportsData, isLoading, error } = useReports();
  const isSidebarCollapsed = !useAppSelector((state) => selectIsComponentOpen(state, 'sidebar-chat'));

  useEffect(() => {
    dispatch({
      type: 'ui/initializeComponent',
      payload: { type: 'sidebar', id: 'sidebar-chat', isOpenFromUrl: true },
    });
  }, [dispatch]);

  const toggleExpanded = (packageId: string) => {
    setExpandedPackages((prev) => {
      const newSet = new Set(prev);
      newSet.has(packageId) ? newSet.delete(packageId) : newSet.add(packageId);
      return newSet;
    });
  };

  // Filter reports based on search term
  const filteredReports = useMemo(() => {
    if (!reportsData || !searchTerm) return reportsData || [];

    return reportsData.filter(
      (pkg) =>
        pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pkg.reports.some((report) => report.name.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [reportsData, searchTerm]);

  if (isCompanyDataLoading && isStateCompaniesArrayEmpty) {
    return <RouteAwareLoading />;
  }

  // If company is inactive, show the inactive company UI
  if (isCompanyInactive) {
    return <InactiveCompanyUI title="Spreadsheet" />;
  }

  const renderLoadingState = () => (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading spreadsheets...</p>
      </div>
    </div>
  );

  const renderErrorState = () => (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <p className="text-red-600 mb-2">Failed to load spreadsheets</p>
        <p className="text-gray-600 text-sm">{error?.message}</p>
      </div>
    </div>
  );

  const renderEmptyState = () => (
    <tr className="h-[50vh] w-full">
      <td colSpan={7} className="h-full">
        <div className="flex flex-col items-center justify-center h-full gap-4">
          <div className="text-center">
            <p className="text-sm text-gray-500 mb-1">No spreadsheets created</p>
            <p className="text-xs text-gray-400">Spreadsheets will appear here once they are created</p>
          </div>
          <div className="flex justify-center items-center">
            <Button
              onClick={() => window.open('https://sheets.new', '_blank')}
              size={'default'}
              className="bg-primary text-white"
            >
              Go to Sheets
            </Button>
          </div>
        </div>
      </td>
    </tr>
  );

  // More flexible column widths that adapt to available space
  const headers = ['Spreadsheet', 'Report Type', 'Company', 'Last Refresh', 'Created', 'Created By', 'Link'];

  return (
    <div className="flex select-none h-screen bg-slate-100 overflow-hidden">
      <Sidebar isCollapsed={isSidebarCollapsed} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar
          title="Spreadsheet"
          isCollapsed={isSidebarCollapsed}
          className="!h-[3.8rem]"
          collpaseSidebar={() => dispatch(toggleComponent({ id: 'sidebar-chat' }))}
        />

        <main className="flex-1 overflow-auto bg-white p-6">
          {/* Search Section */}
          <div className="mb-6">
            <div className="py-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Find by spreadsheet name"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-gray-300 focus:border-gray-400 focus:ring-gray-400 selection:bg-blue-100 selection:text-blue-900"
                />
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            {isLoading ? (
              renderLoadingState()
            ) : (
              <div
                className={`${
                  !reportsData || reportsData.length === 0 || filteredReports.length === 0
                    ? 'h-auto'
                    : 'h-[calc(100vh-280px)]'
                } flex flex-col`}
              >
                {/* Single table with responsive design */}
                <div className="overflow-auto h-full">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                      <tr>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 w-[30%] min-w-[220px]">
                          {headers[0]}
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 w-[15%] min-w-[110px]">
                          {headers[1]}
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 w-[13%] min-w-[110px]">
                          {headers[2]}
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 w-[15%] min-w-[110px]">
                          {headers[3]}
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 w-[13%] min-w-[110px]">
                          {headers[4]}
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 w-[13%] min-w-[110px]">
                          {headers[5]}
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 w-[5%] min-w-[80px]">
                          {headers[6]}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {!reportsData || reportsData.length === 0 || filteredReports.length === 0
                        ? renderEmptyState()
                        : filteredReports.map((reportPackage) => (
                            <React.Fragment key={reportPackage.id}>
                              {/* Package Row */}
                              <tr className="hover:bg-gray-50">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => toggleExpanded(reportPackage.id)}
                                      className="p-1 hover:bg-gray-100 rounded flex-shrink-0"
                                    >
                                      {expandedPackages.has(reportPackage.id) ? (
                                        <ChevronDown className="w-4 h-4 text-gray-600" />
                                      ) : (
                                        <ChevronRight className="w-4 h-4 text-gray-600" />
                                      )}
                                    </button>
                                    <TruncatedText text={reportPackage.name} />
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-sm text-gray-400">-</td>
                                <td className="py-3 px-4 text-sm text-gray-400">-</td>
                                <td className="py-3 px-4 text-sm text-gray-400">-</td>
                                <td className="py-3 px-4 text-sm text-gray-600">
                                  {formatDate(reportPackage.createdDate)}
                                </td>
                                <td className="py-3 px-4 text-sm text-gray-600 max-w-0">
                                  <div
                                    className="truncate overflow-hidden text-ellipsis whitespace-nowrap"
                                    title={reportPackage.createdBy || '-'}
                                  >
                                    {reportPackage.createdBy || '-'}
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <a
                                    href={reportPackage.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm"
                                  >
                                    View <ExternalLink className="w-3 h-3" />
                                  </a>
                                </td>
                              </tr>

                              {/* Report Rows */}
                              {expandedPackages.has(reportPackage.id) &&
                                reportPackage.reports
                                  .filter((report) => report.status === 'ACTIVE')
                                  .map((report) => (
                                    <tr
                                      key={`${reportPackage.id}-${report.id}`}
                                      className="hover:bg-gray-50 bg-gray-25"
                                    >
                                      <td className="py-3 px-4">
                                        <div className="flex items-center gap-2 ml-8">
                                          <FileText className="w-3 h-3 text-gray-500 flex-shrink-0" />
                                          <TruncatedText text={report.name} />
                                        </div>
                                      </td>
                                      <td className="py-3 px-4 text-sm text-gray-600 truncate">
                                        {report.reportType || '-'}
                                      </td>
                                      <td className="py-3 px-4 text-sm text-gray-600 truncate">
                                        {report.companyName || '-'}
                                      </td>
                                      <td className="py-3 px-4 text-sm text-gray-600">
                                        {report.lastSyncAt ? formatDate(report.lastSyncAt) : '-'}
                                      </td>
                                      <td className="py-3 px-4 text-sm text-gray-600">
                                        {formatDate(report.createdAt)}
                                      </td>
                                      <td className="py-3 px-4 text-sm text-gray-400">-</td>
                                      <td className="py-3 px-4 text-sm text-gray-400">-</td>
                                    </tr>
                                  ))}
                            </React.Fragment>
                          ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <CompanyModal />
    </div>
  );
}
