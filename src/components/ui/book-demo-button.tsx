import * as React from "react";
import { Calendar } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

interface BookDemoButtonProps {
  className?: string;
}

export function BookDemoButton({ className }: BookDemoButtonProps) {
  const handleBookDemo = () => {
    window.open('https://calendly.com/vaishnav-finboard/30min', '_blank', 'noopener,noreferrer');
  };

  return (
    <Button
      onClick={handleBookDemo}
      className={cn(
        "bg-primary hover:bg-primary/90 text-white border-primary flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-colors",
        className
      )}
    >
      <Calendar className="h-4 w-4 text-blue-400" />
      <span>Book Demo</span>
    </Button>
  );
}