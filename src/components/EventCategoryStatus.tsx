
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCategoryName } from "@/components/event-simulator/utils/formatters";
import { Check, Utensils, Cake, Palette, Package, ArrowRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface EventCategoryStatusProps {
  selectedCategories: string[];
  selectedSuppliers: { [key: string]: any };
  selectedDisposableProducts?: any[];
  currentViewingCategory?: string;
  onCategoryClick?: (categoryId: string) => void;
  onCompleteSimulation?: () => void;
  onNextCategory?: () => void;
}

const EventCategoryStatus = ({
  selectedCategories,
  selectedSuppliers,
  selectedDisposableProducts = [],
  currentViewingCategory,
  onCategoryClick,
  onCompleteSimulation,
  onNextCategory
}: EventCategoryStatusProps) => {
  const getCategoryStatus = (categoryId: string) => {
    if (categoryId === 'descartaveis') {
      if (selectedDisposableProducts.length > 0) {
        return 'completed';
      }
    } else {
      if (selectedSuppliers[categoryId] && selectedSuppliers[categoryId].length > 0) {
        return 'completed';
      }
    }
    
    if (currentViewingCategory === categoryId) {
      return 'in_progress';
    }
    return 'pending';
  };

  const getCategoryIcon = (categoryId: string) => {
    switch (categoryId) {
      case 'buffet':
      case 'salgados':
        return <Utensils className="h-6 w-6" />;
      case 'doces':
        return <Cake className="h-6 w-6" />;
      case 'decoracao':
        return <Palette className="h-6 w-6" />;
      case 'descartaveis':
        return <Package className="h-6 w-6" />;
      default:
        return <Package className="h-6 w-6" />;
    }
  };

  const completedCategories = selectedCategories.filter(categoryId => {
    const status = getCategoryStatus(categoryId);
    return status === 'completed';
  });

  const progressPercentage = (completedCategories.length / selectedCategories.length) * 100;
  const currentCategoryIndex = selectedCategories.indexOf(currentViewingCategory || '');
  const hasSelectedInCurrentCategory = currentViewingCategory && 
    (selectedSuppliers[currentViewingCategory]?.length > 0 || 
     (currentViewingCategory === 'descartaveis' && selectedDisposableProducts.length > 0));

  const getNextCategory = () => {
    const currentIndex = selectedCategories.indexOf(currentViewingCategory || '');
    return selectedCategories[currentIndex + 1];
  };

  const nextCategory = getNextCategory();

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl heading-2 text-center">
          Agora é só escolher o melhor fornecedor ou produto para sua festa
        </CardTitle>
        <p className="text-sm text-gray-600 text-center font-normal">
          Selecione fornecedores para cada categoria do seu evento
        </p>
      </CardHeader>
      <CardContent>
         {/* Progress Bar with Connected Steps */}
         <div className="mb-6">
           <div className="flex justify-between items-center mb-4">
             <span className="text-sm font-medium text-gray-700">Progresso</span>
             <span className="text-sm text-gray-600">
               {completedCategories.length} de {selectedCategories.length} categorias
             </span>
           </div>
           
           {/* Connected Progress Steps */}
           <div className="flex items-center justify-center mb-4">
             {selectedCategories.map((categoryId, index) => {
               const status = getCategoryStatus(categoryId);
               const isActive = currentViewingCategory === categoryId;
               const isCompleted = status === 'completed';
               
               return (
                 <div key={categoryId} className="flex items-center">
                   {/* Step Circle */}
                   <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300 ${
                     isCompleted 
                       ? 'bg-green-500 text-white' 
                       : isActive
                         ? 'bg-orange-500 text-white'
                         : 'bg-gray-300 text-gray-600'
                   }`}>
                     {isCompleted ? (
                       <Check className="w-4 h-4" />
                     ) : (
                       index + 1
                     )}
                   </div>
                   
                   {/* Connector Line */}
                   {index < selectedCategories.length - 1 && (
                     <div className={`h-0.5 w-12 mx-2 transition-all duration-300 ${
                       completedCategories.length > index 
                         ? 'bg-green-500' 
                         : 'bg-gray-300'
                     }`} />
                   )}
                 </div>
               );
             })}
           </div>
         </div>

        {/* Categories Grid */}
        <div className="flex flex-wrap gap-4 justify-center mb-6">
          {selectedCategories.map((categoryId, index) => {
            const status = getCategoryStatus(categoryId);
            const isActive = currentViewingCategory === categoryId;
            
            return (
              <div key={categoryId} className="flex flex-col items-center">
                <Button
                  variant="ghost"
                  className={`w-32 h-32 flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200 relative ${
                    status === 'completed' 
                      ? 'border-green-500 bg-green-50 text-green-700 hover:bg-green-100'
                      : isActive
                        ? 'border-green-400 bg-green-50 text-green-700 hover:bg-green-100'
                        : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50'
                  }`}
                  onClick={() => onCategoryClick?.(categoryId)}
                >
                  <div className="flex items-center justify-center mb-2">
                    <div className={`p-3 rounded-full transition-all duration-300 ${
                      status === 'completed' || isActive
                        ? 'bg-green-100 text-green-600'
                        : 'bg-gray-200 text-gray-400'
                    }`}>
                      {getCategoryIcon(categoryId)}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-medium text-center leading-tight">
                      {getCategoryName(categoryId)}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1 mt-1">
                    {status === 'completed' && (
                      <Check className="w-3 h-3 text-green-600" />
                    )}
                    <span className={`text-xs font-medium ${
                      status === 'completed' ? 'text-green-600' :
                      isActive ? 'text-green-600' :
                      'text-gray-500'
                    }`}>
                      {status === 'completed' ? 'Concluído' :
                       isActive ? 'Em andamento' :
                       'Pendente'}
                    </span>
                  </div>
                </Button>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">          
          {completedCategories.length === selectedCategories.length && onCompleteSimulation && (
            <Button
              onClick={onCompleteSimulation}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3"
              size="lg"
            >
              <Check className="h-4 w-4 mr-2" />
              Finalizar Seleção
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default EventCategoryStatus;
