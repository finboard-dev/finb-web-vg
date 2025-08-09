import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

interface TagListProps {
  tags: string[];
  className?: string;
  variant?: 'default' | 'compact' | 'minimal';
  emptyMessage?: string;
}

const tagListVariants = cva('flex flex-wrap gap-2 rounded-lg border transition-colors', {
  variants: {
    variant: {
      default: 'p-3 bg-muted/30 border-border',
      compact: 'p-2 bg-muted/20 border-border/50',
      minimal: 'p-3 bg-transparent border-border/30',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const tagVariants = cva(
  'inline-flex items-center justify-center rounded-md border text-xs font-medium transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
  {
    variants: {
      variant: {
        default: 'px-2.5 py-1 bg-primary/10 text-primary border-primary/20 hover:bg-primary/15 hover:border-primary/30',
        compact: 'px-2 py-0.5 bg-secondary/20 text-secondary-foreground border-secondary/30 hover:bg-secondary/30',
        minimal: 'px-1.5 py-0.5 bg-muted/50 text-muted-foreground border-muted/40 hover:bg-muted/70',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const emptyStateVariants = cva(
  'flex items-center justify-center rounded-lg border border-dashed text-sm transition-colors',
  {
    variants: {
      variant: {
        default: 'p-4 bg-muted/20 text-muted-foreground border-muted/40',
        compact: 'p-3 bg-muted/10 text-muted-foreground border-muted/30',
        minimal: 'p-2 bg-transparent text-muted-foreground border-muted/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export function TagList({ tags, className, variant = 'minimal', emptyMessage = 'No features enabled' }: TagListProps) {
  if (!tags || tags.length === 0) {
    return (
      <div className={cn(emptyStateVariants({ variant }), className)}>
        <span className="flex items-center gap-2 text-muted-foreground">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
            />
          </svg>
          {emptyMessage}
        </span>
      </div>
    );
  }

  return (
    <div className={cn(tagListVariants({ variant }), className)}>
      {tags.map((tag) => (
        <span key={tag} className={cn(tagVariants({ variant }))} title={tag}>
          {tag}
        </span>
      ))}
    </div>
  );
}
