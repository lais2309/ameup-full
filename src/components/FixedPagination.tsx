
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ShoppingCart } from "lucide-react";

interface FixedPaginationProps {
  currentViewingCategory: string;
  selectedCategories: string[];
  hasSelection: boolean;
  completedCategories: string[];
  selectedItemCount: number;
  onCategoryClick: (category: string) => void;
  onCompleteSimulation: () => void;
  shouldHide: boolean;
}

export const FixedPagination = ({
  currentViewingCategory,
  selectedCategories,
  hasSelection,
  completedCategories,
  selectedItemCount,
  onCategoryClick,
  onCompleteSimulation,
  shouldHide
}: FixedPaginationProps) => {
  const currentIndex = selectedCategories.indexOf(currentViewingCategory);
  const previousCategory = selectedCategories[currentIndex - 1];
  const nextCategory = selectedCategories[currentIndex + 1];
  const isLastCategory = !nextCategory;

  return (
    <div 
      className={`fixed bottom-0 left-0 right-0 bg-white border-t-2 border-primary/20 shadow-lg px-4 sm:px-6 py-4 transition-all duration-300 ${
        shouldHide ? 'opacity-0 pointer-events-none translate-y-full' : 'opacity-100 translate-y-0'
      }`}
      style={{ zIndex: 9999 }}
    >
      <div className="flex items-center justify-between max-w-4xl mx-auto gap-4 sm:gap-6">
        {/* Previous Category Button */}
        <div className="flex-shrink-0">
          {previousCategory ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onCategoryClick(previousCategory)}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Anterior</span>
            </Button>
          ) : (
            <div className="w-[88px]"></div>
          )}
        </div>
        
        {/* Current Category Status */}
        <div className="text-center flex-1">
          <div className="text-sm font-medium text-gray-900">
            {currentIndex + 1} de {selectedCategories.length}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {hasSelection ? 
              `${selectedItemCount} item(s) selecionado(s)` : 
              'Nenhum item selecionado'
            }
          </div>
        </div>
        
        {/* Next Category Button */}
        <div className="flex-shrink-0">
          {hasSelection ? (
            isLastCategory ? (
              <Button
                onClick={onCompleteSimulation}
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>Carrinho</span>
              </Button>
            ) : (
              <Button
                onClick={() => onCategoryClick(nextCategory)}
                size="sm"
                className="bg-orange-500 hover:bg-orange-600 text-white flex items-center gap-2"
              >
                <span>Próxima</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            )
          ) : completedCategories.length === selectedCategories.length ? (
            <Button
              onClick={onCompleteSimulation}
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Carrinho</span>
            </Button>
          ) : (
            <div className="w-[88px]"></div>
          )}
        </div>
      </div>
    </div>
  );
};
