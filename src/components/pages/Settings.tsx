'use client';

import { useState, useEffect } from 'react';
import { store } from '@/lib/store/store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, CheckCircle2, XCircle, Clock, ShieldCheck, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter, useSearchParams } from 'next/navigation';
import { logout } from '@/lib/api/logout';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { setMainContent, setActiveSettingsSection, selectActiveSettingsSection } from '@/lib/store/slices/uiSlice';
import Image from 'next/image';
import connectToQuickBooksMed from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_transparent_btn_med_default.svg';
import connectToQuickBooksHoverMed from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_transparent_btn_med_hover.svg';
import connectToQuickBooksHoverSmall from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_green_btn_short_hover.svg';
import connectToQuickbooksSmall from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_green_btn_short_default.svg';
import { toast } from 'sonner';
import { Search, ChevronDown, Trash2, X, Mail, Upload, Edit2, MapPin, Copy } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { EditableField } from '@/components/ui/editable-field';
import { ReadOnlyField } from '@/components/ui/read-only-field';
import { PermissionsSelector, UserPermissions } from '@/components/ui/permissions-selector';
import {
  Dialog as AlertDialog,
  DialogContent as AlertDialogContent,
  DialogHeader as AlertDialogHeader,
  DialogTitle as AlertDialogTitle,
  DialogFooter as AlertDialogFooter,
} from '@/components/ui/dialog';
import { useUrlParams } from '@/lib/utils/urlParams';
import { selectHasManageUsersPermission } from '@/lib/store/slices/userSlice';
import {
  useOrganizationConnections,
  useAddConnection,
  useDisconnectConnection,
  useOrganizationCompanies,
  useOrganizationUsers,
  useAddOrganizationUser,
  useUpdateOrganizationUser,
  useDeleteOrganizationUser,
  useUpdateOrganizationName,
} from '@/hooks/query-hooks/useOrganization';
import { useClearReduxState } from '@/hooks/useClearReduxState';
import { clearBearerToken } from '@/lib/auth/tokenUtils';

interface DataSource {
  id: string;
  name: string;
  type: string;
  status: string;
  lastRefreshedAt: string;
}

