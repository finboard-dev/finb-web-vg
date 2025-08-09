'use client';

import { FC } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Bell,
  Search,
  Settings,
  User,
  LogOut,
  Building2,
  HelpCircle,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Mail,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import {
  selectSelectedCompany,
  selectSelectedOrganization,
  setSelectedOrganization,
  setSelectedOrganizationNull,
} from '@/lib/store/slices/userSlice';
import { useRouter } from 'next/navigation';
import { useUrlParams } from '@/lib/utils/urlParams';
import { logout } from '@/lib/api/logout';
import { clearBearerToken } from '@/lib/auth/tokenUtils';
import { toast } from 'sonner';
import { useClearReduxState } from '@/hooks/useClearReduxState';
import { BookDemoButton } from '@/components/ui/book-demo-button';

interface NavbarProps {
  className?: string;
  title: string;
  collpaseSidebar?: () => void;
  isCollapsed?: boolean;
  children?: React.ReactNode;
  hideSidebarToggle?: boolean;
}

const Navbar: FC<NavbarProps> = ({
  className = '',
  title,
  collpaseSidebar,
  isCollapsed,
  children,
  hideSidebarToggle = false,
}) => {
  const clearReduxState = useClearReduxState();
  const { navigateToChatSettings, toggleComponentState } = useUrlParams();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const selectedCompany = useAppSelector(selectSelectedCompany);
  const selectedOrganization = useAppSelector(selectSelectedOrganization);
  const user = useAppSelector((state) => state.user.user);
  const isSuperAdmin = useAppSelector((state) => state.user.user?.role?.key === 'SUPER_ADMIN');
  const canManageUsers = useAppSelector((state) => state.user.selectedOrganization?.role?.canManageUsers || false);
  const companyModalId = 'company-selection';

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

  const handleOrganizationClick = () => {
    // Only navigate if user has multiple organizations
    if (user?.organizations && user.organizations.length > 1) {
      dispatch(setSelectedOrganizationNull());
      router.push('/organization-selection');
    }
  };

  return (
    <nav
      className={`bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between sticky top-0 z-30 h-16 flex-shrink-0 ${className}`}
    >
      {/* Left Section - Page title and Sidebar toggle */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        {!hideSidebarToggle && collpaseSidebar && (
          <Button
            aria-label="Toggle sidebar"
            variant="ghost"
            size="icon"
            className="text-sec hover:text-primary focus-visible:ring-0 focus-visible:border-0"
            onClick={collpaseSidebar}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-5 h-5 text-sec" />
            ) : (
              <PanelLeftClose className="w-5 h-5 text-sec" />
            )}
          </Button>
        )}
        <h1 className="truncate text-lg sm:text-xl text-primary font-medium">{title}</h1>
      </div>

      {/* Center Section - Page-level actions */}
      <div className="flex-1 px-2 sm:px-4 max-w-full">
        {children ? (
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar justify-center lg:justify-center">
            {children}
          </div>
        ) : null}
      </div>

      {/* Right Section - Global actions */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Book Demo Button (secondary CTA, hidden on small screens) */}
        <BookDemoButton size="sm" className="hidden md:inline-flex" />
        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex items-center gap-3 h-auto px-3 py-2 hover:bg-gray-50 focus-visible:ring-0 focus-visible:border-0 rounded-lg"
            >
              <div className="flex items-center gap-3">
                {/* Circular Avatar with First Character */}
                {/* <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primaryBlue text-white text-sm font-semibold">
                    {user?.firstName?.[0]?.toUpperCase() || user?.lastName?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar> */}

                {/* User Info */}
                <div className="flex flex-col items-start text-left">
                  <p className="text-sm font-medium text-gray-900 leading-tight">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs text-gray-500 leading-tight">
                    {selectedOrganization?.name
                      ? selectedOrganization.name.charAt(0).toUpperCase() + selectedOrganization.name.slice(1)
                      : 'No Organization'}
                  </p>
                </div>

                {/* Dropdown Arrow */}
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-white shadow-xl border border-gray-200 rounded-lg p-0">
            {/* User Header */}
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-blue-500 text-white text-lg font-semibold">
                    {user?.firstName?.[0]?.toUpperCase() || user?.lastName?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <p className="text-base font-semibold text-gray-900">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Mail className="h-3 w-3" />
                    <span>{user?.email}</span>
                  </div>
                  {/* {selectedOrganization && (
                    <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                      <Building2 className="h-3 w-3" />
                      <span>
                        {selectedOrganization.name.charAt(0).toUpperCase() + selectedOrganization.name.slice(1)}
                      </span>
                    </div>
                  )} */}
                </div>
              </div>
            </div>

            {/* Organization and Role Section */}
            {selectedOrganization && (
              <div className="p-4 border-b border-gray-100 space-y-4">
                {/* Organization */}
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-gray-400 flex-shrink-0" />
                  <div className="flex flex-col">
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">ORGANIZATION</div>
                    <div
                      onClick={handleOrganizationClick}
                      className={`cursor-pointer ${
                        user?.organizations && user.organizations.length > 1
                          ? 'hover:bg-gray-50 rounded-md p-1 -m-1'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <p className="text-sm font-medium text-gray-900">
                          {selectedOrganization.name.charAt(0).toUpperCase() + selectedOrganization.name.slice(1)}
                        </p>
                        {user?.organizations && user.organizations.length > 1 && (
                          <ChevronDown className="h-3 w-3 text-gray-400" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Role Section */}
                {selectedOrganization.role && (
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    <div className="flex flex-col">
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">ROLE</div>
                      <p className="text-sm font-medium text-gray-900">{selectedOrganization.role.name}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Menu Items */}
            <div className="p-2">
              {(isSuperAdmin || canManageUsers) && (
                <DropdownMenuItem
                  onClick={() => router.push('/settings?section=organization')}
                  className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus-visible:ring-0 focus-visible:border-0 rounded-md"
                >
                  <Settings className="h-4 w-4 text-gray-500" />
                  <span>Settings</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onClick={() => window.open('https://help.finboard.ai/en', '_blank')}
                className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus-visible:ring-0 focus-visible:border-0 rounded-md"
              >
                <HelpCircle className="h-4 w-4 text-gray-500" />
                <span>Help Center</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer text-red-600 hover:bg-red-50 focus:bg-red-50"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 text-red-600" />
                <span className="text-red-600">Sign Out</span>
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
};

export default Navbar;
