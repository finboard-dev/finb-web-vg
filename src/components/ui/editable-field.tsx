import * as React from 'react';
import { Edit2, Check, X } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

interface EditableFieldProps {
  label: string;
  value: string;
  onSave: (value: string) => Promise<void>;
  isLoading?: boolean;
  required?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function EditableField({
  label,
  value,
  onSave,
  isLoading = false,
  required = false,
  placeholder,
  className,
  disabled = false,
}: EditableFieldProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editValue, setEditValue] = React.useState(value);

  React.useEffect(() => {
    setEditValue(value);
  }, [value]);

  const handleEdit = () => {
    if (!disabled) {
      setIsEditing(true);
      setEditValue(value);
    }
  };

  const handleSave = async () => {
    if (editValue.trim() === value.trim()) {
      setIsEditing(false);
      return;
    }

    try {
      await onSave(editValue.trim());
      setIsEditing(false);
    } catch (error) {
      // Error handling is done in the parent component
      console.error('Save failed:', error);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditValue(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  return (
    <div className={cn('flex items-center justify-between py-4 border-b border-gray-100 last:border-b-0', className)}>
      <div className="w-48 flex-shrink-0">
        <label className="text-sm font-medium text-gray-900">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      </div>

      <div className="flex-1 max-w-md">
        <div className="relative">
          <div className="flex-1 px-3 py-2 text-sm text-gray-900 bg-gray-50 rounded-md border border-gray-200">
            {isEditing ? (
              <input
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="w-full bg-transparent outline-none text-gray-900 pr-8"
                autoFocus
              />
            ) : (
              <span className="text-gray-900 pr-8">{value || placeholder}</span>
            )}
          </div>

          <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
            {isEditing ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={handleSave}
                  disabled={isLoading || !editValue.trim()}
                  className="p-1 text-blue-600 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                  ) : (
                    <Check className="h-3 w-3" />
                  )}
                </button>
                <button
                  onClick={handleCancel}
                  disabled={isLoading}
                  className="p-1 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              !disabled && (
                <button onClick={handleEdit} className="p-1 text-gray-400 hover:text-gray-600">
                  <Edit2 className="h-3 w-3" />
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
