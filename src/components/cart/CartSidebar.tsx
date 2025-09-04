import React from "react";
import { X, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { TruncatedDescription } from "@/components/ui/truncated-description";
import { formatCurrency } from "@/components/event-simulator/utils/formatters";
import { SupplierOption } from "@/components/event-simulator/types/supplierTypes";
import { normalizeSelectedSuppliers } from "@/utils/supplierJsonOptimizer";

interface CartItem {
  id: string;
  name: string;
  category: string;
  price: number;
  quantity?: number;
  totalPrice?: number;
  supplier?: string;
  image?: string;
  // Additional properties for detailed display
  product_name?: string;
  sub_product?: string;
  seller?: string;
  material?: string;
  color?: string;
  units?: string;
  size?: string;
  // Cake properties
  flavor?: string;
  filling?: string;
  filling2?: string;
  decoration?: string;
  colors?: string;
  // Gourmet sweets properties
  product?: string;
  // Supplier product description
  description?: string;
}

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSuppliers: { [key: string]: SupplierOption[] };
  selectedDisposableProducts: any[];
  selectedDecorationItems: any[];
  selectedSweetsItems: any[];
  selectedCakeItems?: any[];
  onRemoveItem: (category: string, itemId: string) => void;
  onCompleteOrder: () => void;
  guestCount: number;
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'salgados':
    case 'buffet': return '🍖';
    case 'doces': return '🎂';
    case 'decoracao': return '🎨';
    case 'descartaveis': return '🍽️';
    default: return '📦';
  }
};

const getCategoryName = (category: string) => {
  switch (category) {
    case 'salgados':
    case 'buffet': return 'Salgados';
    case 'doces': return 'Doces';
    case 'decoracao': return 'Decoração';
    case 'descartaveis': return 'Descartáveis';
    default: return category;
  }
};

