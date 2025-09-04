import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import CakePersonalizer from "./CakePersonalizer";
import GourmetSweetsPersonalizer from "./GourmetSweetsPersonalizer";

interface SweetsPersonalizerProps {
  onItemsChange?: (items: any[]) => void;
  onCakeItemsChange?: (items: any[]) => void;
  initialSelectedItems?: any[];
  initialSelectedCakes?: any[];
  showCartButton?: boolean;
  onGoToCart?: () => void;
  onViewChange?: (view: 'main' | 'cake' | 'gourmet') => void;
  platformTax?: number;
}

const SweetsPersonalizer: React.FC<SweetsPersonalizerProps> = ({
  onItemsChange,
  onCakeItemsChange,
  initialSelectedItems = [],
  initialSelectedCakes = [],
  showCartButton = false,
  onGoToCart,
  onViewChange,
  platformTax = 0
}) => {
  const [currentView, setCurrentView] = useState<'main' | 'cake' | 'gourmet'>('main');
  const [selectedItems, setSelectedItems] = useState<any[]>([]);

  // Notify parent about view changes
  React.useEffect(() => {
    if (onViewChange) {
      onViewChange(currentView);
    }
  }, [currentView, onViewChange]);

  // Initialize visual state from pre-selected items and cakes
  React.useEffect(() => {
    const newSelectedItems = [];
    
    // Add cake selection if exists
    if (initialSelectedCakes && initialSelectedCakes.length > 0) {
      newSelectedItems.push({
        type: 'bolo',
        items: initialSelectedCakes
      });
      if (onCakeItemsChange) {
        onCakeItemsChange(initialSelectedCakes);
      }
    }
    
    // Add gourmet sweets selection if exists
    if (initialSelectedItems && initialSelectedItems.length > 0) {
      newSelectedItems.push({
        type: 'doces_gourmet',
        items: initialSelectedItems
      });
      if (onItemsChange) {
        onItemsChange(initialSelectedItems);
      }
    }
    
    setSelectedItems(newSelectedItems);
  }, [initialSelectedItems, initialSelectedCakes, onCakeItemsChange, onItemsChange]);

  // Check if any personalization has been completed
  const hasCompletedPersonalization = selectedItems.length > 0;

  const handleCakeComplete = (data: any) => {
    console.log("Cake data received:", data);
    // Separar bolos dos doces gourmet
    if (data.items && onCakeItemsChange) {
      onCakeItemsChange(data.items);
      console.log("Cake items passed to parent:", data.items);
    }
    
    const updatedItems = [...selectedItems.filter(item => item.type !== 'bolo'), data];
    setSelectedItems(updatedItems);
    setCurrentView('main');
    
    // Scroll to top when returning to main view
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGourmetComplete = (data: any) => {
    console.log("Gourmet sweets data received:", data);
    const items = data.items || [];
    
    if (items.length > 0 && onItemsChange) {
      onItemsChange(items);
      console.log("Gourmet items passed to parent:", items);
    }
    
    const updatedItems = [...selectedItems.filter(item => item.type !== 'doces_gourmet'), data];
    setSelectedItems(updatedItems);
    setCurrentView('main');
    
    // Scroll to top when returning to main view
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentView === 'cake') {
    return (
      <CakePersonalizer
        onBack={() => {
          setCurrentView('main');
          // Scroll to top when going back
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onComplete={handleCakeComplete}
        initialCakes={initialSelectedCakes}
      />
    );
  }

  if (currentView === 'gourmet') {
    return (
      <GourmetSweetsPersonalizer
        onBack={() => {
          setCurrentView('main');
          // Scroll to top when going back
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onComplete={handleGourmetComplete}
        initialSelectedSweets={initialSelectedItems}
        platformTax={platformTax}
      />
    );
  }

  return (
    <div className="space-y-8" data-testid="sweets-personalizer">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2 heading-2">
          Chegou a hora de escolher os doces que terão na sua festa
        </h2>
      </div>

      {/* Two Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Bolos */}
        <Card className={`overflow-hidden hover:shadow-lg transition-all duration-300 group border-2 ${
          selectedItems.some(item => item.type === 'bolo') 
            ? 'border-green-500 bg-green-50' 
            : 'border-gray-200'
        }`}>
          <div className="relative">
            {/* Success indicator */}
            {selectedItems.some(item => item.type === 'bolo') && (
              <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1 z-10">
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            <div className="aspect-[2/1] overflow-hidden">
              <img
                src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/candy/Logo%20sofisticada%20para%20arquiteta%20cinza%20(9).png"
                alt="Bolos"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          </div>

          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="text-center">
                <h3 className={`text-xl font-semibold heading-3 mb-2 ${
                  selectedItems.some(item => item.type === 'bolo') ? 'text-green-700' : ''
                }`}>
                  Bolos
                </h3>
                <p className="text-gray-600 font-normal">
                  Aqui você monta seu bolo do jeitinho que quiser
                </p>
              </div>

              <div className="flex justify-center">
                <Button
                  onClick={() => setCurrentView('cake')}
                  className={`w-full py-3 font-normal text-white ${
                    selectedItems.some(item => item.type === 'bolo')
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-gray-800 hover:bg-gray-900'
                  }`}
                  size="lg"
                >
                  {selectedItems.some(item => item.type === 'bolo') ? 'Bolo Escolhido' : 'Escolher Bolo'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Doces Gourmet */}
        <Card className={`overflow-hidden hover:shadow-lg transition-all duration-300 group border-2 ${
          selectedItems.some(item => item.type === 'doces_gourmet') 
            ? 'border-green-500 bg-green-50' 
            : 'border-gray-200'
        }`}>
          <div className="relative">
            {/* Success indicator */}
            {selectedItems.some(item => item.type === 'doces_gourmet') && (
              <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1 z-10">
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            <div className="aspect-[2/1] overflow-hidden">
              <img
                src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/candy/Doce.png"
                alt="Doces Gourmet"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          </div>

          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="text-center">
                <h3 className={`text-xl font-semibold heading-3 mb-2 ${
                  selectedItems.some(item => item.type === 'doces_gourmet') ? 'text-green-700' : ''
                }`}>
                  Doces Gourmet
                </h3>
                <p className="text-gray-600 font-normal">
                  Escolha aqui os docinhos que terão na sua festa
                </p>
              </div>

              <div className="flex justify-center">
                <Button
                  onClick={() => setCurrentView('gourmet')}
                  className={`w-full py-3 font-normal text-white ${
                    selectedItems.some(item => item.type === 'doces_gourmet')
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-gray-800 hover:bg-gray-900'
                  }`}
                  size="lg"
                >
                  {selectedItems.some(item => item.type === 'doces_gourmet') ? 'Doces Escolhidos' : 'Escolher Doces'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
};

export default SweetsPersonalizer;
