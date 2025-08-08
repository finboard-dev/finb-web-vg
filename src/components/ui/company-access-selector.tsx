import * as React from "react";
import { EnhancedCompanyTagInput } from "./enhanced-company-tag-input";

interface Company {
  id: string;
  name: string;
}

export type CompanyAccessType = "ALL" | "DECLARED";

interface CompanyAccessSelectorProps {
  companies: Company[];
  accessType?: CompanyAccessType;
  acceptCompanies: string[];
  exceptCompanies: string[];
  onAccessTypeChange?: (type: CompanyAccessType) => void;
  onAcceptCompaniesChange: (companies: string[]) => void;
  onExceptCompaniesChange: (companies: string[]) => void;
}

export function CompanyAccessSelector({
  companies,
  accessType = "ALL",
  acceptCompanies,
  exceptCompanies,
  onAccessTypeChange,
  onAcceptCompaniesChange,
  onExceptCompaniesChange
}: CompanyAccessSelectorProps) {
  const [isAllSelected, setIsAllSelected] = React.useState(true);

  // Initialize with "All" selected by default
  React.useEffect(() => {
    if (acceptCompanies.length === 0) {
      setIsAllSelected(true);
      // When "All" is selected, access type depends on whether there are exceptions
      onAccessTypeChange?.(exceptCompanies.length > 0 ? "DECLARED" : "ALL");
    } else {
      setIsAllSelected(false);
      onAccessTypeChange?.("DECLARED");
    }
  }, [acceptCompanies.length, exceptCompanies.length, onAccessTypeChange]);

  const handleAllToggle = () => {
    if (isAllSelected) {
      // Remove "All" - user can now select specific companies
      setIsAllSelected(false);
      onAccessTypeChange?.("DECLARED");
    } else {
      // Select "All" - clear specific companies but keep exceptions
      setIsAllSelected(true);
      onAcceptCompaniesChange([]);
      // Don't clear exceptions - they remain valid with "All except"
      onAccessTypeChange?.(exceptCompanies.length > 0 ? "DECLARED" : "ALL");
    }
  };

  const handleAcceptCompaniesChange = (companies: string[]) => {
    if (companies.length > 0) {
      setIsAllSelected(false);
      onAccessTypeChange?.("DECLARED");
    }
    
    // Remove any companies from except list that are now in accept list
    const newExceptCompanies = exceptCompanies.filter(companyId => !companies.includes(companyId));
    if (newExceptCompanies.length !== exceptCompanies.length) {
      onExceptCompaniesChange(newExceptCompanies);
    }
    
    onAcceptCompaniesChange(companies);
  };

  const handleExceptCompaniesChange = (companies: string[]) => {
    // Remove any companies from accept list that are now in except list
    const newAcceptCompanies = acceptCompanies.filter(companyId => !companies.includes(companyId));
    if (newAcceptCompanies.length !== acceptCompanies.length) {
      onAcceptCompaniesChange(newAcceptCompanies);
      // If we removed all accept companies, set All back to selected
      if (newAcceptCompanies.length === 0) {
        setIsAllSelected(true);
      }
    }
    
    onExceptCompaniesChange(companies);
    // Update access type based on whether we have exceptions with "All"
    if (isAllSelected) {
      onAccessTypeChange?.(companies.length > 0 ? "DECLARED" : "ALL");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">Company Access</label>
        
        {/* Include Companies Input */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-600">
            Companies user CAN access
          </label>
          <EnhancedCompanyTagInput
            companies={companies}
            selectedCompanies={acceptCompanies}
            onCompaniesChange={handleAcceptCompaniesChange}
            placeholder="Type @ to search and select companies..."
            allowAll={true}
            onAllSelected={handleAllToggle}
            isAllSelected={isAllSelected}
            excludedCompanies={exceptCompanies}
          />
        </div>

        {/* Exclude Companies Input */}
        <div className="space-y-2 mt-4">
          <label className="block text-xs font-medium text-gray-600">
            Except
          </label>
          <EnhancedCompanyTagInput
            companies={companies}
            selectedCompanies={exceptCompanies}
            onCompaniesChange={handleExceptCompaniesChange}
            placeholder="Type @ to search and exclude companies..."
            allowAll={false}
            excludedCompanies={acceptCompanies}
          />
        </div>

        {/* Helper Text */}
        <div className="mt-3 text-xs text-gray-500">
          <p>New companies will be automatically accessible if user has access to @All companies.</p>
        </div>
      </div>
    </div>
  );
}