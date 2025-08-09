'use client';

import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { setUserData, addCompany, setCompanies } from '@/lib/store/slices/userSlice';
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { getAndClearRedirectPath } from '@/lib/auth/authUtils';
import { AUTH_CONFIG } from '@/lib/auth/authConfig';
import { quickbooksService } from '@/lib/api/sso/quickbooks';
import { addCompany as addCompanyApi } from '@/lib/api/intuitService';
import { getCurrentCompany, getAllCompany } from '@/lib/api/allCompany';
import { store } from '@/lib/store/store';
import { setAuthCookies } from '@/lib/auth/tokenUtils';
import { useLogin } from '@/hooks/query-hooks/useLogin';
import { Button } from '@/components/ui/button';
import { Check, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import GlobalLoading from '@/components/ui/common/GlobalLoading';

function CallbackHandler() {
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Helper function to transform nested selectedOrganization to flattened structure
  const transformSelectedOrganization = (selectedOrg: any) => {
    if (!selectedOrg) return null;

    const orgData = selectedOrg.organization;
    const roleData = selectedOrg.role;

    return {
      id: orgData.id,
      name: orgData.name,
      legalName: orgData.legalName,
      status: orgData.status,
      enabledFeatures: orgData.enabledFeatures || [],
      billingEmail: orgData.billingEmail,
      contactEmail: orgData.contactEmail,
      companies: [],
      role: {
        id: roleData.id,
        name: roleData.name,
        key: roleData.key,
        canManageUsers: roleData.canManageUsers,
        canManageQuickBooks: roleData.canManageQuickBooks,
      },
    };
  };

  const [status, setStatus] = useState<'loading' | 'success' | 'add-company-success' | 'error'>('loading');
  const [currentStep, setCurrentStep] = useState(1);
  const [isFetchingCompanyData, setIsFetchingCompanyData] = useState(false);
  const [redirectPath, setRedirectPath] = useState<string | null>(null);
  const [isAddCompany, setIsAddCompany] = useState(false);
  const isUserLoggedInAlready = store.getState().user.token?.accessToken;

  const currentToken = useAppSelector((state) => state?.user?.token || null);
  const currentUser = useAppSelector((state) => state?.user?.user || null);
  const selectedCompany = useAppSelector((state) => state?.user?.selectedCompany || null);

  // React Query login mutation
  const loginMutation = useLogin();

  const loginSteps = [
    { label: 'Authenticating Session', step: 1 },
    { label: 'Validating Credentials', step: 2 },
    { label: 'Syncing Account Data', step: 3 },
    { label: 'Finalizing Connection', step: 4 },
  ];

  const addCompanySteps = [
    { label: 'Connecting Company', step: 1 },
    { label: 'Validating Access', step: 2 },
    { label: 'Syncing Data', step: 3 },
    { label: 'Finalizing Setup', step: 4 },
  ];

  const steps = isAddCompany ? addCompanySteps : loginSteps;

  useEffect(() => {
    const params: any = {};
    searchParams.forEach((value, key) => {
      params[key] = value;
    });

    if (params.state && params.code) {
      if (params.realmId && params.realmId !== 'null' && isUserLoggedInAlready) {
        setIsAddCompany(true);
        handleAddCompany(params);
      } else {
        setIsAddCompany(false);
        handleLogin({
          code: params.code,
          realmId: params.realmId && params.realmId !== 'null' ? params.realmId : undefined,
        });
      }
    } else {
      setStatus('error');
    }
  }, [searchParams]);

  // Handle immediate redirect after data fetching is complete
  useEffect(() => {
    if (redirectPath && !isFetchingCompanyData && (status === 'success' || status === 'add-company-success')) {
      console.log(`Redirecting to ${redirectPath} after data fetching completion`);
      router.push(redirectPath);
    }
  }, [redirectPath, isFetchingCompanyData, status, router]);

  useEffect(() => {
    const code = searchParams.get('code');
    if (code) {
      document.cookie = `processing_oauth=true; path=/; SameSite=Lax; Secure`;
    }
  }, [searchParams, status, router]);

  const handleLogin = async (params: { code: string; realmId?: string }) => {
    setStatus('loading');
    setCurrentStep(1);

    try {
      setCurrentStep(2);
      const result = await loginMutation.mutateAsync(params);
      setCurrentStep(3);

      console.log('Login successful, response:', result);

      // Check if login response contains selectedCompany and selectedOrganization
      if (result?.user?.selectedCompany?.id && result?.user?.selectedOrganization) {
        console.log('Login response contains selectedCompany and selectedOrganization, fetching company data...');
        setIsFetchingCompanyData(true);

        try {
          // Fetch both current company and all companies in parallel
          const [currentCompanyData, allCompaniesData] = await Promise.allSettled([
            getCurrentCompany(result.user.selectedCompany.id),
            getAllCompany(),
          ]);

          console.log('API responses:', { currentCompanyData, allCompaniesData });

          // Handle current company data
          let finalSelectedCompany = result.user.selectedCompany;
          if (currentCompanyData.status === 'fulfilled') {
            const companyData = currentCompanyData.value?.data || currentCompanyData.value;
            if (companyData && companyData.id) {
              finalSelectedCompany = {
                ...companyData,
                name: companyData.companyName || companyData.name,
                status: companyData.isActive ? 'ACTIVE' : 'INACTIVE',
              };
            }
          } else {
            console.warn('Failed to fetch current company data:', currentCompanyData.reason);
          }

          // Handle all companies data
          let companiesArray = [];
          if (allCompaniesData.status === 'fulfilled') {
            const companies = allCompaniesData.value?.data || allCompaniesData.value;
            if (Array.isArray(companies)) {
              companiesArray = companies.map((company: any) => ({
                ...company,
                name: company.companyName || company.name,
                status: company.isActive ? 'ACTIVE' : 'INACTIVE',
              }));
            }
          } else {
            console.warn('Failed to fetch all companies data:', allCompaniesData.reason);
          }

          // Transform selectedOrganization from nested structure to flattened structure
          const transformedSelectedOrganization = transformSelectedOrganization(result.user?.selectedOrganization);

          // Update Redux state with all fetched data
          const updatedUserData = {
            token: result.token,
            user: result.user,
            selectedOrganization: transformedSelectedOrganization,
            selectedCompany: finalSelectedCompany,
          };

          dispatch(setUserData(updatedUserData as any));

          // Set companies array if we have data
          if (companiesArray.length > 0) {
            dispatch(setCompanies(companiesArray));
          }

          // Set the cookie to indicate a company is selected
          document.cookie = 'has_selected_company=true; path=/; SameSite=Lax; Secure';

          console.log('Company data populated successfully');
          setIsFetchingCompanyData(false);

          // Determine redirect path and set it for immediate redirect
          const targetPath = '/';
          setRedirectPath(targetPath);
          console.log(`Setting redirect path to: ${targetPath}`);

          setTimeout(() => {
            setCurrentStep(4);
            setStatus('success');
          }, 300);
        } catch (error: any) {
          console.error('Error fetching company data:', error);
          setIsFetchingCompanyData(false);

          // Transform selectedOrganization from nested structure to flattened structure
          const transformedSelectedOrganization = transformSelectedOrganization(result.user?.selectedOrganization);

          // Even if company data fetch fails, proceed with basic data
          const updatedUserData = {
            token: result.token,
            user: result.user,
            selectedOrganization: transformedSelectedOrganization,
            selectedCompany: result.user.selectedCompany,
          };

          dispatch(setUserData(updatedUserData as any));

          // Set redirect path for immediate redirect
          const targetPath = '/';
          setRedirectPath(targetPath);

          setTimeout(() => {
            setCurrentStep(4);
            setStatus('success');
          }, 300);
        }
      } else {
        // Normal flow - no selectedCompany or selectedOrganization
        console.log('No selectedCompany or selectedOrganization in response, proceeding with normal flow');

        // Transform selectedOrganization if it exists, otherwise let Redux handle auto-selection
        const transformedSelectedOrganization = transformSelectedOrganization(result.user?.selectedOrganization);

        // Set basic user data and let Redux handle organization selection
        const updatedUserData = {
          token: result.token,
          user: result.user,
          selectedOrganization: transformedSelectedOrganization,
        };

        dispatch(setUserData(updatedUserData as any));

        // Set redirect path for organization selection
        const targetPath = '/organization-selection';
        setRedirectPath(targetPath);

        setTimeout(() => {
          setCurrentStep(4);
          setStatus('success');
        }, 300);
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setStatus('error');
    }
  };

  const handleAddCompany = async (params: { realmId: string; code: string }) => {
    setStatus('loading');
    setCurrentStep(1);

    try {
      if (!currentToken?.accessToken) {
        throw new Error('No active session. Please log in again.');
      }
      setCurrentStep(2);

      const response = await addCompanyApi(params.code, params.realmId);
      setCurrentStep(3);

      if (response && response.success) {
        const currentUserState = store.getState().user;

        let newCompany = null;

        if (response.data) {
          newCompany = response.data;
        } else if (response.company) {
          newCompany = response.company;
        } else if (response.selectedCompany) {
          newCompany = response.selectedCompany;
        } else if (typeof response === 'object' && response.id) {
          newCompany = response;
        }

        if (newCompany) {
          const mappedCompany = {
            ...newCompany,
            name: newCompany.companyName || newCompany.name,
            status: newCompany.isActive ? 'ACTIVE' : 'INACTIVE',
          };

          const userData = {
            token: currentUserState.token,
            user: { ...currentUserState.user, ...response },
            selectedOrganization: response.selectedOrganization || currentUserState.selectedOrganization,
            selectedCompany: mappedCompany,
          };

          dispatch(setUserData(userData as any));

          const existingCompanies = currentUserState.companies || [];
          const companyExists = existingCompanies.some((company: any) => company.id === mappedCompany.id);

          if (!companyExists) {
            dispatch(addCompany(mappedCompany));
          }

          document.cookie = 'has_selected_company=true; path=/; SameSite=Lax; Secure';

          console.log('Successfully added and selected company:', mappedCompany);
        } else {
          console.warn('No company data found in response:', response);
        }

        // Set redirect path for immediate redirect
        const targetPath = '/';
        setRedirectPath(targetPath);

        setTimeout(() => {
          setCurrentStep(4);
          setStatus('add-company-success');
        }, 300);
      } else {
        throw new Error(response?.message || 'Failed to connect company.');
      }
    } catch (error: any) {
      console.error('Add company error:', error);
      setStatus('error');
    }
  };

  // Show GlobalLoading when fetching company data
  if (isFetchingCompanyData) {
    return <GlobalLoading message="Fetching company details..." />;
  }

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return (
          <div className="space-y-8">
            <div className="flex justify-center items-center flex-col">
              <div className="relative w-16 h-16 mb-4">
                <Loader2 className="w-16 h-16 text-[#007AFF] animate-spin" />
              </div>
            </div>

            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {isAddCompany ? 'Connecting QuickBooks Company' : 'Authenticating QuickBooks Account'}
              </h2>
              <p className="text-gray-600 mb-6">
                {isAddCompany
                  ? "We're connecting your QuickBooks company to FinBoard"
                  : "We're securely authenticating your QuickBooks account"}
              </p>
            </div>

            <div className="w-full max-w-md mx-auto space-y-3">
              {steps.map((step) => {
                const isActive = step.step === currentStep;
                const isCompleted = step.step < currentStep;

                return (
                  <div
                    key={step.label}
                    className="flex items-center space-x-3 p-3 bg-white rounded-xl border border-[#EFF1F5]"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-300
                        ${
                          isCompleted
                            ? 'bg-[#007AFF] text-white'
                            : isActive
                            ? 'bg-[#007AFF] text-white'
                            : 'bg-gray-100 text-gray-400'
                        }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4" /> : <div className="w-4 h-4" />}
                    </div>
                    <span
                      className={`font-medium ${
                        isCompleted ? 'text-[#007AFF]' : isActive ? 'text-[#007AFF]' : 'text-gray-500'
                      }`}
                    >
                      {step.label}
                    </span>
                    {isActive && <Loader2 className="w-4 h-4 animate-spin text-[#007AFF] ml-auto" />}
                  </div>
                );
              })}
            </div>
          </div>
        );
      case 'success':
      case 'add-company-success':
        return (
          <div className="space-y-6 text-center">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-[#007AFF] rounded-full flex items-center justify-center">
                <Check className="w-8 h-8 text-white" />
              </div>
            </div>
            <h2 className="text-xl font-semibold text-gray-800">
              {status === 'add-company-success' ? 'Company Connected Successfully!' : 'Authentication Successful!'}
            </h2>
            <p className="text-gray-600">
              {selectedCompany || status === 'add-company-success'
                ? 'Redirecting to dashboard...'
                : 'Redirecting to organization selection...'}
            </p>
          </div>
        );
      case 'error':
        return (
          <div className="space-y-6 text-center">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-8 h-8 text-white" />
              </div>
            </div>
            <h2 className="text-xl font-semibold text-gray-800">Connection Failed</h2>
            <p className="text-gray-600 mb-6">
              {isAddCompany
                ? 'Unable to connect your QuickBooks company. Please try again.'
                : 'Unable to authenticate your QuickBooks account. Please try again.'}
            </p>
            <Button
              onClick={() => window.location.reload()}
              className="bg-[#0071D3] hover:bg-[#0056A3] text-white px-6"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg mx-auto">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">{renderContent()}</div>
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg mx-auto">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
          <div className="space-y-8">
            <div className="flex justify-center items-center flex-col">
              <div className="relative w-16 h-16 mb-4">
                <Loader2 className="w-16 h-16 text-[#007AFF] animate-spin" />
              </div>
            </div>
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Initializing Connection</h2>
              <p className="text-gray-600">Setting up your QuickBooks integration...</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function QuickbooksCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <CallbackHandler />
    </Suspense>
  );
}
