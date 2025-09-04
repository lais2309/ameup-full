import React from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface FloatingCartButtonProps {
  itemCount: number;
  onClick: () => void;
}

export const FloatingCartButton: React.FC<FloatingCartButtonProps> = ({
  itemCount,
  onClick
}) => {
  return (
    <Button
      onClick={onClick}
      className="fixed bottom-20 right-4 z-40 h-14 w-14 rounded-full bg-white border-2 border-gray-300 hover:border-gray-400 shadow-lg hover:shadow-xl transition-all duration-300 p-0"
      size="lg"
    >
      <div className="relative">
        <ShoppingCart className="h-6 w-6 text-gray-700" />
        {itemCount > 0 && (
          <Badge 
            className="absolute -top-3 -right-3 h-6 w-6 flex items-center justify-center p-0 text-xs bg-red-500 text-white border-2 border-white rounded-full"
          >
            {itemCount > 99 ? '99+' : itemCount}
          </Badge>
        )}
      </div>
    </Button>
  );
};