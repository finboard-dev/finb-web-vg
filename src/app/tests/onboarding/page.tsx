'use client';

import { useState, useEffect } from 'react';
import { Building2, Plus, User2, Check, Loader2 } from 'lucide-react';
import { CompanyCard } from '@/components/CompanyCard';
import { AddCompanyDialog } from '@/components/AddCompanyDialog';
import { CompanyActionButtons } from '@/components/CompanyActionButtons';
import { ScrollArea } from '@/components/ui/scroll-area';

// Dummy data for testing
const dummyCompanies = [
  {
    id: '1',
    companyName: 'Acme Corporation',
    name: 'Acme Corporation',
    isActive: true,
    status: 'ACTIVE',
  },
  {
    id: '2',
    companyName: 'TechStart Inc',
    name: 'TechStart Inc',
    isActive: true,
    status: 'ACTIVE',
  },
  {
    id: '3',
    companyName: 'Global Solutions Ltd',
    name: 'Global Solutions Ltd',
    isActive: false,
    status: 'INACTIVE',
  },
  {
    id: '4',
    companyName: 'Innovation Hub',
    name: 'Innovation Hub',
    isActive: true,
    status: 'ACTIVE',
  },
  {
    id: '5',
    companyName: 'Future Dynamics',
    name: 'Future Dynamics',
    isActive: false,
    status: 'INACTIVE',
  },
  {
    id: '6',
    companyName: 'Peak Performance Co',
    name: 'Peak Performance Co',
    isActive: true,
    status: 'ACTIVE',
  },
];

const dummyUser = {
  email: 'john.doe@example.com',
  name: 'John Doe',
};

const dummyOrganization = {
  id: 'org-1',
  name: 'Demo Organization',
};

const CompanySelectionTestPage = () => {
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isAddingQuickBooks, setIsAddingQuickBooks] = useState(false);
  const [companies, setCompanies] = useState(dummyCompanies);
  const [isLoading, setIsLoading] = useState(false);

  // Simulate loading state
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleCompanySelect = (companyId: string) => {
    const selectedCompany = companies.find((company) => company.id === companyId);
    if (selectedCompany) {
      setSelectedCompanyId(companyId);
      setError(null);
    }
  };

  const handleAddQuickBooks = async () => {
    setIsAddingQuickBooks(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));
      console.log('Adding QuickBooks company...');
      // In a real implementation, this would open QuickBooks OAuth flow
    } catch (error) {
      console.error('Error adding QuickBooks:', error);
      setError('Failed to connect to QuickBooks');
    } finally {
      setIsAddingQuickBooks(false);
    }
  };

  const handleConnect = async () => {
    if (!selectedCompanyId) {
      setError('Please select a company to continue');
      return;
    }

    setError(null);
    setIsConnecting(true);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const selectedCompany = companies.find((company) => company.id === selectedCompanyId);
      console.log('Connecting to company:', selectedCompany?.companyName);

      // Simulate successful connection
      console.log('Successfully connected to company');

      // In a real implementation, this would redirect to the dashboard
      alert(
        `Successfully connected to ${selectedCompany?.companyName}! This would redirect to the dashboard in a real app.`
      );
    } catch (err) {
      console.error('Error connecting to company:', err);
      setError(err instanceof Error ? err.message : 'Failed to connect to company');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!selectedCompanyId) return;

    const selectedCompany = companies.find((company) => company.id === selectedCompanyId);
    console.log('Disconnecting from company:', selectedCompany?.companyName);

    // Simulate disconnect
    alert(`Disconnected from ${selectedCompany?.companyName}!`);
  };

  const selectedCompanyData = companies.find((company) => company.id === selectedCompanyId) || null;

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-gray-600">Loading companies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="w-full max-w-4xl mx-auto h-[calc(100vh-3rem)] rounded-2xl border border-gray-200 bg-white p-8 flex flex-col">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between flex-shrink-0">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-primary tracking-tight">Select a company</h1>
            <p className="text-sec text-sm leading-relaxed max-w-sm">
              Choose from your connected companies or add a new QuickBooks integration to get started
            </p>
          </div>

          <div className="flex items-end gap-4">
            {/* User Info */}
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
              <User2 className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">{dummyUser.email}</span>
            </div>

            {/* Add Company Button */}
            <AddCompanyDialog onAddQuickBooks={handleAddQuickBooks} isAddingQuickBooks={isAddingQuickBooks} />
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 p-4 border border-red-200">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg className="w-3 h-3 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-red-800">Error</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="flex flex-col flex-1 min-h-0">
          {companies.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1">
              <div className="text-center max-w-md">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6 shadow-sm">
                  <Building2 className="h-10 w-10 text-gray-500" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">No companies found</h3>
                <p className="text-gray-600 text-base leading-relaxed mb-6">
                  {dummyOrganization?.name
                    ? `You don't have any companies in ${dummyOrganization.name}'s organization yet`
                    : 'No companies are available for your organization'}
                </p>
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <p className="text-sm text-blue-800">
                    <span className="font-medium">Get started:</span> Add your first QuickBooks company using the "Add
                    Company" button above
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Company Selection Grid - Styled like form inputs */}
              <div className="flex-1 min-h-0">
                <ScrollArea className="h-full">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pr-4">
                    {companies.map((company) => (
                      <button
                        key={company.id}
                        onClick={() => handleCompanySelect(company.id)}
                        className={`p-3 rounded-xl border text-left transition-all duration-200 ${
                          selectedCompanyId === company.id ? '' : 'border-[#EFF1F5] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1">
                            <div className="p-2 rounded-lg bg-gray-100">
                              <Building2 className="h-4 w-4 text-gray-600" />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-medium text-gray-900 text-sm">
                                {company.companyName || company.name}
                              </h3>
                              <p
                                className={`text-xs font-medium ${
                                  company.isActive ? 'text-[#007AFF]' : 'text-gray-500'
                                }`}
                              >
                                {company.isActive ? 'ACTIVE' : 'INACTIVE'}
                              </p>
                            </div>
                          </div>
                          {selectedCompanyId === company.id && (
                            <div className="w-4 h-4 bg-white rounded-full border border-[#007AFF] flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#007AFF]" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Action buttons - only show when company is selected - Fixed at bottom */}
              {selectedCompanyId && (
                <div className="border-t border-gray-200 pt-4 mt-4 flex-shrink-0">
                  <CompanyActionButtons
                    selectedCompany={selectedCompanyData}
                    isConnecting={isConnecting}
                    onConnect={handleConnect}
                    onDisconnect={handleDisconnect}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanySelectionTestPage;