const Settings = ({ onBackClick }: { onBackClick: () => void }) => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { navigateToSettings, navigateToChatSettings, navigateToContent, navigateToChat } = useUrlParams();
  const state = store.getState();
  const clearReduxState = useClearReduxState();
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [isConnecting, setIsConnecting] = useState(false);
  const activeSection = useAppSelector(selectActiveSettingsSection);

  const user = store.getState().user.selectedCompany;
  const company_id = user?.id;
  const organizationId = state.user.selectedOrganization?.id;

  // Use actual user data from Redux store
  const userData = store.getState().user.user;

  const isSuperAdmin = userData?.role?.key === 'SUPER_ADMIN';
  const canManageUsers = useAppSelector(selectHasManageUsersPermission);
  const canViewUsersRoles = canManageUsers;
  const canViewOrganization = isSuperAdmin;

  // If user cannot view any settings section, redirect away
  useEffect(() => {
    if (!canViewUsersRoles && !canViewOrganization) {
      navigateToContent('chat');
    }
  }, [canViewUsersRoles, canViewOrganization, navigateToContent]);

  // Debug logging
  console.log('Settings component state:', {
    selectedCompany: user,
    company_id,
    selectedOrganization: state.user.selectedOrganization,
    organizationId,
    userData,
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [acceptCompanies, setAcceptCompanies] = useState<string[]>(['All']);
  const [exceptCompanies, setExceptCompanies] = useState<string[]>([]);
  const [userPermissions, setUserPermissions] = useState<UserPermissions>({
    canManageUsers: false,
    canManageQuickBooks: false
  });

  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [initialUsersLoading, setInitialUsersLoading] = useState(true);
  const [deleteUserLoading, setDeleteUserLoading] = useState(false);
  const [deleteConfirmationName, setDeleteConfirmationName] = useState('');
  const [inviteUserLoading, setInviteUserLoading] = useState(false);
  const [updateUserLoading, setUpdateUserLoading] = useState(false);
  const [showAllOrgsModal, setShowAllOrgsModal] = useState(false);
  const [isEditingOrgName, setIsEditingOrgName] = useState(false);
  const [orgNameDraft, setOrgNameDraft] = useState('');

  // React Query hooks
  const {
    data: dataSources,
    isLoading: isLoadingConnections,
    isFetching: isFetchingConnections,
    error: connectionsError,
    refetch: refetchConnections,
  } = useOrganizationConnections();
  const { data: orgCompanies, isLoading: isLoadingCompanies } = useOrganizationCompanies();
  const {
    data: orgUsers,
    isLoading: isLoadingUsers,
    isFetching: isFetchingUsers,
    error: usersError,
    refetch: refetchUsers,
  } = useOrganizationUsers();

  // Mutation hooks
  const addConnectionMutation = useAddConnection();
  const disconnectConnectionMutation = useDisconnectConnection();
  const addUserMutation = useAddOrganizationUser();
  const updateUserMutation = useUpdateOrganizationUser();
  const deleteUserMutation = useDeleteOrganizationUser();
  const updateOrgNameMutation = useUpdateOrganizationName();

  // Loading states for individual operations
  const [disconnectingConnectionId, setDisconnectingConnectionId] = useState<string | null>(null);

  // Handle settings section from URL parameters
  useEffect(() => {
    const sectionFromUrl = searchParams.get('settings-section');
    const section = searchParams.get('section');

    // Handle both old settings-section and new section parameters
    const activeSection = section || sectionFromUrl;

    if (activeSection) {
      if (['users-roles', 'organization'].includes(activeSection)) {
        dispatch(setActiveSettingsSection(activeSection as any));
        // Ensure we're in settings view when settings-section parameter is present
        dispatch(setMainContent('settings'));
        setError(null); // Clear any previous error
      } else {
        // Invalid section parameter
        setError(
          `Invalid section: "${activeSection}". Available sections are: data-connections, profile, users-roles, organization`
        );
        dispatch(setMainContent('settings'));
      }
    }
  }, [dispatch, searchParams]);

  const handleSectionChange = (section: 'data-connections' | 'profile' | 'users-roles' | 'organization') => {
    dispatch(setActiveSettingsSection(section));
    // Use the new navigateToChatSettings function for the chat settings route
    navigateToChatSettings(section);
  };

  // Ensure current section is allowed
  useEffect(() => {
    if (activeSection === 'users-roles' && !canViewUsersRoles) {
      if (canViewOrganization) {
        handleSectionChange('organization');
      } else {
        navigateToContent('chat');
      }
    }
    if (activeSection === 'organization' && !canViewOrganization) {
      if (canViewUsersRoles) {
        handleSectionChange('users-roles');
      } else {
        navigateToContent('chat');
      }
    }
  }, [activeSection, canViewUsersRoles, canViewOrganization]);

  const companyPermissions = {
    Finboard: 'Full Access',
    Amazon: 'No Access',
    Tesla: 'No Access',
    Stripe: 'Full Access',
    FindOnline: 'Full Access',
    'Coca Cola': 'Full Access',
  };


  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'connected':
        return <CheckCircle2 className="h-4 w-4 mr-1 text-green-600" />;
      case 'disconnected':
        return <XCircle className="h-4 w-4 mr-1 text-red-600" />;
      case 'expired':
        return <Clock className="h-4 w-4 mr-1 text-orange-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'connected':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'disconnected':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'expired':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const handleConnect = async (sourceId: string) => {
    try {
      setIsConnecting(true);
      const result = await addConnectionMutation.mutateAsync();
      if (result.redirectUrl) {
        window.open(result.redirectUrl, '_self');
      } else {
        console.error('No redirect URL provided');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async (sourceId: string) => {
    try {
      setDisconnectingConnectionId(sourceId);
      await disconnectConnectionMutation.mutateAsync(sourceId);
    } catch (error) {
      console.error('Error disconnecting account:', error);
    } finally {
      setDisconnectingConnectionId(null);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      clearBearerToken();
      await clearReduxState();
      router.push('/login');
      toast.success('Logged out successfully');
    } catch (e) {
      console.error('Error during logout:', e);
      alert('Error during logout. Please try again.');
    }
  };

  const filteredSources =
    activeTab === 'all'
      ? dataSources || []
      : (dataSources || []).filter((source: any) => source.status.toLowerCase() === activeTab.toLowerCase());

  // const renderDataConnections = () => (
  //   <Card className="border-gray-200 w-full">
  //     <div className={'w-full flex justify-between items-center px-6'}>
  //       <div>
  //         <div className="text-xl font-semibold">Data Source</div>
  //         <div className="text-gray-500">Manage your QuickBooks and other data connections</div>
  //       </div>
  //       <button className={'min-w-fit'} onClick={() => handleConnect('')} disabled={isConnecting}>
  //         <Image
  //           src={connectToQuickBooksMed || '/placeholder.svg'}
  //           className="w-full h-full"
  //           alt="Connect to QuickBooks"
  //           onMouseEnter={(e) => (e.currentTarget.src = connectToQuickBooksHoverMed.src)}
  //           onMouseLeave={(e) => (e.currentTarget.src = connectToQuickBooksMed.src)}
  //         />
  //       </button>
  //     </div>
  //     <CardContent>
  //       <div className="flex items-center justify-between mb-7">
  //         {/*<Tabs value={activeTab} onValueChange={setActiveTab}>*/}
  //         {/*    <TabsList className="flex space-x-2 rounded-md bg-gray-100 p-1">*/}
  //         {/*        <TabsTrigger*/}
  //         {/*            value="all"*/}
  //         {/*            className={`rounded-md px-4 py-1 text-sm ${activeTab === "all" ? "bg-white shadow-sm" : ""}`}*/}
  //         {/*        >*/}
  //         {/*            All*/}
  //         {/*        </TabsTrigger>*/}
  //         {/*        <TabsTrigger*/}
  //         {/*            value="connected"*/}
  //         {/*            className={`rounded-md px-4 py-1 text-sm ${activeTab === "connected" ? "bg-white shadow-sm" : ""}`}*/}
  //         {/*        >*/}
  //         {/*            Connected*/}
  //         {/*        </TabsTrigger>*/}
  //         {/*        <TabsTrigger*/}
  //         {/*            value="disconnected"*/}
  //         {/*            className={`rounded-md px-4 py-1 text-sm ${activeTab === "disconnected" ? "bg-white shadow-sm" : ""}`}*/}
  //         {/*        >*/}
  //         {/*            Disconnected*/}
  //         {/*        </TabsTrigger>*/}
  //         {/*        <TabsTrigger*/}
  //         {/*            value="expired"*/}
  //         {/*            className={`rounded-md px-4 py-1 text-sm ${activeTab === "expired" ? "bg-white shadow-sm" : ""}`}*/}
  //         {/*        >*/}
  //         {/*            Expired*/}
  //         {/*        </TabsTrigger>*/}
  //         {/*    </TabsList>*/}
  //         {/*</Tabs>*/}
  //       </div>

  //       {isLoadingConnections ? (
  //         <div className="flex justify-center items-center h-64">
  //           <span className="text-lg text-gray-600">Loading...</span>
  //         </div>
  //       ) : isConnecting ? (
  //         <div className="flex justify-center items-center h-64">
  //           <span className="text-lg text-gray-600">Connecting...</span>
  //         </div>
  //       ) : connectionsError ? (
  //         <div className="text-center py-8">
  //           <p className="text-red-600">Failed to load data sources. Please try again.</p>
  //           <Button variant="outline" onClick={() => refetchConnections()} className="mt-4">
  //             Try Again
  //           </Button>
  //         </div>
  //       ) : filteredSources.length === 0 ? (
  //         <div className="text-center py-8">
  //           <p className="text-gray-500">No data sources found.</p>
  //           <button onClick={() => handleConnect('')} disabled={isConnecting} className="mt-4">
  //             <Image
  //               src={connectToQuickBooksMed || '/placeholder.svg'}
  //               alt="Connect to QuickBooks"
  //               onMouseEnter={(e) => (e.currentTarget.src = connectToQuickBooksHoverMed.src)}
  //               onMouseLeave={(e) => (e.currentTarget.src = connectToQuickBooksMed.src)}
  //             />
  //           </button>
  //         </div>
  //       ) : (
  //         <div className="overflow-x-auto max-h-72 rounded-md border border-gray-200">
  //           <Table>
  //             <TableHeader>
  //               <TableRow className="bg-gray-50 text-left text-sm font-medium text-gray-500 border-b border-gray-200">
  //                 <TableHead className="px-4 py-3">Name</TableHead>
  //                 <TableHead className="px-4 py-3">Source</TableHead>
  //                 <TableHead className="px-4 py-3">Status</TableHead>
  //                 <TableHead className="px-4 py-3">Last Updated</TableHead>
  //                 <TableHead className="px-4 py-3">ID</TableHead>
  //                 <TableHead className="px-4 py-3">Action</TableHead>
  //               </TableRow>
  //             </TableHeader>
  //             <TableBody>
  //               {filteredSources.map((source: any) => (
  //                 <TableRow key={source.id} className="border-b border-gray-300 text-sm">
  //                   <TableCell className="px-4 py-3">{source.name}</TableCell>
  //                   <TableCell className="px-4 py-3">
  //                     <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
  //                       {source.type}
  //                     </Badge>
  //                   </TableCell>
  //                   <TableCell className="px-4 py-3">
  //                     <Badge variant="outline" className={`flex items-center ${getStatusColor(source.status)}`}>
  //                       {getStatusIcon(source.status)}
  //                       {source.status}
  //                     </Badge>
  //                   </TableCell>
  //                   <TableCell className="px-4 py-3">{formatDate(source.lastRefreshedAt)}</TableCell>
  //                   <TableCell className="px-4 py-3">{source.id.substring(0, 8)}...</TableCell>
  //                   <TableCell className="px-4 py-3">
  //                     {source.status === 'ACTIVE' && (
  //                       <button
  //                         className="text-red-600 cursor-pointer hover:text-red-800 underline-offset-1"
  //                         onClick={() => handleDisconnect(source.id)}
  //                         disabled={isConnecting || disconnectingConnectionId === source.id}
  //                       >
  //                         {disconnectingConnectionId === source.id ? (
  //                           <div className="flex items-center gap-2">
  //                             <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-600"></div>
  //                             Disconnecting...
  //                           </div>
  //                         ) : (
  //                           'Disconnect'
  //                         )}
  //                       </button>
  //                     )}
  //                     {source.status === 'INACTIVE' && (
  //                       <button onClick={() => handleConnect(source.id)} disabled={isConnecting}>
  //                         <Image
  //                           src={connectToQuickbooksSmall || '/placeholder.svg'}
  //                           alt={'Connect to QuickBooks'}
  //                           onMouseEnter={(e) => {
  //                             const img = e.currentTarget;
  //                             img.src = connectToQuickBooksHoverSmall.src;
  //                           }}
  //                           onMouseLeave={(e) => {
  //                             const img = e.currentTarget;
  //                             img.src = connectToQuickbooksSmall.src;
  //                           }}
  //                         />
  //                       </button>
  //                     )}
  //                   </TableCell>
  //                 </TableRow>
  //               ))}
  //             </TableBody>
  //           </Table>
  //         </div>
  //       )}
  //     </CardContent>
  //   </Card>
  // );

  // const renderProfile = () => {
  //   const userData = store.getState().user.user;

  //   const formatDate = (dateString: string) => {
  //     return new Date(dateString).toLocaleString('en-US', {
  //       year: 'numeric',
  //       month: 'short',
  //       day: 'numeric',
  //       hour: '2-digit',
  //       minute: '2-digit',
  //     });
  //   };

  //   return (
  //     <div className="space-y-6">
  //       {/* Profile Card */}
  //       <Card className="border-gray-200">
  //         <CardHeader>
  //           <CardTitle className="text-xl font-semibold">Profile</CardTitle>
  //           <CardDescription className="text-gray-500">Your account details</CardDescription>
  //         </CardHeader>
  //         <CardContent>
  //           <div className="space-y-8">
  //             {/* Personal Information Section */}
  //             <div>
  //               <h3 className="text-lg font-medium text-gray-900 mb-4">Personal Information</h3>
  //               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  //                 <div className="space-y-1">
  //                   <p className="text-xs text-gray-500 uppercase tracking-wide">Name</p>
  //                   <p className="text-sm text-gray-900">
  //                     {userData ? `${userData.firstName} ${userData.lastName}` : 'Not available'}
  //                   </p>
  //                 </div>
  //                 <div className="space-y-1">
  //                   <p className="text-xs text-gray-500 uppercase tracking-wide">Email</p>
  //                   <p className="text-sm text-gray-900">{userData?.email || 'Not available'}</p>
  //                 </div>
  //                 <div className="space-y-1">
  //                   <p className="text-xs text-gray-500 uppercase tracking-wide">Last Login</p>
  //                   <p className="text-sm text-gray-900">
  //                     {userData?.lastLoginTime ? formatDate(userData.lastLoginTime) : 'Not available'}
  //                   </p>
  //                 </div>
  //               </div>
  //             </div>
  //           </div>
  //         </CardContent>
  //       </Card>
  //     </div>
  //   );
  // };

  const renderOrganization = () => {
    const selectedOrganization = store.getState().user.selectedOrganization;
    const userData = store.getState().user.user;

    const handleSaveOrgName = async (newName: string) => {
      if (!selectedOrganization) {
        throw new Error('No organization selected');
      }

      await updateOrgNameMutation.mutateAsync({
        organizationId: selectedOrganization.id,
        updates: {
          name: newName,
        },
      });
      toast.success('Organization name updated successfully!');
    };

    const handleSaveLegalName = async (legalName: string) => {
      if (!selectedOrganization) {
        throw new Error('No organization selected');
      }

      await updateOrgNameMutation.mutateAsync({
        organizationId: selectedOrganization.id,
        updates: {
          legal_name: legalName,
        },
      });
      toast.success('Legal name updated successfully!');
    };

    const handleSaveContactEmail = async (email: string) => {
      if (!selectedOrganization) {
        throw new Error('No organization selected');
      }

      await updateOrgNameMutation.mutateAsync({
        organizationId: selectedOrganization.id,
        updates: {
          contact_email: email,
        },
      });
      toast.success('Contact email updated successfully!');
    };

    const handleSaveBillingEmail = async (email: string) => {
      if (!selectedOrganization) {
        throw new Error('No organization selected');
      }

      await updateOrgNameMutation.mutateAsync({
        organizationId: selectedOrganization.id,
        updates: {
          billing_email: email,
        },
      });
      toast.success('Billing email updated successfully!');
    };

    const handleCopyId = async () => {
      if (!selectedOrganization) return;
      try {
        await navigator.clipboard.writeText(selectedOrganization.id);
        toast.success('Organization ID copied to clipboard!');
      } catch (err) {
        toast.error('Failed to copy ID to clipboard');
      }
    };

    if (!selectedOrganization) {
      return (
        <div className="text-center py-8">
          <p className="text-gray-500">No organization selected</p>
        </div>
      );
    }

    return (
      <Card className="border-gray-200 bg-white shadow-sm w-full">
        <CardHeader className="bg-white border-b border-gray-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-900">Organization Profile</CardTitle>
              <CardDescription className="text-gray-500 text-sm">
                Manage your organization's profile and settings
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">ID: {selectedOrganization.id}</span>
              <button
                onClick={handleCopyId}
                className="p-1 hover:bg-gray-100 rounded-md transition-colors"
                title="Copy ID"
              >
                <Copy className="h-4 w-4 text-gray-400 hover:text-gray-600" />
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="bg-white px-6 pt-4 pb-6">
            <div className="space-y-0">
              {/* Organization Name */}
              <EditableField
                label="Organization Name"
                value={selectedOrganization.name}
                onSave={handleSaveOrgName}
                isLoading={updateOrgNameMutation.isPending}
                required
                placeholder="Enter organization name"
              />

              {/* Legal Name */}
              <EditableField
                label="Legal Name"
                value={selectedOrganization.legalName || selectedOrganization.name || ''}
                
                onSave={handleSaveLegalName}
                required
                isLoading={updateOrgNameMutation.isPending}
                placeholder="Enter legal name"
              />

              {/* Contact Email */}
              <EditableField
                label="Contact Email"
                value={selectedOrganization.contactEmail || ''}
                onSave={handleSaveContactEmail}
                required
                isLoading={updateOrgNameMutation.isPending}
                placeholder="Enter contact email"
              />

              {/* Billing Email */}
              <EditableField
                label="Billing Email"
                value={selectedOrganization.billingEmail || ''}
                onSave={handleSaveBillingEmail}
                required
                isLoading={updateOrgNameMutation.isPending}
                placeholder="Enter billing email"
              />

              {/* Status - Read Only */}
              <ReadOnlyField
                label="Status"
                value={
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        selectedOrganization.status === 'ACTIVE' ? 'bg-green-500' : 'bg-gray-400'
                      }`}
                    />
                    <span className="text-sm text-gray-900 capitalize">
                      {selectedOrganization.status.toLowerCase()}
                    </span>
                  </div>
                }
              />

              {/* Enabled Features - Read Only */}
              <div className="flex items-start justify-between py-4 border-b border-gray-100 last:border-b-0">
                <div className="w-48 flex-shrink-0 pt-2">
                  <label className="text-sm font-medium text-gray-900">Enabled Features</label>
                </div>
                
                <div className="flex-1 max-w-md">
                  <div className="flex flex-wrap gap-2">
                    {(selectedOrganization.enabledFeatures || []).length > 0 ? (
                      (selectedOrganization.enabledFeatures || []).map((feature: string) => (
                        <span
                          key={feature}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium"
                        >
                          {feature}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400 text-sm">—</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
    );
  };

  const renderLogout = () => (
    <Card className="shadow-lg border-gray-200 w-full">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Logout</CardTitle>
        <CardDescription className="text-gray-500">Sign out of your account</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="destructive" onClick={handleLogout}>
          Confirm Logout
        </Button>
      </CardContent>
    </Card>
  );

  const renderInvalidSection = () => (
    <Card className="shadow-lg border-gray-200 w-full">
      <CardHeader>
        <CardTitle className="text-xl font-semibold text-gray-900">Invalid Section</CardTitle>
        <CardDescription className="text-gray-500">The requested settings section could not be found</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-start">
              <XCircle className="h-5 w-5 text-gray-600 mt-0.5 mr-3 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-900">Section Not Found</h3>
                <p className="text-sm text-gray-700 mt-1">{error}</p>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-start">
              <ShieldCheck className="h-5 w-5 text-gray-600 mt-0.5 mr-3 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-900">Available Sections</h3>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Users & Roles</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSectionChange('users-roles')}
                      className="text-gray-700 border-gray-300 hover:bg-gray-50"
                    >
                      Go to Users & Roles
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Organization</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSectionChange('organization')}
                      className="text-gray-700 border-gray-300 hover:bg-gray-50"
                    >
                      Go to Organization
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderUsersRoles = () => {
    const filteredOrgUsers = (orgUsers || []).filter((user: any) => {
      const term = searchTerm.trim().toLowerCase();
      if (!term) return true;
      return (
        (user.name && user.name.toLowerCase().includes(term)) ||
        (user.email && user.email.toLowerCase().includes(term))
      );
    });

    return (
      <Card className="border-gray-200 bg-white shadow-sm w-full">
        <CardHeader className="bg-white border-b border-gray-100 px-6 py-4">
          <CardTitle className="text-xl font-semibold text-gray-900">Users & Roles</CardTitle>
          <CardDescription className="text-gray-500 text-sm">
            Manage your team's access and roles within the organization
          </CardDescription>
        </CardHeader>
        <CardContent className="bg-white px-6 py-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Find by name or email"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-72 pl-10 pr-4 h-9 bg-white border border-gray-300 rounded-md text-gray-900 placeholder-gray-400 focus:outline-none "
                />
              </div>
            </div>
            {canManageUsers && (
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => refetchUsers()}
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-md font-medium"
                  disabled={isFetchingUsers}
                >
                  {isFetchingUsers ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                      Refreshing...
                    </div>
                  ) : (
                    'Refresh'
                  )}
                </Button>
                <Button
                  onClick={() => handleAddUser()}
                  className="bg-gray-800 hover:bg-gray-900 text-white border-gray-800 px-4 py-2 rounded-md font-medium"
                >
                  Add users
                </Button>
              </div>
            )}
          </div>

          <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
            {isLoadingUsers ? (
              <div className="flex justify-center items-center h-40 w-full">
                <div className="flex flex-col items-center gap-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-800"></div>
                  <span className="text-lg text-gray-600">Loading users...</span>
                </div>
              </div>
            ) : isFetchingUsers && !orgUsers ? (
              <div className="flex justify-center items-center h-40 w-full">
                <div className="flex flex-col items-center gap-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-800"></div>
                  <span className="text-lg text-gray-600">Refreshing users...</span>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table className="bg-white min-w-[800px] shadow-sm border border-gray-200 rounded-lg overflow-hidden">
                  <TableHeader className="bg-gray-50">
                    <TableRow className="bg-gray-50 border-b border-gray-200">
                      <TableHead className="text-gray-600 font-medium px-6 py-4 bg-gray-50">Name</TableHead>
                      <TableHead className="text-gray-600 font-medium px-6 py-4 bg-gray-50">Company Access</TableHead>
                    <TableHead className="text-gray-600 font-medium px-6 py-4 bg-gray-50">Permissions</TableHead>
                      {canManageUsers && (
                        <TableHead className="text-gray-600 font-medium px-6 py-4 bg-gray-50">Action</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody className="bg-white overflow-y-auto max-h-[200px]">
                    {filteredOrgUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={canManageUsers ? 4 : 3} className="text-center py-8 text-gray-500">
                          {searchTerm
                            ? 'No users found matching your search criteria.'
                            : 'No users found.'}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredOrgUsers.map((user: any, index: number) => (
                        <TableRow
                          key={user.id}
                          className={`border-b border-gray-100 hover:bg-gray-50 transition-colors duration-150 ${
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                          }`}
                        >
                          <TableCell className="px-6 py-4 border-r border-gray-200">
                            <div className="flex flex-col">
                              <span className="font-medium text-gray-900">{user.name}</span>
                              <span className="text-xs text-gray-500">{user.email}</span>
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4 border-r border-gray-200">
                            {user.roleId === 'SUPER_ADMIN' ? (
                              <span className="text-gray-600">All companies accessible</span>
                            ) : (
                              (() => {
                                // Handle new API structure with acceptCompanies and exceptCompanies
                                const acceptCompanies = user.acceptCompanies || [];
                                const exceptCompanies = user.exceptCompanies || [];
                                
                                if (acceptCompanies.includes('All')) {
                                  if (exceptCompanies.length > 0) {
                                    // All except some companies
                                    const exceptNames = exceptCompanies.map((companyId: string) => {
                                      const company = (orgCompanies || []).find((c: any) => c.id === companyId);
                                      return company?.name || companyId;
                                    });
                                    const displayText = exceptNames.length > 2 
                                      ? `All except ${exceptNames.slice(0, 2).join(', ')}, ${exceptNames.length - 2} more`
                                      : `All except ${exceptNames.join(', ')}`;
                                    return (
                                      <span className="text-gray-600" title={`All except ${exceptNames.join(', ')}`}>
                                        {displayText}
                                      </span>
                                    );
                                  } else {
                                    // All companies
                                    return <span className="text-gray-600">All companies accessible</span>;
                                  }
                                } else {
                                  // Specific companies only
                                  const companyNames = acceptCompanies.map((companyId: string) => {
                                    const company = (orgCompanies || []).find((c: any) => c.id === companyId);
                                    return company?.name || companyId;
                                  });
                                  const accessString = companyNames.length > 0 ? companyNames.join(', ') : 'No Company';
                                  
                                  if (companyNames.length > 2) {
                                    const displayText = `${companyNames.slice(0, 2).join(', ')}, ${companyNames.length - 2} more`;
                                    return (
                                      <span className="text-gray-600" title={accessString}>
                                        {displayText}
                                      </span>
                                    );
                                  } else {
                                    return (
                                      <span className="text-gray-600" title={accessString}>
                                        {accessString}
                                      </span>
                                    );
                                  }
                                }
                              })()
                            )}
                          </TableCell>
                          <TableCell className="px-6 py-4 border-r border-gray-200">
                            {user.roleId === 'SUPER_ADMIN' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                All Permissions
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                {user.canManageUsers && (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                    Manage Users
                                  </span>
                                )}
                                {user.canManageQuickBooks && (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                    Manage Entities
                                  </span>
                                )}
                                {!user.canManageUsers && !user.canManageQuickBooks && (
                                  <span className="text-gray-400 text-sm">—</span>
                                )}
                              </div>
                            )}
                          </TableCell>
                          {canManageUsers && (
                            <TableCell className="px-6 py-4">
                              {user.roleId === 'SUPER_ADMIN' ? (
                                <span className="text-gray-400">--</span>
                              ) : (
                                <div className="flex items-center gap-3">
                                  <button
                                    className="text-gray-400 hover:text-blue-600 bg-transparent border-none transition-colors duration-200 p-1"
                                    onClick={() => handleEditUser(user)}
                                    title="Edit user"
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </button>
                                  <button
                                    className="text-gray-400 hover:text-red-600 bg-transparent border-none transition-colors duration-200 p-1"
                                    onClick={() => {
                                      setUserToDelete(user);
                                      setShowDeleteDialog(true);
                                    }}
                                    title="Delete user"
                                  >
                                    <Trash2Icon className="h-4 w-4" />
                                  </button>
                                </div>
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>


          {/* Invite/Manage Users Modal */}
          {showInviteModal && (
            <div
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
              onClick={() => setShowInviteModal(false)}
            >
              <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {isEditMode ? 'Edit User' : 'Invite User'}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      {isEditMode ? 'Update user details and permissions' : 'Enter emails and select a role to invite users'}
                    </p>
                  </div>
                  <X
                    onClick={() => setShowInviteModal(false)}
                    className="text-primary hover:text-primary/95 mb-6 ml-3 p-1"
                  />
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                  {/* First Name and Last Name Row */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                      <input
                        type="text"
                        value={inviteFirstName}
                        onChange={(e) => setInviteFirstName(e.target.value)}
                        disabled={isEditMode}
                        className={`w-full px-3 py-2.5 border border-gray-300 rounded-md text-gray-900 outline-none ${
                          isEditMode ? 'bg-gray-100 cursor-not-allowed' : ''
                        }`}
                        placeholder="First Name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                      <input
                        type="text"
                        value={inviteLastName}
                        onChange={(e) => setInviteLastName(e.target.value)}
                        disabled={isEditMode}
                        className={`w-full px-3 py-2.5 border border-gray-300 rounded-md text-gray-900 outline-none ${
                          isEditMode ? 'bg-gray-100 cursor-not-allowed' : ''
                        }`}
                        placeholder="Last Name"
                      />
                    </div>
                  </div>

                  {/* Quickbooks Email */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Quickbooks email</label>
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      disabled={isEditMode}
                      className={`w-full px-3 py-2.5 border border-gray-300 rounded-md text-gray-900 outline-none ${
                        isEditMode ? 'bg-gray-100 cursor-not-allowed' : ''
                      }`}
                      placeholder="Quickbooks email"
                    />
                  </div>

                  {/* User Permissions */}
                  <PermissionsSelector
                    permissions={userPermissions}
                    onPermissionsChange={setUserPermissions}
                    companies={(orgCompanies || []).filter((c: any) => c.status === 'ACTIVE')}
                    acceptCompanies={acceptCompanies}
                    exceptCompanies={exceptCompanies}
                    onAcceptCompaniesChange={setAcceptCompanies}
                    onExceptCompaniesChange={setExceptCompanies}
                  />
                </div>

                {/* Footer */}
                <div className="flex justify-end px-6 py-4 bg-white border-t border-gray-200">
                  <button
                    onClick={isEditMode ? handleUpdateUser : handleSendInvite}
                    disabled={inviteUserLoading}
                    className="bg-gray-800 hover:bg-gray-900 text-white px-4 py-2 rounded-md font-medium disabled:opacity-50 flex items-center gap-2 h-10"
                  >
                    {inviteUserLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        {isEditMode ? 'Updating...' : 'Sending Invite...'}
                      </>
                    ) : (
                      isEditMode ? 'Update User' : 'Send Invite'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete User Alert Dialog */}
          <AlertDialog open={showDeleteDialog} onOpenChange={(open) => {
            setShowDeleteDialog(open);
            if (!open) {
              setDeleteConfirmationName('');
            }
          }}>
            <AlertDialogContent className="max-w-md bg-white border border-gray-200 shadow-xl rounded-lg">
              <AlertDialogHeader className="px-6 pt-6 pb-4">
                <AlertDialogTitle className="text-red-600 text-lg font-semibold">Delete User</AlertDialogTitle>
              </AlertDialogHeader>
              <div className="px-6 pb-6 space-y-6">
                <div className="text-gray-700 space-y-3">
                  <p className="text-base leading-relaxed">
                    You are about to delete <span className="font-semibold text-gray-900">{userToDelete?.name}</span>.
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    This action cannot be undone. All user data and permissions will be permanently removed.
                  </p>
                </div>
                
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Type the user's name to confirm deletion:
                  </label>
                  <input
                    type="text"
                    value={deleteConfirmationName}
                    onChange={(e) => setDeleteConfirmationName(e.target.value)}
                    placeholder={userToDelete?.name || ''}
                    className="w-full px-4 py-3 border border-gray-300 rounded-md text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors"
                    disabled={deleteUserLoading}
                  />
                </div>
              </div>
              <AlertDialogFooter className="flex justify-end gap-3 px-6 pb-6">
                <Button
                  className="text-gray-900 border-gray-300 hover:bg-gray-50 px-6 py-2"
                  variant="outline"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setDeleteConfirmationName('');
                  }}
                  disabled={deleteUserLoading}
                >
                  Cancel
                </Button>
                <Button
                  className="bg-red-600 hover:bg-red-700 text-white border-red-600 px-6 py-2"
                  onClick={handleDeleteUser}
                  disabled={deleteUserLoading || deleteConfirmationName !== userToDelete?.name}
                >
                  {deleteUserLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Deleting...
                    </div>
                  ) : (
                    'Delete User'
                  )}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    );
  };

  const activeCompanies = (orgCompanies || []).filter((c: any) => c.status === 'ACTIVE');


  const handleAddUser = () => {
    if (!canManageUsers) {
      toast.error('You do not have permission to manage users.');
      return;
    }
    setIsEditMode(false);
    setSelectedUser(null);
    setInviteFirstName('');
    setInviteLastName('');
    setInviteEmail('');
    setAcceptCompanies(['All']);
    setExceptCompanies([]);
    setUserPermissions({
      canManageUsers: false,
      canManageQuickBooks: false
    });
    setShowInviteModal(true);
  };

  const handleEditUser = (user: any) => {
    if (!canManageUsers) {
      toast.error('You do not have permission to manage users.');
      return;
    }
    setIsEditMode(true);
    setSelectedUser(user);
    setInviteFirstName(user.name?.split(' ')[0] || '');
    setInviteLastName(user.name?.split(' ').slice(1).join(' ') || '');
    setInviteEmail(user.email || '');
    setAcceptCompanies(user.acceptCompanies || ['All']);
    setExceptCompanies(user.exceptCompanies || []);
    setUserPermissions({
      canManageUsers: user.canManageUsers || false,
      canManageQuickBooks: user.canManageQuickBooks || false
    });
    setShowInviteModal(true);
  };

  const handleSendInvite = async () => {
    // Validation
    if (!inviteFirstName.trim() || !inviteLastName.trim() || !inviteEmail.trim()) {
      toast.error('All fields are required.');
      return;
    }
    const formData: any = {
      firstName: inviteFirstName,
      lastName: inviteLastName,
      email: inviteEmail,
      role: 'ADMIN',
      canManageUsers: userPermissions.canManageUsers,
      canManageQuickBooks: userPermissions.canManageQuickBooks,
      acceptCompanies: acceptCompanies,
      exceptCompanies: exceptCompanies,
    };
    setInviteUserLoading(true);
    try {
      await addUserMutation.mutateAsync(formData);
      toast.success('User invited successfully!');
      setShowInviteModal(false);
      resetForm();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to invite user.');
    } finally {
      setInviteUserLoading(false);
    }
  };

  const handleUpdateUser = async () => {
    // Validation
    if (!inviteFirstName.trim() || !inviteLastName.trim() || !inviteEmail.trim()) {
      toast.error('All fields are required.');
      return;
    }
    if (!selectedUser) {
      toast.error('No user selected for update.');
      return;
    }
    
    const formData: any = {
      userId: selectedUser.userId,
      firstName: inviteFirstName,
      lastName: inviteLastName,
      email: inviteEmail,
      role: 'ADMIN',
      canManageUsers: userPermissions.canManageUsers,
      canManageQuickBooks: userPermissions.canManageQuickBooks,
      acceptCompanies: acceptCompanies,
      exceptCompanies: exceptCompanies,
    };
    setInviteUserLoading(true);
    try {
      await updateUserMutation.mutateAsync(formData);
      toast.success('User updated successfully!');
      setShowInviteModal(false);
      resetForm();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update user.');
    } finally {
      setInviteUserLoading(false);
    }
  };

  const resetForm = () => {
    setInviteFirstName('');
    setInviteLastName('');
    setInviteEmail('');
    setAcceptCompanies(['All']);
    setExceptCompanies([]);
    setUserPermissions({
      canManageUsers: false,
      canManageQuickBooks: false
    });
    setSelectedUser(null);
    setIsEditMode(false);
  };

  const handleDeleteUser = async () => {
    if (!canManageUsers) {
      toast.error('You do not have permission to manage users.');
      return;
    }
    if (!userToDelete) return;
    
    // Validate that the user typed the correct name
    if (deleteConfirmationName !== userToDelete.name) {
      toast.error('Please type the exact user name to confirm deletion.');
      return;
    }
    
    setDeleteUserLoading(true);
    try {
      await deleteUserMutation.mutateAsync({
        userId: userToDelete.userId,
        organizationId: userToDelete.organizationId,
      });
      toast.success('User deleted successfully!');
      setShowDeleteDialog(false);
      setUserToDelete(null);
      setDeleteConfirmationName('');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete user.');
    } finally {
      setDeleteUserLoading(false);
    }
  };


  const handleBackClick = () => {
    console.log('handleBackClick called');

    // Get the current active chat ID from Redux state
    const currentState = store.getState();
    const activeChatId = currentState.chat.activeChatId;
    const chats = currentState.chat.chats;

    console.log('activeChatId:', activeChatId);
    console.log('chats:', chats);

    // Find the chat with the active chat ID to get its thread_id
    const activeChat = chats.find((chat: any) => chat.id === activeChatId);
    const threadId = activeChat?.thread_id;

    console.log('activeChat:', activeChat);
    console.log('threadId:', threadId);

    if (threadId) {
      // If we have a thread ID, navigate back to that specific chat
      console.log('Navigating to chat with threadId:', threadId);
      navigateToChat(threadId);
    } else {
      // Fallback to general chat navigation
      console.log('Fallback to general chat navigation');
      navigateToContent('chat');
    }

    onBackClick();
  };

  return (
    <div className="flex-1 mt-12">
      {/* Header */}
      {/* <div className="flex pt-8 items-center pl-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleBackClick}
          className="border border-gray-200 rounded-md p-3 max-h-fit mr-4"
        >
          <ArrowLeft className="h-5 w-5 text-gray-500" />
        </Button>
        <h1 className="text-2xl font-semibold">Settings</h1>
      </div> */}

      <div className="flex w-full h-full gap-5 px-6 justify-center">
        {/* Settings Sidebar */}
        <div className="min-w-fit text-wrap flex justify-end">
          <nav className="text-base items-start flex flex-col h-[calc(100vh-200px)]">
            <div className="space-y-3">
              {/* <button
                onClick={() => handleSectionChange('data-connections')}
                className={`block rounded-md px-3 py-2 font-medium ${
                  activeSection === 'data-connections' ? 'bg-gray-100' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Data Connections
              </button> */}
              {/* <button
                onClick={() => handleSectionChange('profile')}
                className={`block rounded-md px-3 py-2 font-medium ${
                  activeSection === 'profile' ? 'bg-gray-100' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Profile
              </button> */}

              {canViewOrganization && (
                <button
                  onClick={() => handleSectionChange('organization')}
                  className={`block rounded-md px-3 py-2 font-medium ${
                    activeSection === 'organization' ? 'bg-gray-100' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Organization
                </button>
              )}
              {canViewUsersRoles && (
                <button
                  onClick={() => handleSectionChange('users-roles')}
                  className={`block rounded-md px-3 py-2 font-medium ${
                    activeSection === 'users-roles' ? 'bg-gray-100' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Users & Roles
                </button>
              )}
            </div>
          </nav>
        </div>

        {/* Settings Content */}
        <div className="overflow-x-auto w-full">
          <div className="min-w-lg:max-w-2xl w-full">
            {error ? (
              renderInvalidSection()
            ) : (
              <>
                {/* {activeSection === 'data-connections' && renderDataConnections()} */}
                {/* {activeSection === 'profile' && renderProfile()} */}
                {activeSection === 'users-roles' && canViewUsersRoles && renderUsersRoles()}
                {activeSection === 'organization' && canViewOrganization && renderOrganization()}
                {/*{activeSection === "logout" && renderLogout()}*/}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;