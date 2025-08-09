'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  setSelectedOrganization,
  setUserData,
  clearCompanies,
  selectRedirectTo,
  updateOrganizationData,
} from '@/lib/store/slices/userSlice';
import { Plus, ArrowLeft, Loader2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCreateOrganization } from '@/hooks/query-hooks/useOrganization';
import { useOnboardingForm } from '@/hooks/query-hooks/useOnboarding';
import { setNewUserFalse } from '@/lib/store/slices/userSlice';
import FinBoardOnboarding from './OnBoardingForm';
import GlobalLoading from '@/components/ui/common/GlobalLoading';

const OrganizationSelectionPage = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.user.user);
  const token = useAppSelector((state) => state.user.token);
  const newUser = useAppSelector((state) => state.user.newUser);
  const selectedOrganization = useAppSelector((state) => state.user.selectedOrganization);
  const redirectTo = useAppSelector(selectRedirectTo);
  const isSelectedCompanyNull = useAppSelector(
    (state) => state.user.selectedCompany === null || state.user.selectedCompany === undefined
  );
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const currentSelectedOrgId = selectedOrganization?.id;
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isAutoSelecting, setIsAutoSelecting] = useState(false);
  const [hasShownAutoSelectMessage, setHasShownAutoSelectMessage] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Add timeout safeguard to prevent infinite loading
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (isInitialLoading) {
        console.warn('Initial loading timeout reached, forcing UI to show');
        setIsInitialLoading(false);
      }
    }, 10000); // 10 second timeout

    return () => clearTimeout(timeout);
  }, [isInitialLoading]);

  const [businessName, setBusinessName] = useState('');
  const [onboardingAnswers, setOnboardingAnswers] = useState<Record<string, string>>({});
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [hasAutoSelected, setHasAutoSelected] = useState(false);

  // React Query mutations
  const createOrganizationMutation = useCreateOrganization();
  const onboardingFormMutation = useOnboardingForm();

  // Early detection for auto-selection scenarios
  const shouldAutoSelect = () => {
    if (!user?.organizations || newUser || hasAutoSelected || isAutoSelecting) return false;

    // Single organization - auto-select
    if (user.organizations.length === 1) return true;

    // Multiple organizations with existing selection - auto-select
    if (user.organizations.length > 1 && selectedOrganization) return true;

    return false;
  };

  // Show GlobalLoading immediately if auto-selection should happen
  const shouldShowGlobalLoading = () => {
    // Show loading while user data is loading
    if (!user) return true;

    // Show loading if auto-selection should happen
    if (shouldAutoSelect()) return true;

    // Show loading during initial load to prevent UI flashing
    if (isInitialLoading) return true;

    // Show loading during auto-selection process
    if (isAutoSelecting) return true;

    return false;
  };

  // Check if we should show the main UI (not loading, not onboarding)
  const shouldShowMainUI = () => {
    return !shouldShowGlobalLoading() && !newUser && !showCreateForm;
  };

  // Onboarding questions and options
  const onboardingQuestions = {
    isAccountingFirm: 'Are you an accounting/bookkeeping firm managing multiple clients?',
    source: 'How did you hear about FinBoard?',
    timeSpent: 'How much time do you or your team typically spend on financial reporting in a month?',
    sheetsFamiliarity: 'How familiar are you with the Google Sheets ecosystem?',
    desiredOutcome: 'What outcome are you hoping FinBoard will help you achieve?',
    finboardHelpful:
      'If you find Finboard helpful, would you be open to sharing your experience on the QuickBooks App Store? It helps small teams like ours grow through word of mouth.',
    organizationName: 'What is your organization name?',
  };

  const sourceOptions = [
    { id: 1, name: 'Google Ads' },
    { id: 2, name: 'QuickBook App Store' },
    { id: 3, name: 'Google Workspace Marketplace' },
    { id: 4, name: 'Social Media (Reddit, etc.)' },
    { id: 5, name: 'Friend or Colleague Recommendation' },
    { id: 6, name: 'Other' },
  ];

  const timeSpentOptions = [
    { id: 1, name: '0-4 hours' },
    { id: 2, name: '4-8 hours' },
    { id: 3, name: '1-2 days' },
    { id: 4, name: '2-4 days' },
    { id: 5, name: '>4 days' },
  ];

  const sheetsFamiliarityOptions = [
    { id: 1, name: 'Beginner – view or make simple edits' },
    { id: 2, name: 'Intermediate – use formulas, filters, basic charts' },
    { id: 3, name: 'Advanced – build dashboards, pivot tables, or automations' },
  ];

  const finboardHelpfulOptions = [
    { id: 1, name: '✓ Yes, happy to if I find value' },
    { id: 2, name: '✗ No, not at this time' },
  ];

  const isOnboardingStepValid = (): boolean => {
    switch (onboardingStep) {
      case 1:
        return Boolean(
          onboardingAnswers[onboardingQuestions.isAccountingFirm] &&
            onboardingAnswers[onboardingQuestions.source] &&
            (onboardingAnswers[onboardingQuestions.source] !== 'Other' ||
              (onboardingAnswers[onboardingQuestions.source] === 'Other' && onboardingAnswers['sourceOther']?.trim()))
        );
      case 2:
        return Boolean(
          onboardingAnswers[onboardingQuestions.timeSpent] && onboardingAnswers[onboardingQuestions.sheetsFamiliarity]
        );
      case 3:
        return Boolean(
          onboardingAnswers[onboardingQuestions.desiredOutcome]?.trim() &&
            onboardingAnswers[onboardingQuestions.finboardHelpful]
        );
      case 4:
        return Boolean(onboardingAnswers[onboardingQuestions.organizationName]?.trim());
      default:
        return false;
    }
  };

  const handleOnboardingNext = () => {
    if (onboardingStep < 4) {
      setOnboardingStep(onboardingStep + 1);
      setError(null);
    } else {
      handleOnboardingSubmit();
    }
  };

  const handleOnboardingBack = () => {
    if (onboardingStep > 1) {
      setOnboardingStep(onboardingStep - 1);
      setError(null);
    }
  };

  // Forward declaration for handleOnboardingSubmit
  const handleOnboardingSubmit = async () => {
    if (!onboardingAnswers[onboardingQuestions.organizationName]?.trim()) {
      setError('Please enter your organization name');
      return;
    }

    setError(null);

    try {
      const response = await onboardingFormMutation.mutateAsync({
        orgName: onboardingAnswers[onboardingQuestions.organizationName],
        userInputs: onboardingAnswers,
        orgId: currentSelectedOrgId,
      });

      console.log('response', response);

      if (response?.organization) {
        console.log('Onboarding form submitted successfully, setting newUser to false');
        console.log('Before setNewUserFalse - newUser state:', newUser);
        dispatch(setNewUserFalse());
        console.log('After setNewUserFalse dispatched');
      }

      if (response?.organization) {
        const newOrganization = response.organization;
        const newRole = response.role;

        const organizationToSelect = {
          id: newOrganization.id,
          name: newOrganization.name,
          status: newOrganization.status,
          enabledFeatures: newOrganization.enabledFeatures || [],
          billingEmail: newOrganization.billingEmail,
          contactEmail: newOrganization.contactEmail,
          companies: [], // Will be populated when companies are loaded
          role: {
            id: newRole.id,
            name: newRole.name,
            key: newRole.key,
            canManageUsers: newRole.canManageUsers,
            canManageQuickBooks: newRole.canManageQuickBooks,
          },
        };

        // Clear companies array to ensure fresh start for new organization
        dispatch(clearCompanies());

        // Check if this organization already exists in the user's organizations
        const existingOrgIndex = user?.organizations?.findIndex((org) => org.organization.id === newOrganization.id);

        console.log('Before update - existingOrgIndex:', existingOrgIndex);
        console.log('Before update - user organizations:', user?.organizations);
        console.log('Before update - newOrganization:', newOrganization);

        if (existingOrgIndex !== undefined && existingOrgIndex !== -1) {
          // Use the new updateOrganizationData action to properly update the Redux store
          dispatch(
            updateOrganizationData({
              id: newOrganization.id,
              name: newOrganization.name,
              status: newOrganization.status,
              enabledFeatures: newOrganization.enabledFeatures,
              billingEmail: newOrganization.billingEmail,
              contactEmail: newOrganization.contactEmail,
              role: newRole,
            })
          );
          console.log('Updated existing organization using updateOrganizationData:', newOrganization.name);
        } else {
          // Add new organization to the array
          const updatedOrganizations = [
            ...(user?.organizations || []),
            {
              organization: newOrganization,
              role: newRole,
            },
          ];
          console.log('Added new organization:', newOrganization.name);

          // Update the user's role to match the new organization's role
          const updatedUser = user
            ? {
                ...user,
                role: {
                  id: newRole.id,
                  key: newRole.key,
                  name: newRole.name,
                  canManageUsers: newRole.canManageUsers,
                  canManageQuickBooks: newRole.canManageQuickBooks,
                },
                selectedOrganization: organizationToSelect,
                organizations: updatedOrganizations,
                newUser: false,
              }
            : null;

          if (updatedUser) {
            dispatch(
              setUserData({
                user: updatedUser,
                selectedOrganization: organizationToSelect,
              })
            );
          }
        }

        // Update the selected organization
        dispatch(setSelectedOrganization(organizationToSelect));

        // Set cookie to indicate organization is selected
        document.cookie = 'has_selected_organization=true; path=/; SameSite=Lax; Secure';

        // Always redirect to company selection first, even if we have redirectTo
        // The company selection page will handle the redirectTo logic
        console.log('Organization created, redirecting to company selection');
        router.push('/company-selection');
      } else {
        throw new Error('No organization data received from server');
      }
    } catch (err: any) {
      console.error('Failed to submit onboarding form:', err);
      setError(err.message || 'Failed to submit onboarding form. Please try again.');
    }
  };

  useEffect(() => {
    if (!token?.accessToken) {
      router.push('/login');
    }
  }, [token, router]);

  // Handle organization logic
  useEffect(() => {
    console.log('Organization selection - user organizations:', user?.organizations);
    console.log('Current selected organization:', selectedOrganization);
    console.log('newUser:', newUser);

    // If newUser is true, show onboarding form regardless of existing organizations
    if (newUser) {
      console.log('New user detected, showing onboarding form');
      setIsInitialLoading(false); // Allow UI to show onboarding
      return; // Don't auto-select, let the onboarding form handle it
    }

    // If user data is still loading, keep initial loading state
    if (!user?.organizations) {
      return; // Still loading
    }

    // User data is loaded, we can now determine what to show
    setIsInitialLoading(false);

    // If already auto-selected, don't repeat
    if (hasAutoSelected) {
      return;
    }

    // Check if auto-selection should happen
    if (shouldAutoSelect()) {
      console.log('Auto-selection scenario detected, starting auto-selection');
      setHasAutoSelected(true); // Prevent infinite loop
      setIsAutoSelecting(true);
      setHasShownAutoSelectMessage(true);

      // Determine which organization to select
      let orgToSelect;
      if (user.organizations.length === 1) {
        orgToSelect = user.organizations[0];
      } else if (user.organizations.length > 1 && selectedOrganization) {
        orgToSelect = user.organizations?.find((org) => org.organization.id === selectedOrganization.id);
      }

      // Safety check - ensure organization exists
      if (!orgToSelect || !orgToSelect.organization || !orgToSelect.role) {
        console.error('Invalid organization data for auto-selection');
        setIsAutoSelecting(false);
        setHasAutoSelected(false); // Reset auto-selection state
        return;
      }

      const organizationToSelect = {
        id: orgToSelect.organization.id,
        name: orgToSelect.organization.name,
        status: orgToSelect.organization.status,
        enabledFeatures: orgToSelect.organization.enabledFeatures || [],
        billingEmail: orgToSelect.organization.billingEmail,
        contactEmail: orgToSelect.organization.contactEmail,
        companies: [], // Will be populated when companies are loaded
        role: {
          id: orgToSelect.role.id,
          key: orgToSelect.role.key,
          name: orgToSelect.role.name,
          canManageUsers: orgToSelect.role.canManageUsers,
          canManageQuickBooks: orgToSelect.role.canManageQuickBooks,
        },
      };

      // Clear companies array to ensure fresh start for new organization
      dispatch(clearCompanies());

      // Update the selected organization
      dispatch(setSelectedOrganization(organizationToSelect));

      // Update the user's role to match the selected organization's role
      const updatedUser = {
        ...user,
        role: {
          id: orgToSelect.role.id,
          key: orgToSelect.role.key,
          name: orgToSelect.role.name,
          canManageUsers: orgToSelect.role.canManageUsers,
          canManageQuickBooks: orgToSelect.role.canManageQuickBooks,
        },
        selectedOrganization: organizationToSelect,
        newUser: false, // Explicitly set newUser to false
      };

      dispatch(
        setUserData({
          user: updatedUser,
          selectedOrganization: organizationToSelect,
        })
      );

      // Set cookie to indicate organization is selected
      document.cookie = 'has_selected_organization=true; path=/; SameSite=Lax; Secure';

      // Always redirect to company selection first, even if we have redirectTo
      // The company selection page will handle the redirectTo logic
      console.log('Organization selected, redirecting to company selection');
      router.push('/company-selection');
    }
    // If multiple organizations without existing selection, stay on this page for selection
  }, [user, hasAutoSelected, selectedOrganization, newUser]);

  // Don't auto-preselect from Redux state when user is on organization selection page
  // Let the user make an explicit choice
  useEffect(() => {
    // Only set selectedOrgId if user explicitly selects an organization
    // Don't auto-preselect from Redux state to avoid confusion
  }, []);

  // Check for newUser first, regardless of loading state
  if (newUser) {
    return (
      <FinBoardOnboarding
        onSubmit={async (payload) => {
          try {
            const response = await onboardingFormMutation.mutateAsync(payload);

            if (response?.organization) {
              console.log('Onboarding form submitted successfully, setting newUser to false');
              dispatch(setNewUserFalse());

              const newOrganization = response.organization;
              const newRole = response.role;

          const organizationToSelect = {
                id: newOrganization.id,
                name: newOrganization.name,
                status: newOrganization.status,
                enabledFeatures: newOrganization.enabledFeatures || [],
                billingEmail: newOrganization.billingEmail,
                contactEmail: newOrganization.contactEmail,
                companies: [],
                role: {
                  id: newRole.id,
                  key: newRole.key,
                  name: newRole.name,
                  canManageUsers: newRole.canManageUsers,
                  canManageQuickBooks: newRole.canManageQuickBooks,
                },
              };

              dispatch(clearCompanies());
              dispatch(setSelectedOrganization(organizationToSelect));

              // Check if this organization already exists in the user's organizations
              const existingOrgIndex = user?.organizations?.findIndex(
                (org) => org.organization.id === newOrganization.id
              );

              if (existingOrgIndex !== undefined && existingOrgIndex !== -1) {
                // Use the new updateOrganizationData action to properly update the Redux store
                dispatch(
                  updateOrganizationData({
                    id: newOrganization.id,
                    name: newOrganization.name,
                    status: newOrganization.status,
                    enabledFeatures: newOrganization.enabledFeatures,
                    billingEmail: newOrganization.billingEmail,
                    contactEmail: newOrganization.contactEmail,
                    role: newRole,
                  })
                );
                console.log('Updated existing organization using updateOrganizationData:', newOrganization.name);
              } else {
                // Add new organization to the array
                const updatedOrganizations = [
                  ...(user?.organizations || []),
                  {
                    organization: newOrganization,
                    role: newRole,
                  },
                ];
                console.log('Added new organization:', newOrganization.name);

                const updatedUser = user
                  ? {
                      ...user,
                      role: {
                        id: newRole.id,
                        key: newRole.key,
                        name: newRole.name,
                        canManageUsers: newRole.canManageUsers,
                        canManageQuickBooks: newRole.canManageQuickBooks,
                      },
                      selectedOrganization: organizationToSelect,
                      organizations: updatedOrganizations,
                      newUser: false,
                    }
                  : null;

                if (updatedUser) {
                  dispatch(
                    setUserData({
                      user: updatedUser,
                      selectedOrganization: organizationToSelect,
                    })
                  );
                }
              }

              document.cookie = 'has_selected_organization=true; path=/; SameSite=Lax; Secure';
              router.push('/company-selection');
            }
          } catch (err: any) {
            console.error('Failed to submit onboarding form:', err);
            setError(err.message || 'Failed to submit onboarding form. Please try again.');
          }
        }}
        isLoading={onboardingFormMutation.isPending}
      />
    );
  }

  // Show loading state while user data is being loaded
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="w-full max-w-2xl rounded-lg p-8">
          {/* Fixed Content Area */}
          <div className="flex items-center justify-center h-[400px]">
            <GlobalLoading message="Loading your account" />
          </div>
        </div>
      </div>
    );
  }

  const handleOrganizationSelect = (orgId: string) => {
    setSelectedOrgId(orgId);
  };

  const handleCreateOrganization = async () => {
    if (!businessName.trim()) {
      setError('Please enter a business name');
      return;
    }

    setError(null);

    try {
      await createOrganizationMutation.mutateAsync({ businessName });
    } catch (err: any) {
      console.error('Failed to create organization:', err);
      setError(err.message || 'Failed to create organization. Please try again.');
    }
  };

  const handleConnect = async () => {
    if (!selectedOrgId) {
      setError('Please select an organization to continue');
      return;
    }

    setError(null);

    try {
      const selectedOrg = user.organizations?.find((org) => org.organization.id === selectedOrgId);

      if (!selectedOrg) {
        throw new Error('Selected organization not found');
      }

      // Create the organization object in the expected format
        const organizationToSelect = {
        id: selectedOrg.organization.id,
        name: selectedOrg.organization.name,
        status: selectedOrg.organization.status,
        enabledFeatures: selectedOrg.organization.enabledFeatures || [],
        billingEmail: selectedOrg.organization.billingEmail,
        contactEmail: selectedOrg.organization.contactEmail,
        companies: [], // Will be populated when companies are loaded
        role: {
          id: selectedOrg.role.id,
          key: selectedOrg.role.key,
          name: selectedOrg.role.name,
          canManageUsers: selectedOrg.role.canManageUsers,
          canManageQuickBooks: selectedOrg.role.canManageQuickBooks,
        },
      };

      // Clear companies array to ensure fresh start for new organization
      dispatch(clearCompanies());

      // Update the selected organization
      dispatch(setSelectedOrganization(organizationToSelect));

      // Update the user's role to match the selected organization's role
      const updatedUser = {
        ...user,
        role: {
          id: selectedOrg.role.id,
          key: selectedOrg.role.key,
          name: selectedOrg.role.name,
          canManageUsers: selectedOrg.role.canManageUsers,
          canManageQuickBooks: selectedOrg.role.canManageQuickBooks,
        },
        selectedOrganization: organizationToSelect,
        newUser: false, // Explicitly set newUser to false
      };

      dispatch(
        setUserData({
          user: updatedUser,
          selectedOrganization: organizationToSelect,
        })
      );

      // Set cookie to indicate organization is selected
      document.cookie = 'has_selected_organization=true; path=/; SameSite=Lax; Secure';

      // Always redirect to company selection first, even if we have redirectTo
      // The company selection page will handle the redirectTo logic
      console.log('Organization selected, redirecting to company selection');
      router.push('/company-selection');
    } catch (err: any) {
      console.error('Error setting organization:', err);
      setError(err.message || 'Error setting organization');
    }
  };

  // Determine if back button should be shown
  const shouldShowBackButton = () => {
    // Never show back button during any loading state
    if (shouldShowGlobalLoading()) return false;

    // Show back button if user came from a page with selected company
    if (!isSelectedCompanyNull) return true;

    // Show back button if user has multiple organizations (they can go back to choose)
    if (user?.organizations && user.organizations.length > 1) return true;

    // Don't show back button for auto-selection scenarios
    if (hasShownAutoSelectMessage && user?.organizations?.length === 1) return false;

    return false;
  };

  if (showCreateForm) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="w-full max-w-2xl rounded-lg border border-gray-200 p-8">
          {/* Fixed Header */}
          <div className="mb-8 flex items-center h-8">
            {shouldShowBackButton() ? (
              <button onClick={() => router.back()} className="mr-4">
                <ArrowLeft className="h-5 w-5 text-gray-500" />
              </button>
            ) : (
              <div className="h-8"></div>
            )}
          </div>

          {/* Fixed Content Area */}
          <div className="flex flex-col items-center justify-center space-y-6 py-8 min-h-[200px]">
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">Create Your Organization</h2>
              <p className="text-gray-500 mb-6">Let's get started by setting up your business organization</p>
            </div>

            <div className="w-full max-w-md space-y-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">What is your business name (Doing Business As, DBA)?</Label>
                <Input
                  id="businessName"
                  type="text"
                  placeholder="Enter your business name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full"
                />
                <p className="text-sm text-gray-500">We will use this name in all future communications with you.</p>
              </div>

              {error && <div className="text-red-500 text-sm">{error}</div>}

              <Button
                onClick={handleCreateOrganization}
                disabled={createOrganizationMutation.isPending || !businessName.trim()}
                className="w-full"
              >
                {createOrganizationMutation.isPending ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </div>
                ) : (
                  'Create Organization'
                )}
              </Button>
            </div>
          </div>

          {/* Fixed Footer */}
          <div className="h-8"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div
        className={`w-full max-w-2xl rounded-lg p-8 ${
          shouldShowGlobalLoading() ? '' : 'border-[1.5px] border-gray-200'
        }`}
      >
        {/* Fixed Header - Only show when not in any loading state */}
        {!shouldShowGlobalLoading() ? (
          <div className="mb-8 flex items-center h-8">
            {shouldShowBackButton() ? (
              <button onClick={() => router.back()} className="mr-4">
                <ArrowLeft className="h-5 w-5 text-gray-500" />
              </button>
            ) : (
              <div className="h-8"></div>
            )}
          </div>
        ) : null}

        {/* Fixed Content Area */}
        <div className="min-h-[400px]">
          {shouldShowGlobalLoading() ? (
            <div className="flex items-center justify-center h-[400px]">
              <GlobalLoading message="Setting up your organization" />
            </div>
          ) : shouldShowMainUI() ? (
            <div className="flex flex-col items-center justify-center space-y-6 py-8">
              <div className="text-center">
                <h2 className="text-2xl font-semibold mb-2">Select Your Organization</h2>
                <p className="text-gray-500 mb-6">Choose the organization you want to work with</p>
              </div>

              <div className="w-full max-w-md">
                {!user.organizations ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
                      <span className="text-gray-500">Loading organizations...</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 max-h-80 overflow-y-auto">
                    {user.organizations?.map((org) => (
                      <button
                        key={org.organization.id}
                        onClick={() => handleOrganizationSelect(org.organization.id)}
                        className="p-3 rounded-xl border border-[#EFF1F5] bg-white text-primary text-left w-full"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1 text-left">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium">{org.organization.name}</p>
                            </div>
                            <p className="text-sm text-gray-500">Role: {org.role.name}</p>
                            <p
                              className={`text-sm ${
                                org.organization.status === 'ACTIVE' ? 'text-[#4CAF50]' : 'text-red-500'
                              }`}
                            >
                              {org.organization.status}
                            </p>
                          </div>
                          {selectedOrgId === org.organization.id && (
                            <div className="w-4 h-4 bg-white rounded-full border border-[#007AFF] flex items-center justify-center">
                              <Check className="w-3 h-3 text-[#007AFF]" />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {error && <div className="text-red-500 text-sm text-center">{error}</div>}

                <div className="w-full py-6">
                  <Button
                    onClick={handleConnect}
                    disabled={!selectedOrgId || createOrganizationMutation.isPending}
                    className="w-full text-white"
                  >
                    {createOrganizationMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing...
                      </div>
                    ) : selectedOrganization?.id === selectedOrgId ? (
                      'Continue'
                    ) : (
                      'Continue'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Fixed Footer */}
        <div className="h-16"></div>
      </div>
    </div>
  );
};

export default OrganizationSelectionPage;
