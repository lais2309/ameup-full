import React from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CartButtonProps {
  itemCount: number;
  onClick: () => void;
  className?: string;
}

export const CartButton: React.FC<CartButtonProps> = ({
  itemCount,
  onClick,
  className = ""
}) => {
  return (
    <Button
      onClick={onClick}
      className={`relative ${className}`}
      variant="outline"
      size="sm"
    >
      <ShoppingCart className="h-4 w-4" />
      {itemCount > 0 && (
        <Badge 
          className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs bg-primary"
        >
          {itemCount > 99 ? '99+' : itemCount}
        </Badge>
      )}
      <span className="ml-2 hidden sm:inline">Carrinho</span>
    </Button>
  );
};