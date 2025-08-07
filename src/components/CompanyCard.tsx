'use client';

import { Building2, Check } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface Company {
  id: string;
  companyName: string;
  name?: string;
  isActive: boolean;
  status?: string;
}

interface CompanyCardProps {
  company: Company;
  isSelected: boolean;
  onSelect: (companyId: string) => void;
}

export function CompanyCard({ company, isSelected, onSelect }: CompanyCardProps) {
  return (
    <Card
      className={cn(
        "p-3 cursor-pointer transition-all duration-200 hover:shadow-md border-2",
        isSelected 
          ? "border-blue-500 bg-blue-50" 
          : "border-gray-200 hover:border-gray-300"
      )}
      onClick={() => onSelect(company.id)}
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
            <p className={cn(
              "text-xs font-medium",
              company.isActive ? "text-blue-600" : "text-gray-500"
            )}>
              {company.isActive ? 'ACTIVE' : 'INACTIVE'}
            </p>
          </div>
        </div>
        {isSelected && (
          <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
            <Check className="w-3 h-3 text-white" />
          </div>
        )}
      </div>
    </Card>
  );
}