import * as React from "react";
import { cn } from "@/lib/utils";

interface TagListProps {
  tags: string[];
  className?: string;
}

export function TagList({ tags, className }: TagListProps) {
  if (!tags || tags.length === 0) {
    return (
      <div className="px-3 py-2 text-sm text-gray-500 bg-gray-50 rounded-md border border-gray-200">
        No features enabled
      </div>
    );
  }

  return (
    <div className={cn("flex flex-wrap gap-2 p-2 bg-gray-50 rounded-md border border-gray-200", className)}>
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200"
        >
          {tag}
        </span>
      ))}
    </div>
  );
}