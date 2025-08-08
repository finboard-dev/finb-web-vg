import * as React from "react";
import * as Switch from "@radix-ui/react-switch";
import { CompanyAccessSelector, CompanyAccessType } from "./company-access-selector";

interface Company {
  id: string;
  name: string;
}

export interface UserPermissions {
  canManageUsers: boolean;
  canManageQuickBooks: boolean;
}

interface PermissionsSelectorProps {
  permissions: UserPermissions;
  onPermissionsChange: (permissions: UserPermissions) => void;
  companies: Company[];
  companyAccessType: CompanyAccessType;
  acceptCompanies: string[];
  exceptCompanies: string[];
  onCompanyAccessTypeChange: (type: CompanyAccessType) => void;
  onAcceptCompaniesChange: (companies: string[]) => void;
  onExceptCompaniesChange: (companies: string[]) => void;
}

export function PermissionsSelector({
  permissions,
  onPermissionsChange,
  companies,
  companyAccessType,
  acceptCompanies,
  exceptCompanies,
  onCompanyAccessTypeChange,
  onAcceptCompaniesChange,
  onExceptCompaniesChange
}: PermissionsSelectorProps) {
  const handlePermissionChange = (permission: keyof UserPermissions, value: boolean) => {
    onPermissionsChange({
      ...permissions,
      [permission]: value
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-4">Permissions</label>
        <div className="space-y-4">
          {/* User Management Permission */}
          <div className="flex items-center justify-between p-3 border border-gray-200 rounded-md">
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-900">
                Can add, remove and manage users
              </label>
            </div>
            <Switch.Root
              checked={permissions.canManageUsers}
              onCheckedChange={(checked) => handlePermissionChange('canManageUsers', checked)}
              className="w-11 h-6 bg-gray-200 rounded-full relative data-[state=checked]:bg-blue-600 outline-none cursor-pointer"
            >
              <Switch.Thumb className="block w-5 h-5 bg-white rounded-full transition-transform duration-100 translate-x-0.5 will-change-transform data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
          </div>

          {/* QuickBooks Management Permission */}
          <div className="flex items-center justify-between p-3 border border-gray-200 rounded-md">
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-900">
                Can connect and disconnect QuickBooks entities
              </label>
            </div>
            <Switch.Root
              checked={permissions.canManageQuickBooks}
              onCheckedChange={(checked) => handlePermissionChange('canManageQuickBooks', checked)}
              className="w-11 h-6 bg-gray-200 rounded-full relative data-[state=checked]:bg-blue-600 outline-none cursor-pointer"
            >
              <Switch.Thumb className="block w-5 h-5 bg-white rounded-full transition-transform duration-100 translate-x-0.5 will-change-transform data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
          </div>
        </div>
      </div>

      {/* Company Access Selector */}
      <CompanyAccessSelector
        companies={companies}
        accessType={companyAccessType}
        acceptCompanies={acceptCompanies}
        exceptCompanies={exceptCompanies}
        onAccessTypeChange={onCompanyAccessTypeChange}
        onAcceptCompaniesChange={onAcceptCompaniesChange}
        onExceptCompaniesChange={onExceptCompaniesChange}
      />
    </div>
  );
}