'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface FinancialYearSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const months = [
  { value: "JANUARY", label: 'January' },
  { value: "FEBRUARY", label: 'February' },
  { value: "MARCH", label: 'March' },
  { value: "APRIL", label: 'April' },
  { value: "MAY", label: 'May' },
  { value: "JUNE", label: 'June' },
  { value: "JULY", label: 'July' },
  { value: "AUGUST", label: 'August' },
  { value: "SEPTEMBER", label: 'September' },
  { value: "OCTOBER", label: 'October' },
  { value: "NOVEMBER", label: 'November' },
  { value: "DECEMBER", label: 'December' },
];

export function FinancialYearSelect({ value, onChange, disabled = false }: FinancialYearSelectProps) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select month" />
      </SelectTrigger>
      <SelectContent>
        {months.map((month) => (
          <SelectItem key={month.value} value={month.value}>
            {month.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}