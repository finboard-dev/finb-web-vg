import * as React from "react";
import { cn } from "@/lib/utils";

interface ReadOnlyFieldProps {
  label: string;
  value?: string | React.ReactNode;
  className?: string;
}

export function ReadOnlyField({ label, value, className }: ReadOnlyFieldProps) {
  return (
    <div className={cn("flex items-center justify-between py-4 border-b border-gray-100 last:border-b-0", className)}>
      <div className="w-48 flex-shrink-0">
        <label className="text-sm font-medium text-gray-900">{label}</label>
      </div>
      
      <div className="flex-1 max-w-md">
        <div className="px-3 py-2 text-sm text-gray-900 bg-gray-50 rounded-md border border-gray-200">
          {value || 'Not specified'}
        </div>
      </div>
    </div>
  );
}