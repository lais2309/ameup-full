
import React from 'react';
import { cn } from '@/lib/utils';

interface AnimatedMessageBadgeProps {
  count: number;
  show?: boolean;
  pulse?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const AnimatedMessageBadge = ({ 
  count, 
  show = true, 
  pulse = true, 
  size = 'sm', 
  className 
}: AnimatedMessageBadgeProps) => {
  if (!show || count === 0) return null;

  const sizeClasses = {
    sm: 'h-5 w-5 text-xs',
    md: 'h-6 w-6 text-sm',
    lg: 'h-7 w-7 text-base'
  };

  return (
    <div
      className={cn(
        'absolute -top-2 -right-2 flex items-center justify-center',
        'bg-red-500 text-white font-semibold rounded-full',
        'border-2 border-white shadow-md',
        'animate-fade-in',
        pulse && 'animate-pulse',
        sizeClasses[size],
        className
      )}
    >
      {count > 99 ? '99+' : count}
    </div>
  );
};

export default AnimatedMessageBadge;
