import { Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { type VariantProps } from 'class-variance-authority';

interface BookDemoButtonProps extends VariantProps<typeof Button> {
  className?: string;
  children?: React.ReactNode;
  size?: 'default' | 'sm' | 'lg' | 'icon';
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link' | 'destructive';
}

export function BookDemoButton({
  className,
  children = 'Book Demo',
  size = 'default',
  variant = 'default',
  ...props
}: BookDemoButtonProps) {
  const handleBookDemo = () => {
    window.open('https://calendly.com/vaishnav-finboard/30min', '_blank', 'noopener,noreferrer');
  };

  return (
    <Button
      onClick={handleBookDemo}
      variant={variant}
      size={size}
      className={cn('gap-2 text-white', className)}
      {...props}
    >
      <Calendar className="h-4 w-4" />
      <span>{children}</span>
    </Button>
  );
}
