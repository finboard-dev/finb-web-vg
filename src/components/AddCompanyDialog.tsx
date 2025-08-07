'use client';

import { useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import connectToQuickbooksButton from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_green_btn_short_default.svg';
import connectToQuickBooksHover from '@/../public/buttons/Connect_to_QuickBooks_buttons/Connect_to_QuickBooks_English/Connect_to_QuickBooks_SVG/C2QB_green_btn_short_hover.svg';

interface AddCompanyDialogProps {
  onAddQuickBooks: () => Promise<void>;
  isAddingQuickBooks: boolean;
}

export function AddCompanyDialog({ onAddQuickBooks, isAddingQuickBooks }: AddCompanyDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleAddQuickBooks = async () => {
    await onAddQuickBooks();
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Plus className="h-4 w-4" />
          Add Company
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <div className="flex flex-col items-center gap-6 py-6">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">Connect to QuickBooks</h3>
            <p className="text-sm text-gray-600 mb-6">
              Securely connect your QuickBooks account to import your company data
            </p>
          </div>
          
          <button
            onClick={handleAddQuickBooks}
            disabled={isAddingQuickBooks}
            className="relative w-[238px] h-[52px] group disabled:opacity-50 disabled:cursor-not-allowed transition-transform duration-500 ease-in-out hover:-translate-y-0.5"
          >
            {isAddingQuickBooks ? (
              <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-md">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
                  <span className="text-sm text-gray-500">Connecting...</span>
                </div>
              </div>
            ) : (
              <>
                <Image
                  src={connectToQuickbooksButton}
                  alt="Connect to QuickBooks"
                  className="w-full h-full object-contain group-hover:opacity-0 transition-opacity duration-200"
                  priority
                />
                <Image
                  src={connectToQuickBooksHover}
                  alt="Connect to QuickBooks"
                  className="w-full h-full object-contain absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  priority
                />
              </>
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}