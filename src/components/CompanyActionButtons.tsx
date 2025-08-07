'use client';

import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Company {
  id: string;
  companyName: string;
  name?: string;
  isActive: boolean;
  status?: string;
}

interface CompanyActionButtonsProps {
  selectedCompany: Company | null;
  isConnecting: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function CompanyActionButtons({ 
  selectedCompany, 
  isConnecting, 
  onConnect, 
  onDisconnect 
}: CompanyActionButtonsProps) {
  if (!selectedCompany) {
    return null;
  }

  const isActive = selectedCompany.isActive;

  return (
    <div className="flex items-center justify-between w-full">
      {/* Left side - Disconnect or Connect to QuickBooks button */}
      <div className="flex gap-3">
        {isActive ? (
          <Button
            variant="outline"
            onClick={onDisconnect}
            disabled={isConnecting}
            className="bg-white text-blue-600 border-blue-600 hover:bg-blue-50"
          >
            {isConnecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Disconnecting...
              </>
            ) : (
              'Disconnect'
            )}
          </Button>
        ) : (
          <Button
            onClick={onConnect}
            disabled={isConnecting}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {isConnecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Connecting...
              </>
            ) : (
              'Connect to QuickBooks'
            )}
          </Button>
        )}
      </div>
      
      {/* Right side - Select button */}
      <Button
        onClick={onConnect}
        disabled={!selectedCompany || isConnecting}
        className="bg-gray-900 hover:bg-gray-800 text-white"
      >
        {isConnecting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Selecting...
          </>
        ) : (
          'Select'
        )}
      </Button>
    </div>
  );
}