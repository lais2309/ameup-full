
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { ScrollArea } from "../../ui/scroll-area";
import { Lightbox } from "../../ui/lightbox";
import { ArrowLeft, Plus, Trash2, Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { toast } from "sonner";
import { 
  fetchCakeSizes, 
  fetchCakeFlavors, 
  fetchCakeFillings, 
  fetchCakeDecorations,
  calculateCakePrice,
  type CakeSize,
  type CakeFlavor,
  type CakeFilling,
  type CakeDecoration
} from "../utils/cakeProductsApi";
import { formatBRL } from "../utils/priceUtils";
import { usePlatformTax } from "@/hooks/usePlatformTax";
import { applyPlatformTax } from "@/utils/priceWithTax";

interface CakePersonalizerProps {
  onBack: () => void;
  onComplete: (data: any) => void;
  initialCakes?: any[];
}

interface CakeConfig {
  id: number;
  size: string;
  flavor: string;
  filling: string;
  filling2: string;
  decoration: string;
  colors?: string;
}

export default function CakePersonalizer({ onBack, onComplete, initialCakes }: CakePersonalizerProps) {
  const [cakes, setCakes] = useState<CakeConfig[]>([
    { id: 1, size: "", flavor: "", filling: "", filling2: "", decoration: "", colors: "" }
  ]);
  
  // Hook para taxa da plataforma
  const { platformTax } = usePlatformTax();
  
  // Database data states
  const [sizes, setSizes] = useState<CakeSize[]>([]);
  const [flavors, setFlavors] = useState<CakeFlavor[]>([]);
  const [primaryFillings, setPrimaryFillings] = useState<CakeFilling[]>([]);
  const [secondaryFillings, setSecondaryFillings] = useState<CakeFilling[]>([]);
  const [decorations, setDecorations] = useState<CakeDecoration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);

  // Load data from database
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [sizesData, flavorsData, primaryFillingsData, secondaryFillingsData, decorationsData] = await Promise.all([
          fetchCakeSizes(),
          fetchCakeFlavors(),
          fetchCakeFillings('primary'),
          fetchCakeFillings('secondary'),
          fetchCakeDecorations()
        ]);
        
        setSizes(sizesData);
        setFlavors(flavorsData);
        setPrimaryFillings(primaryFillingsData);
        setSecondaryFillings(secondaryFillingsData);
        setDecorations(decorationsData);
      } catch (err) {
        console.error("Error loading cake data:", err);
        setError("Erro ao carregar dados dos bolos");
        toast.error("Erro ao carregar configurações dos bolos");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Load initial cakes if provided
  useEffect(() => {
    if (initialCakes && initialCakes.length > 0 && sizes.length > 0 && flavors.length > 0 && primaryFillings.length > 0 && decorations.length > 0) {
      const convertedCakes = initialCakes.map((cake, index) => {
        // Find IDs based on names from saved data
        const sizeId = sizes.find(s => s.name === cake.size)?.id || "";
        const flavorId = flavors.find(f => f.name === cake.flavor)?.id || "";
        const fillingId = primaryFillings.find(f => f.name === cake.filling)?.id || "";
        const filling2Id = cake.filling2 ? secondaryFillings.find(f => f.name === cake.filling2)?.id || "" : "";
        const decorationId = decorations.find(d => d.name === cake.decoration)?.id || "";

        return {
          id: index + 1,
          size: sizeId,
          flavor: flavorId,
          filling: fillingId,
          filling2: filling2Id,
          decoration: decorationId,
          colors: cake.colors || ""
        };
      });
      
      setCakes(convertedCakes.length > 0 ? convertedCakes : [
        { id: 1, size: "", flavor: "", filling: "", filling2: "", decoration: "", colors: "" }
      ]);
    }
  }, [initialCakes, sizes, flavors, primaryFillings, secondaryFillings, decorations]);

  const updateCake = (cakeId: number, field: keyof CakeConfig, value: string) => {
    setCakes(prev => prev.map(cake => 
      cake.id === cakeId ? { ...cake, [field]: value } : cake
    ));
  };

  const addCake = () => {
    const newId = Math.max(...cakes.map(c => c.id)) + 1;
    setCakes(prev => [...prev, { 
      id: newId, 
      size: "", 
      flavor: "", 
      filling: "", 
      filling2: "", 
      decoration: "", 
      colors: "" 
    }]);
  };

  const removeCake = (cakeId: number) => {
    if (cakes.length > 1) {
      setCakes(prev => prev.filter(cake => cake.id !== cakeId));
    }
  };

  const calculateCakePriceFromConfig = (cake: CakeConfig): number => {
    const size = sizes.find(s => s.id === cake.size);
    const flavor = flavors.find(f => f.id === cake.flavor);
    const filling1 = primaryFillings.find(f => f.id === cake.filling);
    const filling2 = secondaryFillings.find(f => f.id === cake.filling2);
    const decoration = decorations.find(d => d.id === cake.decoration);

    if (!size || !flavor || !filling1 || !decoration) {
      return 0;
    }

    return calculateCakePrice(size, flavor, filling1, filling2 || null, decoration, platformTax);
  };

  const handleComplete = () => {
    const completeCakes = cakes.filter(cake => 
      cake.size && cake.flavor && cake.filling && cake.decoration
    );

    if (completeCakes.length === 0) {
      toast.error("Configure pelo menos um bolo antes de finalizar");
      return;
    }

      const cakeItems = completeCakes.map(cake => {
       const size = sizes.find(s => s.id === cake.size);
       const flavor = flavors.find(f => f.id === cake.flavor);
       const filling1 = primaryFillings.find(f => f.id === cake.filling);
       const filling2 = cake.filling2 ? secondaryFillings.find(f => f.id === cake.filling2) : null;
       const decoration = decorations.find(d => d.id === cake.decoration);
       
       // Cache the cake decoration image
       if (decoration && decoration.image_url) {
         import('@/utils/sessionStorage').then(({ cacheItemImage, generateItemCacheKey }) => {
           try {
             const cacheKey = generateItemCacheKey('doces', {
               decoration: decoration.name,
               type: 'bolo'
             });
             const imageUrl = decoration.image_url || '';
             if (imageUrl) {
               cacheItemImage('doces', cacheKey, imageUrl);
             }
           } catch (error) {
             console.error('Error caching cake decoration image:', error);
           }
         });
       }
       
        const totalPrice = calculateCakePriceFromConfig(cake);
        const originalPrice = calculateCakePrice(size, flavor, filling1, filling2 || null, decoration); // Preço sem taxa

         return {
           id: cake.id,
           name: `Bolo ${size?.name || ""}`,
           size: size?.name || "",
           sizeDetails: size ? `${size.subtitle} - ${size.serves}` : "",
           flavor: flavor?.name || "",
           filling: filling1?.name || "",
           filling2: filling2?.name || "",
           decoration: decoration?.name || "",
           colors: cake.colors,
           totalPrice: totalPrice,
           originalPrice: originalPrice, // Preservar preço original
           supplier_id: size?.supplier_id || flavor?.supplier_id || filling1?.supplier_id || decoration?.supplier_id, // Include real supplier_id from cake components
           description: `${flavor?.name || ""} | ${filling1?.name || ""}${filling2 ? ` + ${filling2.name}` : ""} | ${decoration?.name || ""}${cake.colors ? ` (${cake.colors})` : ""}`,
           fullDescription: `${size?.name || ""} - ${size?.subtitle || ""} - ${size?.serves || ""}`,
           image_url: decoration?.image_url
         };
     });

    const totalPrice = cakeItems.reduce((sum, item) => sum + item.totalPrice, 0);

      onComplete({
        category: "bolos",
        type: "bolo",
        cakes: cakeItems,
          items: cakeItems.map(item => ({
            name: item.name,
            description: item.description,
            fullDescription: item.fullDescription,
            price: item.totalPrice,
             quantity: 1,
             totalPrice: item.totalPrice,
             originalPrice: item.originalPrice, // Incluir preço original
             supplier_id: item.supplier_id, // Include supplier_id in items
             details: item.sizeDetails,
            size: item.size,
            flavor: item.flavor,
            filling: item.filling,
            filling2: item.filling2,
            decoration: item.decoration,
            colors: item.colors,
            image_url: item.image_url,
            type: "bolo"
          })),
       totalPrice: totalPrice
     });
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" onClick={onBack} className="p-2">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Personalize seus Bolos</h1>
          </div>
          
          <Card className="p-8">
            <div className="flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin mr-2" />
              <span>Carregando configurações dos bolos...</span>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" onClick={onBack} className="p-2">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Personalize seus Bolos</h1>
          </div>
          
          <Card className="p-8">
            <div className="text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={() => window.location.reload()}>
                Tentar novamente
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <ScrollArea className="h-[calc(100vh-150px)] w-full">
        <div className="p-6 space-y-6">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
              <Button variant="ghost" onClick={onBack} className="p-2">
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-2xl font-bold text-gray-900">Personalize seus Bolos</h1>
            </div>

            {/* Lista de Bolos */}
            <div className="space-y-6">
          {cakes.map((cake) => (
            <Card key={cake.id} className="overflow-hidden shadow-lg">
              <CardHeader className="bg-gradient-to-r from-orange-500 to-pink-500 text-white">
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    🎂 Bolo {cake.id}
                  </span>
                  {cakes.length > 1 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => removeCake(cake.id)}
                      className="text-white hover:bg-white/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              
              <CardContent className="p-6 space-y-6">
                {/* Tamanho */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tamanho do Bolo
                  </label>
                  <Select 
                    value={cake.size} 
                    onValueChange={(value) => updateCake(cake.id, 'size', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tamanho" />
                    </SelectTrigger>
                     <SelectContent>
                       {sizes.map((size) => (
                         <SelectItem key={size.id} value={size.id}>
                           <div className="flex flex-col items-start">
                             <span className="font-medium text-left">{size.name}</span>
                              <span className="text-xs text-gray-500 text-left">
                                {size.subtitle} - {size.serves} - {formatBRL(applyPlatformTax(size.base_price, platformTax))}
                              </span>
                           </div>
                         </SelectItem>
                       ))}
                     </SelectContent>
                  </Select>
                </div>

                {/* Sabor */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sabor da Massa
                  </label>
                  <Select 
                    value={cake.flavor} 
                    onValueChange={(value) => updateCake(cake.id, 'flavor', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o sabor" />
                    </SelectTrigger>
                    <SelectContent>
                      {flavors.map((flavor) => (
                        <SelectItem key={flavor.id} value={flavor.id}>
                          <div className="flex justify-between items-center w-full">
                            <span>{flavor.name}</span>
                             {flavor.is_premium && flavor.additional_price > 0 && (
                               <span className="text-xs text-green-600 ml-2">
                                 +{formatBRL(applyPlatformTax(flavor.additional_price, platformTax))}
                               </span>
                             )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Recheio Principal */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Recheio Principal
                  </label>
                  <Select 
                    value={cake.filling} 
                    onValueChange={(value) => updateCake(cake.id, 'filling', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o recheio principal" />
                    </SelectTrigger>
                    <SelectContent>
                      {primaryFillings.map((filling) => (
                        <SelectItem key={filling.id} value={filling.id}>
                          <div className="flex justify-between items-center w-full">
                            <span>{filling.name}</span>
                             {filling.additional_price > 0 && (
                               <span className="text-xs text-green-600 ml-2">
                                 +{formatBRL(applyPlatformTax(filling.additional_price, platformTax))}
                               </span>
                             )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Recheio Secundário */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Recheio Secundário (Opcional)
                  </label>
                   <Select 
                     value={cake.filling2 || undefined} 
                     onValueChange={(value) => updateCake(cake.id, 'filling2', value || '')}
                   >
                     <SelectTrigger>
                       <SelectValue placeholder="Nenhum (opcional)" />
                     </SelectTrigger>
                     <SelectContent>
                       {secondaryFillings.map((filling) => (
                         <SelectItem key={filling.id} value={filling.id}>
                           <div className="flex justify-between items-center w-full">
                             <span>{filling.name}</span>
                              {filling.additional_price > 0 && (
                                <span className="text-xs text-green-600 ml-2">
                                  +{formatBRL(applyPlatformTax(filling.additional_price, platformTax))}
                                </span>
                              )}
                           </div>
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                </div>

                 {/* Decoração */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Decoração
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {decorations.map((decoration) => (
                        <div 
                          key={decoration.id}
                          className={`border rounded-lg p-3 cursor-pointer transition-all ${
                            cake.decoration === decoration.id 
                              ? 'border-orange-500 bg-orange-50' 
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => updateCake(cake.id, 'decoration', decoration.id)}
                        >
                          <div className="flex flex-col items-center space-y-2">
                            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                              <img 
                                src={decoration.image_url || "https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=64&h=64&fit=crop"} 
                                alt={decoration.name}
                                className="w-full h-full object-cover cursor-pointer hover:scale-110 transition-transform"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = "https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=64&h=64&fit=crop";
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const imageUrl = decoration.image_url || "https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=800&h=800&fit=crop";
                                  setLightboxImage({
                                    src: imageUrl,
                                    alt: decoration.name
                                  });
                                }}
                              />
                            </div>
                            <div className="text-center">
                              <span className="font-medium text-xs">{decoration.name}</span>
                               {decoration.is_special && decoration.additional_price > 0 && (
                                 <div className="text-xs text-green-600 mt-1">
                                   +{formatBRL(applyPlatformTax(decoration.additional_price, platformTax))}
                                 </div>
                               )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                 {/* Filtro de cores (só aparece se a decoração selecionada tiver number_colors > 0) */}
                 {cake.decoration && (() => {
                   const selectedDecoration = decorations.find(d => d.id === cake.decoration);
                   const selectedColors = cake.colors ? cake.colors.split(',').map(c => c.trim()) : [];
                   const maxColors = selectedDecoration?.number_colors || 0;
                   
                   const availableColors = [
                     'Amarelo', 'Azul Escuro', 'Azul Claro', 'Branco', 'Preto', 
                     'Rosa Claro', 'Rosa Escuro', 'Laranja', 'Vermelho', 
                     'Verde Claro', 'Verde Escuro', 'Lilás', 'Roxo', 'Cinza'
                   ];
                   
                   const colorClasses: Record<string, string> = {
                     'Amarelo': 'bg-yellow-400',
                     'Azul Escuro': 'bg-blue-800',
                     'Azul Claro': 'bg-blue-300',
                     'Branco': 'bg-white border-2 border-gray-300',
                     'Preto': 'bg-black',
                     'Rosa Claro': 'bg-pink-300',
                     'Rosa Escuro': 'bg-pink-700',
                     'Laranja': 'bg-orange-500',
                     'Vermelho': 'bg-red-500',
                     'Verde Claro': 'bg-green-300',
                     'Verde Escuro': 'bg-green-700',
                     'Lilás': 'bg-purple-300',
                     'Roxo': 'bg-purple-600',
                     'Cinza': 'bg-gray-500'
                   };
                   
                   return selectedDecoration && maxColors > 0 ? (
                     <div>
                       <label className="block text-sm font-medium text-gray-700 mb-2">
                         Escolha das Cores (máximo: {maxColors})
                       </label>
                       <div className="grid grid-cols-4 gap-3">
                         {availableColors.map((color) => {
                           const isSelected = selectedColors.includes(color);
                           const canSelect = selectedColors.length < maxColors || isSelected;
                           
                           return (
                             <div
                               key={color}
                               className={`relative p-3 rounded-lg cursor-pointer border-2 transition-all ${
                                 isSelected 
                                   ? 'border-orange-500 bg-orange-50' 
                                   : canSelect 
                                     ? 'border-gray-200 hover:border-gray-300' 
                                     : 'border-gray-100 opacity-50 cursor-not-allowed'
                               }`}
                               onClick={() => {
                                 if (!canSelect && !isSelected) return;
                                 
                                 let newColors;
                                 if (isSelected) {
                                   newColors = selectedColors.filter(c => c !== color);
                                 } else {
                                   newColors = [...selectedColors, color];
                                 }
                                 
                                 setCakes(prev => prev.map(c => 
                                   c.id === cake.id ? { ...c, colors: newColors.join(', ') } : c
                                 ));
                               }}
                             >
                               <div className="flex flex-col items-center space-y-2">
                                 <div className={`w-8 h-8 rounded-full ${colorClasses[color]} shadow-sm`}></div>
                                 <span className="text-xs text-center font-medium">{color}</span>
                               </div>
                               {isSelected && (
                                 <div className="absolute -top-1 -right-1 bg-orange-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
                                   <span className="text-xs">✓</span>
                                 </div>
                               )}
                             </div>
                           );
                         })}
                       </div>
                       <p className="text-xs text-gray-500 mt-2">
                         Cores selecionadas: {selectedColors.join(', ') || 'Nenhuma'}
                       </p>
                     </div>
                   ) : null;
                 })()}

                {/* Preço do bolo */}
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Preço deste bolo:</span>
                    <span className="text-lg font-bold text-green-600">
                      {formatBRL(calculateCakePriceFromConfig(cake))}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Botão para adicionar mais bolos */}
        <div className="mt-6">
          <Button 
            variant="outline" 
            onClick={addCake}
            className="w-full h-16 border-dashed border-2 border-gray-300 hover:border-purple-500 text-gray-600 hover:text-purple-600"
          >
            <Plus className="mr-2 h-5 w-5" />
            Adicionar Mais um Bolo
          </Button>
        </div>

        {/* Resumo e finalização */}
        <div className="mt-8 p-6 bg-white rounded-lg shadow-lg">
          <div className="flex justify-between items-center">
            <span className="text-xl font-bold">Total:</span>
            <span className="text-2xl font-bold text-green-600">
              {formatBRL(cakes.reduce((total, cake) => total + calculateCakePriceFromConfig(cake), 0))}
            </span>
          </div>
          
          <Button 
            onClick={handleComplete}
            className="w-full mt-4 bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white font-semibold py-3"
            disabled={!cakes.some(cake => cake.size && cake.flavor && cake.filling && cake.decoration)}
          >
            Finalizar Personalização dos Bolos
          </Button>
            </div>
          </div>
        </div>
      </ScrollArea>

      {/* Lightbox para ampliar imagens */}
      <Lightbox
        isOpen={!!lightboxImage}
        onClose={() => setLightboxImage(null)}
        imageSrc={lightboxImage?.src || ''}
        imageAlt={lightboxImage?.alt || ''}
      />
    </div>
  );
}
