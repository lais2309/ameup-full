
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, Minus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { fetchCandyProducts, CandyProduct } from "../utils/candyProductsApi";

interface GourmetSweetsPersonalizerProps {
  onBack: () => void;
  onComplete: (data: any) => void;
  initialSelectedSweets?: any[];
  platformTax?: number;
}

const GourmetSweetsPersonalizer: React.FC<GourmetSweetsPersonalizerProps> = ({ onBack, onComplete, initialSelectedSweets, platformTax = 0 }) => {
  const [selectedSweets, setSelectedSweets] = useState<{ [key: string]: number }>({});
  const [candyProducts, setCandyProducts] = useState<CandyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Função para obter imagem do produto - agora usa image_url do banco ou fallback
  const getProductImage = (product: CandyProduct): string => {
    if (product.image_url) {
      return product.image_url;
    }
    
    // Fallback para imagens padrão baseadas no ID
    const fallbackImages = [
      "https://images.unsplash.com/photo-1582562124811-c09040d0a901?w=48&h=48&fit=crop",
      "https://images.unsplash.com/photo-1618160702438-9b02ab6515c9?w=48&h=48&fit=crop",
      "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?w=48&h=48&fit=crop",
      "https://images.unsplash.com/photo-1501286353178-1ec881214838?w=48&h=48&fit=crop"
    ];
    
    return fallbackImages[product.id % fallbackImages.length];
  };

  useEffect(() => {
    const loadCandyProducts = async () => {
      try {
        setLoading(true);
        const products = await fetchCandyProducts();
        
        // Reorganizar produtos: colocar "bobom de uva" por último
        const reorderedProducts = products.sort((a, b) => {
          const aTitle = [a.product, a.sub_product].filter(Boolean).join(" ").toLowerCase();
          const bTitle = [b.product, b.sub_product].filter(Boolean).join(" ").toLowerCase();
          
          if (aTitle.includes("bobom de uva")) return 1;
          if (bTitle.includes("bobom de uva")) return -1;
          return 0;
        });
        
        setCandyProducts(reorderedProducts);
      } catch (err) {
        setError('Erro ao carregar produtos de doces');
        console.error('Error loading candy products:', err);
      } finally {
        setLoading(false);
      }
    };

    loadCandyProducts();
  }, []);

  // Load initial selected sweets if provided
  useEffect(() => {
    if (initialSelectedSweets && initialSelectedSweets.length > 0 && candyProducts.length > 0) {
      const initialSelections: { [key: string]: number } = {};
      
      initialSelectedSweets.forEach((sweet) => {
        // Find product by matching product and sub_product names
        const product = candyProducts.find(p => {
          const title = [p.product, p.sub_product].filter(Boolean).join(" ");
          return title === sweet.name;
        });
        
        if (product) {
          initialSelections[product.id.toString()] = sweet.quantity || 1;
        }
      });
      
      setSelectedSweets(initialSelections);
    }
  }, [initialSelectedSweets, candyProducts]);

  const updateQuantity = (productId: string, change: number) => {
    const product = candyProducts.find(p => p.id.toString() === productId);
    if (!product) return;

    setSelectedSweets(prev => {
      const currentQty = prev[productId] || 0;
      const newQty = currentQty + change;
      const minQty = product.minimum_quantity || 1;
      
      // Se está diminuindo e fica abaixo do mínimo, zerar a quantidade
      if (change < 0 && newQty < minQty) {
        const { [productId]: removed, ...rest } = prev;
        return rest;
      }
      
      // Se está aumentando e quantidade atual é 0, respeitar minimum_quantity
      if (change > 0 && currentQty === 0) {
        return { ...prev, [productId]: Math.max(newQty, minQty) };
      }
      
      // Para outras alterações, aplicar a mudança normalmente
      if (newQty <= 0) {
        const { [productId]: removed, ...rest } = prev;
        return rest;
      }
      
      return { ...prev, [productId]: newQty };
    });
  };

  const setQuantityDirect = (productId: string, quantity: number) => {
    const product = candyProducts.find(p => p.id.toString() === productId);
    if (!product) return;

    setSelectedSweets(prev => {
      // Se quantidade for 0 ou menor, remover o item
      if (quantity <= 0) {
        const { [productId]: removed, ...rest } = prev;
        return rest;
      }
      
      // Para quantidade válida, definir diretamente
      return { ...prev, [productId]: quantity };
    });
  };

  const handleComplete = () => {
    // Validar quantities mínimas antes de finalizar
    const invalidItems = Object.entries(selectedSweets).filter(([productId, quantity]) => {
      const product = candyProducts.find(p => p.id.toString() === productId);
      const minQty = product?.minimum_quantity || 1;
      return product && quantity < minQty;
    });

    if (invalidItems.length > 0) {
      const invalidProducts = invalidItems.map(([productId]) => {
        const product = candyProducts.find(p => p.id.toString() === productId);
        const title = [product?.product, product?.sub_product].filter(Boolean).join(" ");
        const minQty = product?.minimum_quantity || 1;
        return `${title} (mínimo ${minQty})`;
      });
      
      toast.error("Quantidade mínima não atendida", {
        description: `Verifique: ${invalidProducts.join(", ")}`
      });
      return;
    }

    // Calculate total price and create detailed items
    const selectedSweetsWithDetails = Object.entries(selectedSweets).map(([productId, quantity]) => {
      const product = candyProducts.find(p => p.id.toString() === productId);
      if (!product) return null;
      
      // Cache the candy product image
      import('@/utils/sessionStorage').then(({ cacheItemImage, generateItemCacheKey }) => {
        try {
          const cacheKey = generateItemCacheKey('doces', {
            product: product.product,
            sub_product: product.sub_product,
            type: 'doces_gourmet'
          });
          const imageUrl = product.image_url || '';
          if (imageUrl) {
            cacheItemImage('doces', cacheKey, imageUrl);
          }
        } catch (error) {
          console.error('Error caching candy product image:', error);
        }
      });
      
      // Criar título respeitando product + sub_product, mostrando apenas o que não for null
      const title = [product.product, product.sub_product]
        .filter(Boolean) // Remove valores null/undefined/empty
        .join(" ");
      
      // Apply platform tax to price
      const basePrice = product.price;
      const priceWithTax = basePrice * (1 + platformTax / 100);
      
      return {
        id: productId,
        name: title, // titulo = product + sub_product (apenas valores não null)
        price: priceWithTax,
        originalPrice: basePrice,
        quantity: quantity,
        totalPrice: priceWithTax * quantity, // preço com taxa * quantidade
        category: 'doces_gourmet',
        seller: product.seller,
        supplier_id: product.supplier_id, // Include real supplier_id from database
        size: product.size,
        product: product.product,
        sub_product: product.sub_product,
        image_url: product.image_url
      };
    }).filter(Boolean);
    
    const totalPrice = selectedSweetsWithDetails.reduce((sum, item) => sum + (item?.totalPrice || 0), 0);
    
    const data = {
      type: 'doces_gourmet',
      sweets: selectedSweets,
      items: selectedSweetsWithDetails,
      totalPrice: totalPrice
    };
    
    onComplete(data);
  };

  const totalItems = Object.values(selectedSweets).reduce((sum, qty) => sum + qty, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando doces...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 mb-4">{error}</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-xl font-semibold">Doces Gourmet</h2>
      </div>

      {/* Sweets Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🍬 Doces Gourmet
          </CardTitle>
          <p className="text-sm text-gray-600">
            Selecione seus doces favoritos <span className="text-purple-600">Opcional</span>
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {candyProducts.map((product) => {
            // Criar título respeitando product + sub_product, mostrando apenas o que não for null
            const title = [product.product, product.sub_product]
              .filter(Boolean) // Remove valores null/undefined/empty
              .join(" ");
            
            return (
            <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3 flex-1">
                {/* Foto do doce - agora usando image_url do banco */}
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                  <img 
                    src={getProductImage(product)}
                    alt={title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback se a imagem não carregar
                      const target = e.target as HTMLImageElement;
                      target.src = "https://images.unsplash.com/photo-1582562124811-c09040d0a901?w=48&h=48&fit=crop";
                    }}
                  />
                </div>
                
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">
                    {title}
                  </h3>
                   <p className="text-sm text-lime-dark font-medium">
                     R$ {(product.price * (1 + platformTax / 100))?.toFixed(2)} por unidade
                   </p>
                  {(product.minimum_quantity || 1) > 1 && (
                    <p className="text-xs text-gray-500 mt-1">
                      Pedido mínimo {product.minimum_quantity}
                    </p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={!selectedSweets[product.id.toString()] || selectedSweets[product.id.toString()] === 0}
                  onClick={() => updateQuantity(product.id.toString(), -1)}
                  title="Diminuir quantidade"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                
                <input
                  type="number"
                  min="0"
                  value={selectedSweets[product.id.toString()] || 0}
                  onChange={(e) => {
                    const newValue = parseInt(e.target.value) || 0;
                    setQuantityDirect(product.id.toString(), newValue);
                  }}
                  className="w-12 h-8 text-center font-medium border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
                
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => updateQuantity(product.id.toString(), 1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Navigation Buttons */}
      <div className="flex justify-between mt-8">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onBack}
          className="group hover:border-primary/30 hover:bg-white transition-all duration-300"
        >
          <ArrowLeft className="mr-2 h-4 w-4 group-hover:text-primary transition-colors" />
          <span className="group-hover:text-primary transition-colors">Voltar</span>
        </Button>
        
        <Button 
          type="button" 
          onClick={handleComplete}
          className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary transition-all duration-300"
        >
          Finalizar Personalização
        </Button>
      </div>
    </div>
  );
};

export default GourmetSweetsPersonalizer;
