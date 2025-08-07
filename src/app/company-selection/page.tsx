'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  setSelectedCompany,
  setCompanies,
  setUserData,
  clearCompanies,
  selectRedirectTo,
} from '@/lib/store/slices/userSlice';
import { fetcher } from '@/lib/axios/config';
import { Building2, Plus, ArrowLeft, Loader2, User, User2, Check } from 'lucide-react';
import { CompanyCard } from '@/components/CompanyCard';
import { AddCompanyDialog } from '@/components/AddCompanyDialog';
import { CompanyActionButtons } from '@/components/CompanyActionButtons';
import { ScrollArea } from '@/components/ui/scroll-area';
import { initAddQuickBookAccount } from '@/lib/api/intuitService';
import connectToQuickbooksButton from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_green_btn_short_default.svg';
import connectToQuickBooksHover from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_green_btn_short_hover.svg';
import { getCurrentCompany, getAllCompany } from '@/lib/api/allCompany';
import { useAllCompanies, useCurrentCompany } from '@/hooks/query-hooks/useCompany';
import { store } from '@/lib/store/store';
import { useQueryClient } from '@tanstack/react-query';
import GlobalLoading from '@/components/ui/common/GlobalLoading';

const CompanySelectionPage = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.user.user);
  const selectedOrganization = useAppSelector((state) => state.user.selectedOrganization);
  const token = useAppSelector((state) => state.user.token);
  const reduxCompanies = useAppSelector((state) => state.user.companies);
  const redirectTo = useAppSelector(selectRedirectTo);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAutoSelectionInProgress, setIsAutoSelectionInProgress] = useState(false);
  const [isAddingQuickBooks, setIsAddingQuickBooks] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const selectedCompany = useAppSelector((state) => state.user.selectedCompany);
  const organisations = useAppSelector((state) => state.user.user?.organizations);

  // Check if Redux Persist has rehydrated
  const [isRehydrated, setIsRehydrated] = useState(false);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      const state = store.getState();
      if (state.user && !isRehydrated) {
        setIsRehydrated(true);
      }
    });

    return unsubscribe;
  }, [isRehydrated]);

  useEffect(() => {
    if (selectedOrganization === null) {
      router.push('/organization-selection');
    }
  }, []);

  // React Query hook for fetching companies
  const {
    data: companiesData,
    isLoading: isLoadingCompanies,
    error: companiesError,
    refetch: refetchCompanies,
  } = useAllCompanies();

  // Helper function to safely extract companies from API response
  const getCompaniesFromResponse = (data: any) => {
    if (!data) return [];

    // Handle different possible API response structures
    if (Array.isArray(data)) return data;
    if (data.data && Array.isArray(data.data)) return data.data;
    if (data.companies && Array.isArray(data.companies)) return data.companies;

    return [];
  };

  // Clear companies and refetch when organization changes to ensure fresh data
  useEffect(() => {
    if (selectedOrganization?.id && isRehydrated) {
      // Clear existing companies first to prevent mixing with different organizations
      dispatch(clearCompanies());

      // Invalidate the cache first
      queryClient.invalidateQueries({ queryKey: ['companies', 'all'] });
      // Then refetch
      refetchCompanies();
    }
  }, [selectedOrganization?.id, isRehydrated, refetchCompanies, queryClient, dispatch]);

  // Get companies from API data
  const companies = getCompaniesFromResponse(companiesData);

  // Update companies in Redux state when data is fetched and set default selection
  useEffect(() => {
    if (companiesData && !isLoadingCompanies) {
      // Clear existing companies and populate with fresh API data
      const mappedCompanies = companies.map((company: any) => ({
        ...company,
        name: company.companyName,
        status: company.isActive ? 'ACTIVE' : 'INACTIVE',
      }));

      console.log('Updating Redux companies with fresh API data:', {
        companiesCount: mappedCompanies.length,
        companies: mappedCompanies.map((c: any) => ({ id: c.id, name: c.name })),
      });

      dispatch(setCompanies(mappedCompanies));

      // Auto-select the first company if no company is currently selected and we have companies
      if (mappedCompanies.length > 0 && !selectedCompanyId && !selectedCompany) {
        const firstCompany = mappedCompanies[0];
        console.log('Auto-selecting first company:', firstCompany.companyName);
        setSelectedCompanyId(firstCompany.id);
      }
    }
  }, [companiesData, isLoadingCompanies, dispatch, companies, selectedCompanyId, selectedCompany]);

  // Auto-selection logic for single company
  useEffect(() => {
    const handleAutoSelection = async () => {
      const hasSingleCompany = companies.length === 1;

      // Only proceed if:
      // 1. We have exactly one company
      // 2. Companies are loaded
      // 3. Redux is rehydrated
      // 4. Organization is selected
      // 5. Auto-selection is not already in progress
      // 6. No company is already selected
      if (
        hasSingleCompany &&
        !isLoadingCompanies &&
        isRehydrated &&
        selectedOrganization?.id &&
        !isAutoSelectionInProgress &&
        !selectedCompany
      ) {
        const singleCompany = companies[0];
        console.log('Starting auto-selection for single company:', singleCompany.companyName);

        setIsAutoSelectionInProgress(true);

        try {
          // Call getCurrentCompany API
          console.log('Calling getCurrentCompany for:', singleCompany.id);
          const response = await getCurrentCompany(singleCompany.id);
          const companyData = response?.data || response;

          const mappedCompanyData = {
            ...companyData,
            name: companyData.companyName || companyData.name,
            status: companyData.isActive ? 'ACTIVE' : 'INACTIVE',
          };

          // Update Redux state
          dispatch(setSelectedCompany(mappedCompanyData));

          // Ensure companies array is populated with fresh data
          if (companies.length > 0) {
            const mappedCompanies = companies.map((company: any) => ({
              ...company,
              name: company.companyName,
              status: company.isActive ? 'ACTIVE' : 'INACTIVE',
            }));
            console.log('Auto-selection: Updating companies array with', mappedCompanies.length, 'companies');
            dispatch(setCompanies(mappedCompanies));
          }

          // Update user data
          if (user) {
            const updatedUser = {
              ...user,
              selectedCompany: mappedCompanyData,
            };

            dispatch(
              setUserData({
                user: updatedUser,
                selectedOrganization: selectedOrganization || undefined,
                selectedCompany: mappedCompanyData,
              })
            );
          }

          // Set cookie
          document.cookie = 'has_selected_company=true; path=/';

          // Wait for Redux state to update, then redirect
          setTimeout(() => {
            const currentState = store.getState();
            const storeSelectedCompany = currentState.user.selectedCompany;

            if (storeSelectedCompany && storeSelectedCompany.id === singleCompany.id) {
              console.log('Auto-selection complete, redirecting...');
              if (redirectTo) {
                console.log('Auto-selection: redirecting to original destination:', redirectTo);
                router.push(redirectTo);
              } else {
                router.push('/reports');
              }
            } else {
              // Retry dispatch
              console.log('Retrying dispatch and redirecting');
              dispatch(setSelectedCompany(mappedCompanyData));
              setTimeout(() => {
                if (redirectTo) {
                  console.log('Auto-selection (retry): redirecting to original destination:', redirectTo);
                  router.push(redirectTo);
                } else {
                  router.push('/reports');
                }
              }, 200);
            }
          }, 200);
        } catch (error) {
          console.error('Error in auto-selection:', error);
          setError(error instanceof Error ? error.message : 'Failed to connect to company');
          setIsAutoSelectionInProgress(false);
        }
      }
    };

    handleAutoSelection();
  }, [
    companies,
    isLoadingCompanies,
    isRehydrated,
    selectedOrganization,
    isAutoSelectionInProgress,
    selectedCompany,
    dispatch,
    router,
    user,
    redirectTo,
  ]);

  useEffect(() => {
    if (!token?.accessToken) {
      router.push('/login');
    }
  }, [token, router]);

  // Set organization cookie if we have a selected organization
  useEffect(() => {
    if (selectedOrganization) {
      document.cookie = 'has_selected_organization=true; path=/; SameSite=Lax; Secure';
    }
  }, [selectedOrganization]);

  // Determine if back button should be shown
  const shouldShowBackButton = () => {
    // Show back button if user has multiple organizations (they can go back to choose)
    if (organisations && organisations.length > 1) return true;

    // Don't show back button when there's only one organization (auto-selected)
    if (organisations && organisations.length === 1) return false;

    return true; // Default to showing back button
  };

  // Show GlobalLoading during auto-selection flow for single company
  const shouldShowGlobalLoading = () => {
    return (
      !user ||
      !selectedOrganization ||
      isLoadingCompanies ||
      (companies.length === 1 && isAutoSelectionInProgress) ||
      (companies.length === 1 && !selectedCompany && !isAutoSelectionInProgress && !error)
    );
  };

  if (shouldShowGlobalLoading()) {
    return <GlobalLoading message={''} />;
  }

  const handleCompanySelect = (companyId: string) => {
    const selectedCompany = companies.find((company: any) => company.id === companyId);
    if (selectedCompany) {
      setSelectedCompanyId(companyId);
    }
  };

  const handleAddQuickBooks = async () => {
    setIsAddingQuickBooks(true);
    try {
      const redirectUrl = await initAddQuickBookAccount();
      if (redirectUrl) {
        window.open(redirectUrl, '_self');
      } else {
        console.error('No redirect URL provided');
        setIsAddingQuickBooks(false);
      }
    } catch (error) {
      console.error(error);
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
      const selectedCompany = companies.find((company: any) => company.id === selectedCompanyId);

      if (!selectedCompany) {
        throw new Error('Selected company not found');
      }

      // Call the /company/current API with the selected company ID
      const response = await getCurrentCompany(selectedCompanyId!);
      const companyData = response?.data || response;

      // Ensure the company data structure matches the expected interface
      const mappedCompanyData = {
        ...companyData,
        name: companyData.companyName || companyData.name,
        status: companyData.isActive ? 'ACTIVE' : 'INACTIVE',
      };

      // The API response contains all the company data including assistants, tools, chat conversations
      // The existing ecosystem is already built to handle this data structure
      dispatch(setSelectedCompany(mappedCompanyData));

      // Ensure companies array is populated with fresh data
      if (companies.length > 0) {
        const mappedCompanies = companies.map((company: any) => ({
          ...company,
          name: company.companyName,
          status: company.isActive ? 'ACTIVE' : 'INACTIVE',
        }));
        console.log('Manual connect: Updating companies array with', mappedCompanies.length, 'companies');
        dispatch(setCompanies(mappedCompanies));
      }

      // Also update the user object to keep it in sync
      if (user) {
        const updatedUser = {
          ...user,
          selectedCompany: mappedCompanyData,
        };

        dispatch(
          setUserData({
            user: updatedUser,
            selectedOrganization: selectedOrganization || undefined,
            selectedCompany: mappedCompanyData,
          })
        );
      }

      document.cookie = 'has_selected_company=true; path=/';

      // Verify that the store was updated before redirecting
      setTimeout(() => {
        const currentState = store.getState();
        const storeSelectedCompany = currentState.user.selectedCompany;

        if (storeSelectedCompany && storeSelectedCompany.id === selectedCompanyId) {
          // Check if we have a redirectTo path from magic link
          if (redirectTo) {
            console.log('Company selected, redirecting to original destination:', redirectTo);
            router.push(redirectTo);
          } else {
            router.push('/reports');
          }
        } else {
          // Retry the dispatch
          dispatch(setSelectedCompany(mappedCompanyData));
          setTimeout(() => {
            if (redirectTo) {
              console.log('Company selected (retry), redirecting to original destination:', redirectTo);
              router.push(redirectTo);
            } else {
              router.push('/reports');
            }
          }, 200);
        }
      }, 200);
    } catch (err) {
      console.error('Error setting current company:', err);
      setError(err instanceof Error ? err.message : 'Failed to connect to company');
    } finally {
      setIsConnecting(false);
    }
  };

  // Debug logging
  console.log('Render state:', {
    selectedCompanyId,
    isAutoSelectionInProgress,
    companies: companies.map((c: any) => ({ id: c.id, name: c.companyName })),
    reduxCompanies: reduxCompanies.map((c: any) => ({ id: c.id, name: c.name })),
    isLoadingCompanies,
    selectedOrganization: selectedOrganization?.id,
    shouldShowGlobalLoading: shouldShowGlobalLoading(),
  });

  const handleDisconnect = async () => {
    // TODO: Implement disconnect functionality
    console.log('Disconnect company:', selectedCompanyId);
  };

  const selectedCompanyData = companies.find((company: any) => company.id === selectedCompanyId);

  // Main company selection UI
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="w-full max-w-3xl mx-auto h-[calc(100vh-3rem)] rounded-xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between flex-shrink-0">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-gray-900">Select a company</h1>
            <p className="text-gray-600 text-sm">Choose from connected companies or add a new one</p>
          </div>

          <div className="flex items-center gap-3">
            <AddCompanyDialog 
              onAddQuickBooks={handleAddQuickBooks}
              isAddingQuickBooks={isAddingQuickBooks}
            />
            <div className="rounded-lg border border-gray-200 px-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                <User2 className="h-4 w-4 text-gray-500" />
                {user?.email}
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-200">
            {error}
          </div>
        )}
        
        {companiesError && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-200">
            Failed to load companies: {companiesError.message}
          </div>
        )}

        {/* Content Area */}
        <div className="flex flex-col flex-1 min-h-0">
          {companiesError ? (
            <div className="flex flex-col items-center justify-center flex-1">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-red-700 mb-2">Failed to load companies</h3>
                <p className="text-red-600 text-sm mb-6">
                  {companiesError.message || 'Unable to fetch companies from the server'}
                </p>
                <button
                  onClick={() => refetchCompanies()}
                  className="rounded-lg bg-red-600 px-6 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : !companiesData || companies.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <Building2 className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No companies found</h3>
                <p className="text-gray-500 text-center mb-6 max-w-md">
                  {selectedOrganization?.name
                    ? `You don't have any companies in ${selectedOrganization.name}'s organization`
                    : 'No companies are available for your organization'}
                </p>
                <p className="text-sm text-gray-400">
                  To get started, add your first QuickBooks company using the "Add Company" button above
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Scrollable company list */}
              <div className="flex-1 min-h-0">
                <ScrollArea className="h-full">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pr-4">
                    {companies.map((company: any) => (
                      <CompanyCard
                        key={company.id}
                        company={company}
                        isSelected={selectedCompanyId === company.id}
                        onSelect={handleCompanySelect}
                      />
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

export default CompanySelectionPage;