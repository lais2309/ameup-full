import React, { useState } from 'react';
import { Button } from './button';
import { cn } from '@/lib/utils';

interface TruncatedDescriptionProps {
  description: string;
  maxLines?: number;
  className?: string;
}

export const TruncatedDescription: React.FC<TruncatedDescriptionProps> = ({
  description,
  maxLines = 5,
  className
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  if (!description) return null;

  // More accurate line estimation based on average characters per line
  // Considering typical text layout: ~50-60 chars per line on mobile, ~80-100 on desktop
  const averageCharsPerLine = 60;
  const estimatedLines = Math.ceil(description.length / averageCharsPerLine);
  const needsTruncation = estimatedLines > maxLines;

  return (
    <div className={cn("space-y-2", className)}>
      <p className={cn(
        "text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed",
        !isExpanded && needsTruncation && "line-clamp-5"
      )}>
        {description}
      </p>
      
      {needsTruncation && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-auto p-0 text-xs text-primary hover:text-primary/80 font-medium"
        >
          {isExpanded ? 'Ver menos' : 'Ver mais'}
        </Button>
      )}
    </div>
  );
};