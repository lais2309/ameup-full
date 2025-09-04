
import React from "react";
import { Check } from "lucide-react";

interface CategoryStepsProps {
  categories: string[];
  currentCategory: string;
  completedCategories: string[];
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'salgados': return '🥩';
    case 'doces': return '🍰';
    case 'decoracao': return '🎈';
    case 'descartaveis': return '🍽️';
    default: return '📦';
  }
};

const getCategoryName = (category: string) => {
  switch (category) {
    case 'salgados': return 'Salgados';
    case 'doces': return 'Doces';
    case 'decoracao': return 'Decoração';
    case 'descartaveis': return 'Descartáveis';
    default: return category;
  }
};

export const CategorySteps: React.FC<CategoryStepsProps> = ({
  categories,
  currentCategory,
  completedCategories
}) => {
  return (
    <div className="flex justify-center items-center mb-8 overflow-x-auto pb-2">
      <div className="flex items-center gap-1 md:gap-2 px-2 md:px-4 min-w-max">
        {categories.map((category, index) => {
          const isActive = category === currentCategory;
          const isCompleted = completedCategories.includes(category);
          const stepNumber = index + 1;
          
          return (
            <div key={category} className="flex items-center">
              {/* Step */}
              <div className="flex flex-col items-center min-w-[60px] md:min-w-[80px]">
                {/* Circle with number/check */}
                <div
                  className={`w-8 h-8 md:w-12 md:h-12 rounded-full flex items-center justify-center text-xs md:text-sm font-bold transition-all duration-300 ${
                    isActive
                      ? 'bg-primary text-white shadow-lg'
                      : isCompleted
                      ? 'bg-lime text-white'
                      : 'bg-gray-300 text-gray-600'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3 w-3 md:h-5 md:w-5" />
                  ) : (
                    stepNumber
                  )}
                </div>
                
                {/* Category info */}
                <div className="mt-2 md:mt-3 text-center">
                  <div className="text-sm md:text-xl mb-1">{getCategoryIcon(category)}</div>
                  <div
                    className={`text-xs md:text-sm font-medium transition-colors ${
                      isActive ? 'text-primary' : isCompleted ? 'text-lime-dark' : 'text-gray-500'
                    }`}
                  >
                    {getCategoryName(category)}
                  </div>
                  <div
                    className={`text-xs transition-colors hidden md:block ${
                      isActive ? 'text-primary' : isCompleted ? 'text-lime-dark' : 'text-gray-400'
                    }`}
                  >
                    {isCompleted ? 'Concluído' : isActive ? 'Em andamento' : 'Pendente'}
                  </div>
                </div>
              </div>
              
              {/* Connector line */}
              {index < categories.length - 1 && (
                <div className="mx-1 md:mx-3 mb-6 md:mb-8">
                  <div
                    className={`h-1 w-6 md:w-12 transition-colors ${
                      completedCategories.includes(categories[index + 1]) || 
                      (isCompleted && categories[index + 1] === currentCategory)
                        ? 'bg-lime'
                        : isCompleted
                        ? 'bg-primary'
                        : 'bg-gray-300'
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
