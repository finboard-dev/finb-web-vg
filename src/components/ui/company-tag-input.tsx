import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Company {
  id: string;
  name: string;
}

interface CompanyTagInputProps {
  companies: Company[];
  selectedCompanies: string[];
  onCompaniesChange: (companies: string[]) => void;
  placeholder?: string;
  className?: string;
}

export function CompanyTagInput({ 
  companies, 
  selectedCompanies, 
  onCompaniesChange, 
  placeholder = "Type @ to search companies...",
  className 
}: CompanyTagInputProps) {
  const [inputValue, setInputValue] = React.useState("");
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [filteredCompanies, setFilteredCompanies] = React.useState<Company[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (inputValue.startsWith("@")) {
      const searchTerm = inputValue.slice(1).toLowerCase();
      const filtered = companies.filter(company => 
        company.name.toLowerCase().includes(searchTerm) &&
        !selectedCompanies.includes(company.id)
      );
      setFilteredCompanies(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  }, [inputValue, companies, selectedCompanies]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleCompanySelect = (company: Company) => {
    onCompaniesChange([...selectedCompanies, company.id]);
    setInputValue("");
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleCompanyRemove = (companyId: string) => {
    onCompaniesChange(selectedCompanies.filter(id => id !== companyId));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && inputValue === "" && selectedCompanies.length > 0) {
      onCompaniesChange(selectedCompanies.slice(0, -1));
    }
    if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const getCompanyName = (companyId: string) => {
    return companies.find(c => c.id === companyId)?.name || companyId;
  };

  return (
    <div className={cn("relative", className)}>
      <div className="min-h-[42px] w-full px-3 py-2 border border-gray-300 rounded-md bg-white flex flex-wrap items-center gap-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
        {selectedCompanies.map((companyId) => (
          <div
            key={companyId}
            className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium"
          >
            <span>{getCompanyName(companyId)}</span>
            <button
              type="button"
              onClick={() => handleCompanyRemove(companyId)}
              className="hover:bg-blue-200 rounded p-0.5 transition-colors"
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
          placeholder={selectedCompanies.length === 0 ? placeholder : ""}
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
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
            >
              {company.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}