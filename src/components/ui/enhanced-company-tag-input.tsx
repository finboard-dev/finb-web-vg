import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Company {
  id: string;
  name: string;
}

interface EnhancedCompanyTagInputProps {
  companies: Company[];
  selectedCompanies: string[];
  onCompaniesChange: (companies: string[]) => void;
  placeholder?: string;
  className?: string;
  allowAll?: boolean;
  onAllSelected?: () => void;
  isAllSelected?: boolean;
  excludedCompanies?: string[]; // Companies that cannot be selected (already in other list)
}

export function EnhancedCompanyTagInput({ 
  companies, 
  selectedCompanies, 
  onCompaniesChange, 
  placeholder = "Type @ to search companies...",
  className,
  allowAll = false,
  onAllSelected,
  isAllSelected = false,
  excludedCompanies = []
}: EnhancedCompanyTagInputProps) {
  const [inputValue, setInputValue] = React.useState("");
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [filteredCompanies, setFilteredCompanies] = React.useState<Company[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (inputValue.startsWith("@")) {
      const searchTerm = inputValue.slice(1).toLowerCase();
      
      // Create suggestions array
      const suggestions: (Company | { id: 'all', name: 'All' })[] = [];
      
      // Add "All" option if allowed and matches search
      if (allowAll && "all".includes(searchTerm) && !isAllSelected) {
        suggestions.push({ id: 'all', name: 'All' });
      }
      
      // Add company suggestions
      const companyFiltered = companies.filter(company => 
        company.name.toLowerCase().includes(searchTerm) &&
        !selectedCompanies.includes(company.id) &&
        !excludedCompanies.includes(company.id) // Exclude companies that are in the other list
      );
      
      suggestions.push(...companyFiltered);
      setFilteredCompanies(suggestions as Company[]);
      setShowSuggestions(suggestions.length > 0);
    } else {
      setShowSuggestions(false);
    }
  }, [inputValue, companies, selectedCompanies, allowAll, isAllSelected]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleCompanySelect = (company: Company | { id: 'all', name: 'All' }) => {
    if (company.id === 'all') {
      onAllSelected?.();
    } else {
      onCompaniesChange([...selectedCompanies, company.id]);
    }
    setInputValue("");
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleCompanyRemove = (companyId: string) => {
    if (companyId === 'all') {
      // Handle removing "All" - this should be handled by parent component
      onAllSelected?.();
    } else {
      onCompaniesChange(selectedCompanies.filter(id => id !== companyId));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && inputValue === "") {
      if (isAllSelected) {
        onAllSelected?.(); // Remove "All"
      } else if (selectedCompanies.length > 0) {
        onCompaniesChange(selectedCompanies.slice(0, -1));
      }
    }
    if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const getCompanyName = (companyId: string) => {
    if (companyId === 'all') return 'All';
    return companies.find(c => c.id === companyId)?.name || companyId;
  };

  const displayItems = isAllSelected ? ['all'] : selectedCompanies;

  return (
    <div className={cn("relative", className)}>
      <div className="min-h-[42px] w-full px-3 py-2 border border-gray-300 rounded-md bg-white flex flex-wrap items-center gap-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
        {displayItems.map((companyId) => (
          <div
            key={companyId}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium",
              "bg-blue-100 text-blue-800"
            )}
          >
            <span>{getCompanyName(companyId)}</span>
            <button
              type="button"
              onClick={() => handleCompanyRemove(companyId)}
              className={cn(
                "rounded p-0.5 transition-colors",
                "hover:bg-blue-200"
              )}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={displayItems.length === 0 ? placeholder : ""}
          className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-sm placeholder-gray-400"
        />
      </div>

      {showSuggestions && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-10 max-h-40 overflow-y-auto">
          {filteredCompanies.map((company) => (
            <button
              key={company.id}
              type="button"
              onClick={() => handleCompanySelect(company)}
              className={cn(
                "w-full px-3 py-2 text-left text-sm hover:bg-gray-50 focus:bg-gray-50 focus:outline-none",
                company.id === 'all' && "font-medium text-blue-700"
              )}
            >
              {company.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}