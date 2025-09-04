import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency, getCategoryName, getCategoryIcon } from "@/components/event-simulator/utils/formatters";
import { normalizeSelectedSuppliers } from "@/utils/supplierJsonOptimizer";
import { getFirstImageUrl } from "@/components/event-simulator/utils/imageUtils";
import { TruncatedDescription } from "@/components/ui/truncated-description";
import { Package } from "lucide-react";

interface ContractedServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: any;
}

interface SelectedSupplier {
  id: string;
  name: string;
  category: string;
  price: number;
  totalPrice: number;
  description?: string;
  quantity?: number;
  image_url?: string;
  image?: string;
  imageUrl?: string;
  supplier_image?: string;
  supplier_name?: string;
  product_id?: string;
  variant_id?: string;
  supplier_id?: string;
  // Decoration and Disposables properties
  product?: string;
  sub_product?: string;
  seller?: string;
  material?: string;
  color?: string;
  units?: string;
  product_name?: string;
  // Cake properties
  size?: string;
  flavor?: string;
  filling?: string;
  filling2?: string;
  decoration?: string;
  colors?: string;
}

export const ContractedServicesModal = ({ isOpen, onClose, event }: ContractedServicesModalProps) => {
  const [selectedSuppliers, setSelectedSuppliers] = useState<SelectedSupplier[]>([]);
  const [supplierNamesCache, setSupplierNamesCache] = useState<{[key: string]: string}>({});
  const [loading, setLoading] = useState(false);

  // Função para buscar o nome do fornecedor
  const fetchSupplierName = useCallback(async (id: string, isProductId: boolean = false): Promise<string> => {
    const cacheKey = isProductId ? `product_${id}` : `supplier_${id}`;
    if (supplierNamesCache[cacheKey]) {
      return supplierNamesCache[cacheKey];
    }

    try {
      let supplierName: string;

      if (isProductId) {
        const { data: productData, error: productError } = await supabase
          .from('suppliers_product')
          .select(`
            supplier_id,
            suppliers!inner(name)
          `)
          .eq('id', id)
          .maybeSingle();

        if (productError || !productData) {
          return 'Fornecedor não encontrado';
        }

        supplierName = productData?.suppliers?.name || 'Nome não encontrado';
      } else {
        const { data, error } = await supabase
          .from('suppliers')
          .select('name')
          .eq('id', id)
          .maybeSingle();

        if (error || !data) {
          return 'Fornecedor não encontrado';
        }

        supplierName = data?.name || 'Nome não encontrado';
      }

      setSupplierNamesCache(prev => ({ ...prev, [cacheKey]: supplierName }));
      return supplierName;
    } catch (error) {
      console.error('Error fetching supplier name:', error);
      return 'Erro ao buscar fornecedor';
    }
  }, [supplierNamesCache]);

  // Componente para exibir o nome do fornecedor
  const SupplierNameDisplay = ({ item }: { item: SelectedSupplier }) => {
    const [name, setName] = useState<string>((item.supplier_name && String(item.supplier_name).trim()) || '');

    useEffect(() => {
      if (!name) {
        if (item.supplier_id) {
          fetchSupplierName(item.supplier_id, false).then(setName);
        } else if (item.id && (item.category === 'salgados' || item.category === 'buffet')) {
          fetchSupplierName(item.id, true).then(setName);
        }
      }
    }, [name, item.supplier_id, item.id, item.category, fetchSupplierName]);

    return <span className="text-sm">{name || 'Fornecedor'}</span>;
  };

  // Função para normalizar categorias
  const normalizeCategory = (category: string, type?: string): string => {
    // Unificar doces_gourmet com doces
    if (category === 'doces_gourmet' || type === 'doces_gourmet') {
      return 'doces';
    }
    // Unificar buffet com salgados  
    if (category === 'buffet') {
      return 'salgados';
    }
    return category;
  };

  // Ordem específica das categorias
  const categoryOrder = ['salgados', 'doces', 'decoracao', 'descartaveis'];

  // Componente para thumbnail das imagens
  const ItemThumbnail = ({ item }: { item: SelectedSupplier }) => {
    const imageUrl = getFirstImageUrl(item.image_url || item.image || item.imageUrl || item.supplier_image);
    
    // Debug para descartáveis
    if (item.category === 'descartaveis') {
      console.log('🔍 Debug Descartável:', {
        name: item.name,
        image_url: item.image_url,
        image: item.image,
        imageUrl: item.imageUrl,
        supplier_image: item.supplier_image,
        finalImageUrl: imageUrl
      });
    }
    
    return (
      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
        {imageUrl ? (
          <img 
            src={imageUrl} 
            alt={item.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              console.error('❌ Erro ao carregar imagem:', imageUrl);
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <Package className="w-6 h-6" />
          </div>
        )}
      </div>
    );
  };

  // Renderizar detalhes específicos de cada categoria
  const renderItemDetails = (item: SelectedSupplier) => {
    const details = [];

    switch (item.category) {
      case 'salgados':
      case 'buffet':
        if (item.description) details.push(`Descrição: ${item.description}`);
        break;

      case 'doces':
        if (item.size) details.push(`Tamanho: ${item.size}`);
        if (item.flavor) details.push(`Sabor: ${item.flavor}`);
        if (item.filling) details.push(`Recheio: ${item.filling}`);
        if (item.filling2) details.push(`Recheio 2: ${item.filling2}`);
        if (item.decoration) details.push(`Decoração: ${item.decoration}`);
        if (item.colors) details.push(`Cores: ${item.colors}`);
        break;

      case 'decoracao':
        if (item.product) details.push(`Produto: ${item.product}`);
        if (item.sub_product) details.push(`Tipo: ${item.sub_product}`);
        if (item.color) details.push(`Cor: ${item.color}`);
        if (item.material) details.push(`Material: ${item.material}`);
        if (item.units) details.push(`Unidades: ${item.units}`);
        break;

      case 'descartaveis':
        if (item.product_name || item.product) details.push(`Produto: ${item.product_name || item.product}`);
        if (item.sub_product) details.push(`Tipo: ${item.sub_product}`);
        if (item.color) details.push(`Cor: ${item.color}`);
        if (item.material) details.push(`Material: ${item.material}`);
        break;
    }

    return details;
  };

  // Processar dados do evento quando o modal abrir
  useEffect(() => {
    if (isOpen && event?.selected_suppliers) {
      setLoading(true);
      
      try {
        const normalizedData = normalizeSelectedSuppliers(event.selected_suppliers);
        const allSuppliers: SelectedSupplier[] = [];
        
        Object.entries(normalizedData as Record<string, any>).forEach(([category, items]) => {
          if (Array.isArray(items)) {
            items.forEach((item: any) => {
              if (item.type === 'doces_gourmet' && item.items) {
                item.items.forEach((gourmetItem: any, gourmetIndex: number) => {
                  allSuppliers.push({
                    id: `gourmet-${gourmetIndex}`,
                    name: gourmetItem.name || 'Doce Gourmet',
                    category: 'doces', // Já unificado
                    price: gourmetItem.price || 0,
                    totalPrice: gourmetItem.totalPrice || (gourmetItem.price * gourmetItem.quantity),
                    description: '',
                    quantity: gourmetItem.quantity,
                    size: gourmetItem.size,
                    seller: gourmetItem.seller,
                    product: gourmetItem.product,
                    sub_product: gourmetItem.sub_product
                  });
                });
              } else {
                const normalizedCategory = normalizeCategory(item.category || category, item.type);
                allSuppliers.push({
                  id: item.id || '',
                  name: item.name || item.product_name || item.product || 'Item sem nome',
                  category: normalizedCategory,
                  price: item.price || 0,
                  totalPrice: item.totalPrice || item.total_price || (item.price * item.quantity) || 0,
                  description: item.description || '',
                  quantity: item.quantity,
                  product: item.product,
                  sub_product: item.sub_product,
                  seller: item.seller,
                  material: item.material,
                  color: item.color,
                  units: item.units,
                  product_name: item.product_name,
                  image_url: item.image_url,
                  image: item.image,
                  imageUrl: item.imageUrl,
                  supplier_image: item.supplier_image,
                  supplier_name: item.supplier_name,
                  product_id: item.product_id,
                  variant_id: item.variant_id,
                  supplier_id: item.supplier_id,
                  size: item.size,
                  flavor: item.flavor,
                  filling: item.filling,
                  filling2: item.filling2,
                  decoration: item.decoration,
                  colors: item.colors
                });
              }
            });
          } else if (items && typeof items === 'object') {
            if (items.type === 'doces_gourmet' && items.items) {
              items.items.forEach((gourmetItem: any, gourmetIndex: number) => {
                allSuppliers.push({
                  id: `gourmet-${gourmetIndex}`,
                  name: gourmetItem.name || 'Doce Gourmet',
                  category: 'doces', // Já unificado
                  price: gourmetItem.price || 0,
                  totalPrice: gourmetItem.totalPrice || (gourmetItem.price * gourmetItem.quantity),
                  description: '',
                  quantity: gourmetItem.quantity,
                  size: gourmetItem.size,
                  seller: gourmetItem.seller,
                  product: gourmetItem.product,
                  sub_product: gourmetItem.sub_product
                });
              });
            } else {
              const normalizedCategory = normalizeCategory(items.category || category, items.type);
              allSuppliers.push({
                id: items.id || '',
                name: items.name || 'Item sem nome',
                category: normalizedCategory,
                price: items.price || 0,
                totalPrice: items.totalPrice || 0,
                description: items.description || '',
                quantity: items.quantity,
                product: items.product,
                sub_product: items.sub_product,
                seller: items.seller,
                material: items.material,
                color: items.color,
                units: items.units,
                product_name: items.product_name,
                image_url: items.image_url,
                image: items.image,
                imageUrl: items.imageUrl,
                supplier_image: items.supplier_image,
                supplier_name: items.supplier_name,
                product_id: items.product_id,
                variant_id: items.variant_id,
                supplier_id: items.supplier_id,
                size: items.size,
                flavor: items.flavor,
                filling: items.filling,
                filling2: items.filling2,
                decoration: items.decoration,
                colors: items.colors
              });
            }
          }
        });
        
        setSelectedSuppliers(allSuppliers);
      } catch (error) {
        console.error('Error processing selected suppliers:', error);
      }
      
      setLoading(false);
    }
  }, [isOpen, event]);

  // Agrupar fornecedores por categoria
  const suppliersByCategory = selectedSuppliers.reduce((acc, supplier) => {
    const category = supplier.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(supplier);
    return acc;
  }, {} as Record<string, SelectedSupplier[]>);

  // Ordenar categorias pela ordem específica
  const orderedCategories = Object.keys(suppliersByCategory).sort((a, b) => {
    const indexA = categoryOrder.indexOf(a);
    const indexB = categoryOrder.indexOf(b);
    
    // Se ambos estão na ordem específica, usar essa ordem
    if (indexA !== -1 && indexB !== -1) {
      return indexA - indexB;
    }
    // Se apenas um está na ordem específica, priorizar esse
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    // Se nenhum está na ordem específica, ordem alfabética
    return a.localeCompare(b);
  });

  // Calcular total geral
  const totalGeral = selectedSuppliers.reduce((total, supplier) => total + supplier.totalPrice, 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Produtos e Serviços Contratados
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : selectedSuppliers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Nenhum produto contratado encontrado.
            </div>
          ) : (
            <>
              {orderedCategories.map((category) => {
                const suppliers = suppliersByCategory[category];
                const categoryTotal = suppliers.reduce((total, supplier) => total + supplier.totalPrice, 0);
                
                return (
                  <Card key={category} className="border-l-4 border-l-primary">
                    <CardHeader className="pb-4">
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span>{getCategoryIcon(category)}</span>
                          <span>{getCategoryName(category)}</span>
                          <Badge variant="secondary">{suppliers.length} item(s)</Badge>
                        </div>
                        <div className="text-lg font-bold text-primary">
                          {formatCurrency(categoryTotal)}
                        </div>
                      </CardTitle>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      {suppliers.map((supplier, index) => {
                        const details = renderItemDetails(supplier);
                        
                        return (
                          <div key={supplier.id} className="border rounded-lg p-4 bg-gray-50/50">
                            <div className="flex items-start gap-4">
                              <ItemThumbnail item={supplier} />
                              
                              <div className="flex-grow min-w-0">
                                <div className="flex items-start justify-between mb-2">
                                  <div>
                                    <h4 className="font-medium text-gray-900 leading-tight">{supplier.name}</h4>
                                    <SupplierNameDisplay item={supplier} />
                                    {supplier.quantity && (
                                      <p className="text-sm text-gray-600">
                                        Quantidade: {supplier.quantity}
                                      </p>
                                    )}
                                  </div>
                                  <div className="text-right flex-shrink-0 ml-4">
                                    <div className="text-lg font-bold text-primary">
                                      {formatCurrency(supplier.totalPrice)}
                                    </div>
                                    {supplier.quantity && supplier.price && (
                                      <div className="text-sm text-gray-600">
                                        {formatCurrency(supplier.price)} / unidade
                                      </div>
                                    )}
                                  </div>
                                </div>
                                
                                {details.length > 0 && (
                                  <div className="space-y-1">
                                    {details.map((detail, detailIndex) => (
                                      <p key={detailIndex} className="text-sm text-gray-600">
                                        {detail}
                                      </p>
                                    ))}
                                  </div>
                                )}
                                
                                {supplier.description && (
                                  <div className="mt-2">
                                    <TruncatedDescription description={supplier.description} />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                );
              })}
              
              {/* Resumo financeiro */}
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between text-xl font-bold">
                    <span>Total Geral:</span>
                    <span className="text-primary">{formatCurrency(totalGeral)}</span>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
        
        <div className="flex justify-end pt-4 border-t mt-6">
          <Button onClick={onClose} variant="outline">
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