export const CartSidebar: React.FC<CartSidebarProps> = ({
  isOpen,
  onClose,
  selectedSuppliers,
  selectedDisposableProducts,
  selectedDecorationItems,
  selectedSweetsItems,
  selectedCakeItems = [],
  onRemoveItem,
  onCompleteOrder,
  guestCount
}) => {
  // Convert all selected items to cart items
  const cartItems: CartItem[] = [];

  // Add suppliers
  Object.entries(selectedSuppliers).forEach(([category, suppliers]) => {
    suppliers.forEach(supplier => {
      // For salgados/buffet, use supplier and product information
      if (category === 'salgados' || category === 'buffet') {
        cartItems.push({
          id: supplier.id,
          name: supplier.name, // Nome do item na estrutura achatada
          category,
          price: supplier.totalPrice || 0,
          supplier: (supplier as any).supplier_name || supplier.supplier?.name, // Nome do fornecedor
          image: supplier.imageUrl,
          // Add product description for salgados
          description: supplier.description // Detalhes do cardápio na estrutura achatada
        });
      } else {
        cartItems.push({
          id: supplier.id,
          name: supplier.name,
          category,
          price: supplier.totalPrice || 0,
          supplier: supplier.supplier?.name,
          image: supplier.imageUrl
        });
      }
    });
  });

  // Add disposable products
  selectedDisposableProducts.forEach(product => {
    cartItems.push({
      id: product.id,
      name: product.product_name || 'Produto Descartável',
      category: 'descartaveis',
      price: product.price || 0,
      quantity: product.quantity || 1,
      totalPrice: product.totalPrice || (product.price * (product.quantity || 1)),
      product_name: product.product_name,
      sub_product: product.sub_product,
      seller: product.seller,
      material: product.material,
      color: product.color,
      units: product.units,
      size: product.size
    });
  });

  // Add decoration items
  selectedDecorationItems.forEach((item, index) => {
    // Generate consistent ID using the same logic as handleRemoveCartItem
    const uniqueId = item.id || item.product_code || `${item.product}-${item.color}-${item.size}`;
    
    cartItems.push({
      id: uniqueId,
      name: item.name || item.product || 'Item de Decoração',
      category: 'decoracao',
      price: item.totalPrice || item.price || 0,
      quantity: item.quantity || 1,
      product_name: item.product,
      sub_product: item.sub_product,
      seller: item.seller,
      material: item.material,
      color: item.color,
      units: item.units,
      size: item.size
    });
  });

  // Add sweets items - track source arrays to maintain correct references
  let sweetsItemsCount = 0;
  let cakeItemsCount = 0;
  
  selectedSweetsItems.forEach((item, index) => {
    if (item.type === 'doces_gourmet' && item.items) {
      // Doces Gourmet - processar items individuais
      item.items.forEach((gourmetItem: any, gourmetIndex: number) => {
        cartItems.push({
          id: `gourmet-${gourmetItem.id || gourmetItem.product_id || gourmetIndex}`,
          name: gourmetItem.name || 'Doce Gourmet',
          category: 'doces',
          price: gourmetItem.price || 0,
          quantity: gourmetItem.quantity,
          totalPrice: gourmetItem.totalPrice || (gourmetItem.price * gourmetItem.quantity),
          size: gourmetItem.size,
          seller: gourmetItem.seller,
          product: gourmetItem.product,
          sub_product: gourmetItem.sub_product
        });
      });
    } else if (item.type === 'bolo' && item.items) {
      // Bolos - processar items individuais com ID único baseado no array original
      item.items.forEach((cakeItem: any, cakeIndex: number) => {
        cartItems.push({
          id: `cake-${cakeItem.id || cakeIndex}`,
          name: cakeItem.name || 'Bolo',
          category: 'doces',
          price: cakeItem.price || 0,
          quantity: cakeItem.quantity || 1,
          totalPrice: cakeItem.totalPrice || cakeItem.price || 0,
          size: cakeItem.size,
          flavor: cakeItem.flavor,
          filling: cakeItem.filling,
          filling2: cakeItem.filling2,
          decoration: cakeItem.decoration,
          colors: cakeItem.colors
        });
      });
    } else if (item.flavor || item.filling) {
      // Items do selectedSweetsItems que são bolos individuais
      cartItems.push({
        id: `cake-${item.id || index}`,
        name: item.name || 'Bolo',
        category: 'doces',
        price: item.price || 0,
        quantity: item.quantity || 1,
        totalPrice: item.totalPrice || item.price || 0,
        size: item.size,
        flavor: item.flavor,
        filling: item.filling,
        filling2: item.filling2,
        decoration: item.decoration,
        colors: item.colors
      });
    } else {
      // Outros tipos de doces
      cartItems.push({
        id: `sweets-${index}`,
        name: item.name || 'Doce',
        category: 'doces',
        price: item.price || 0,
        quantity: item.quantity,
        totalPrice: item.totalPrice || item.price || 0,
        size: item.size,
        flavor: item.flavor,
        filling: item.filling,
        filling2: item.filling2,
        decoration: item.decoration,
        colors: item.colors
      });
    }
    sweetsItemsCount++;
  });
  
  // Add cake items from selectedCakeItems array
  selectedCakeItems.forEach((item, index) => {
    if (item.type === 'bolo' && item.items) {
      // Bolos em container - processar items individuais
      item.items.forEach((cakeItem: any, cakeIndex: number) => {
        cartItems.push({
          id: `cake-${cakeItem.id || cakeIndex}`,
          name: cakeItem.name || 'Bolo',
          category: 'doces',
          price: cakeItem.price || 0,
          quantity: cakeItem.quantity || 1,
          totalPrice: cakeItem.totalPrice || cakeItem.price || 0,
          size: cakeItem.size,
          flavor: cakeItem.flavor,
          filling: cakeItem.filling,
          filling2: cakeItem.filling2,
          decoration: cakeItem.decoration,
          colors: cakeItem.colors
        });
      });
    } else if (item.flavor || item.filling) {
      // Bolos individuais do selectedCakeItems
      cartItems.push({
        id: `cake-${item.id || index}`,
        name: item.name || 'Bolo',
        category: 'doces',
        price: item.price || 0,
        quantity: item.quantity || 1,
        totalPrice: item.totalPrice || item.price || 0,
        size: item.size,
        flavor: item.flavor,
        filling: item.filling,
        filling2: item.filling2,
        decoration: item.decoration,
        colors: item.colors
      });
    }
    cakeItemsCount++;
  });

  const totalPrice = cartItems.reduce((sum, item) => sum + (item.totalPrice || item.price), 0);
  const totalItems = cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose}>
      <div 
        className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Meu Carrinho</h2>
            <Badge variant="secondary" className="ml-2">
              {totalItems}
            </Badge>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex flex-col h-full">
          {cartItems.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div>
                <ShoppingCart className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-2">Seu carrinho está vazio</p>
                <p className="text-sm text-gray-400">
                  Selecione fornecedores para adicionar ao carrinho
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Items List */}
              <ScrollArea className="flex-1 p-4">
                 <div className="space-y-4">
                   {(() => {
                      // Fixed category order - include buffet with salgados
                      const sortOrder = ['salgados', 'buffet', 'doces', 'decoracao', 'descartaveis'];
                     
                     // Group items by category
                     const groupedItems = cartItems.reduce((acc, item) => {
                       if (!acc[item.category]) acc[item.category] = [];
                       acc[item.category].push(item);
                       return acc;
                     }, {} as { [key: string]: CartItem[] });
                     
                     // Sort categories by the fixed order
                     const sortedEntries = Object.entries(groupedItems).sort(([categoryA], [categoryB]) => {
                       const indexA = sortOrder.indexOf(categoryA);
                       const indexB = sortOrder.indexOf(categoryB);
                       
                       // If category not found in sortOrder, put it at the end
                       if (indexA === -1 && indexB === -1) return 0;
                       if (indexA === -1) return 1;
                       if (indexB === -1) return -1;
                       
                       return indexA - indexB;
                     });
                     
                     return sortedEntries;
                   })().map(([category, items]) => (
                    <div key={category}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-lg">{getCategoryIcon(category)}</span>
                        <h3 className="font-medium text-gray-900">
                          {getCategoryName(category)}
                        </h3>
                        <Badge variant="outline" className="ml-auto">
                          {items.length}
                        </Badge>
                      </div>
                      
                       <div className="space-y-2 ml-6">
                         {items.map((item) => {
                             // Format product name with quantity for disposables, decoration, and gourmet sweets
                              const displayName = (() => {
                                if (item.category === 'descartaveis') {
                                  // Para descartáveis, incluir sub_product para nome completo
                                  let fullName = item.product_name || item.name;
                                  if (item.sub_product) {
                                    fullName += ` - ${item.sub_product}`;
                                  }
                                  return item.quantity 
                                    ? `${fullName} - ${item.quantity} unidades`
                                    : fullName;
                                } else if (item.category === 'decoracao') {
                                  // Para decoração, incluir sub_product para nome completo
                                  let fullName = item.product_name || item.name;
                                  if (item.sub_product) {
                                    fullName += ` ${item.sub_product}`;
                                  }
                                  return item.quantity 
                                    ? `${fullName} - ${item.quantity} unidades`
                                    : fullName;
                                } else if (item.category === 'doces' && item.quantity && !item.flavor) {
                                  // Doces Gourmet - mostrar nome e quantidade
                                  return `${item.name} - ${item.quantity} unidades`;
                                } else if (item.category === 'salgados' || (item.category === 'buffet')) {
                                  // Para buffet/salgados, mostrar apenas o nome do item
                                  return item.name;
                                }
                                return item.name;
                              })();
                           
                             // Get characteristics for each category
                              const characteristics = (() => {
                                if (item.category === 'descartaveis') {
                                  const chars = [];
                                  if (item.units) chars.push(`Unidades: ${item.units}`);
                                  if (item.color) chars.push(`Cor: ${item.color}`);
                                  if (item.size) chars.push(`Tamanho: ${item.size}`);
                                  if (item.seller) chars.push(`Vendedor: ${item.seller}`);
                                  if (item.material) chars.push(`Material: ${item.material}`);
                                  if (item.sub_product) chars.push(`Sub-produto: ${item.sub_product}`);
                                  return chars;
                                } else if (item.category === 'decoracao') {
                                  const chars = [];
                                  if (item.units) chars.push(`Unidades: ${item.units}`);
                                  if (item.color) chars.push(`Cor: ${item.color}`);
                                  if (item.size) chars.push(`Tamanho: ${item.size}`);
                                  if (item.seller) chars.push(`Vendedor: ${item.seller}`);
                                  if (item.material) chars.push(`Material: ${item.material}`);
                                  return chars;
                                 } else if (item.category === 'doces' && item.flavor) {
                                   // Cakes
                                   const chars = [];
                                   if (item.size) chars.push(`Tamanho: ${item.size}`);
                                   if (item.flavor) chars.push(`Sabor: ${item.flavor}`);
                                   if (item.filling) chars.push(`Recheio: ${item.filling}`);
                                   if (item.filling2) chars.push(`2º Recheio: ${item.filling2}`);
                                   if (item.decoration) chars.push(`Decoração: ${item.decoration}`);
                                   if (item.colors) chars.push(`Cores: ${item.colors}`);
                                   return chars;
                               } else if (item.category === 'doces' && !item.flavor && item.seller) {
                                 // Doces Gourmet
                                 const chars = [];
                                 if (item.seller) chars.push(`Vendedor: ${item.seller}`);
                                 if (item.size) chars.push(`Tamanho: ${item.size}`);
                                 return chars;
                               }
                               return [];
                             })();
                           
                           return (
                             <div key={item.id} className="bg-gray-50 rounded-lg p-3">
                               <div className="flex items-start justify-between">
                                 <div className="flex-1 min-w-0">
                                   <h4 className="font-medium text-sm text-gray-900 line-clamp-2">
                                     {displayName}
                                   </h4>
                                    {item.supplier && (
                                      <p className="text-xs text-gray-500 mt-1">
                                        Fornecedor: {item.supplier}
                                      </p>
                                    )}
                                      {/* Show description for salgados/buffet with truncation */}
                                      {(item.category === 'salgados' || item.category === 'buffet') && item.description && (
                                       <TruncatedDescription
                                         description={item.description}
                                         maxLines={5}
                                         className="mt-1"
                                       />
                                     )}
                                   {/* Show characteristics */}
                                   {characteristics.length > 0 && (
                                     <div className="mt-1 space-y-0.5">
                                       {characteristics.map((char, idx) => (
                                         <p key={idx} className="text-xs text-gray-600">
                                           {char}
                                         </p>
                                       ))}
                                     </div>
                                   )}
                                   {/* Show quantity for non-disposable/decoration items */}
                                   {item.quantity && item.category !== 'descartaveis' && item.category !== 'decoracao' && (
                                     <p className="text-xs text-gray-500 mt-1">
                                       Qtd: {item.quantity}
                                     </p>
                                   )}
                                      <p className="text-sm font-semibold text-primary mt-2">
                                        {formatCurrency((item.totalPrice || item.price).toString())}
                                      </p>
                                 </div>
                                 <Button
                                   variant="ghost"
                                   size="sm"
                                   onClick={() => onRemoveItem(category, item.id)}
                                   className="text-red-500 hover:text-red-700 hover:bg-red-50 ml-2"
                                 >
                                   <Trash2 className="h-3 w-3" />
                                 </Button>
                               </div>
                             </div>
                           );
                         })}
                       </div>
                      
                      {category !== Object.keys(cartItems.reduce((acc, item) => {
                        if (!acc[item.category]) acc[item.category] = [];
                        acc[item.category].push(item);
                        return acc;
                      }, {} as { [key: string]: CartItem[] })).slice(-1)[0] && (
                        <Separator className="mt-4" />
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>

              {/* Footer */}
              <div className="border-t p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Para {guestCount} pessoas
                  </span>
                  <span className="text-xs text-gray-500">
                    {totalItems} itens
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-xl font-bold text-primary">
                    {formatCurrency(totalPrice.toString())}
                  </span>
                </div>

                <Button
                  onClick={onCompleteOrder}
                  className="w-full bg-black hover:bg-gray-800 text-white"
                  disabled={totalItems === 0}
                >
                  Ir para o carrinho
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};