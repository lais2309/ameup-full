
import React from "react";
import { Badge as UIBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
}

export const Badge = ({ children, className = "" }: BadgeProps) => (
  <UIBadge className={cn("px-2 py-1 font-medium text-xs", className)}>
    {children}
  </UIBadge>
);
