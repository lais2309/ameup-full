import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Edit, Trash2, Package } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import PriceRangeManager from './PriceRangeManager';
import { useAuditableOperations } from '@/hooks/useAuditableOperations';
import { ImageCarousel } from '@/components/ui/image-carousel';
import { getAllImageUrls } from '@/components/event-simulator/utils/imageUtils';

interface SupplierProduct {
  id: string;
  name: string;
  description: string;
  category: string;
  price?: number;
  pricing_type?: 'flat_rate' | 'range_based' | 'custom';
  special_pricing: boolean;
  special_price?: any;
  additional_item: string;
  price_additional_hour?: string;
  necessary_items?: string;
  tempo_evento?: number;
  min_guests_supported?: number;
  max_guests_supported?: number;
  available: boolean;
  image_url?: string;
  supplier_id: string;
}

interface PriceRange {
  minGuests: number;
  maxGuests: number;
  pricePerPerson: number;
  basePrice?: number;
}

interface SupplierProductManagerProps {
  supplierId: string;
  supplierName: string;
}

const SupplierProductManager = ({ supplierId, supplierName }: SupplierProductManagerProps) => {
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<SupplierProduct | null>(null);
  const { toast } = useToast();
  const { auditableInsert, auditableUpdate } = useAuditableOperations();

  const [newProduct, setNewProduct] = useState<Partial<SupplierProduct>>({
    name: '',
    description: '',
    category: 'buffet',
    price: 0,
    pricing_type: 'flat_rate',
    special_pricing: false,
    special_price: null,
    additional_item: '',
    price_additional_hour: '',
    necessary_items: '',
    tempo_evento: 4,
    available: true,
    image_url: '',
    supplier_id: supplierId
  });

  const [editProduct, setEditProduct] = useState<Partial<SupplierProduct>>({});
  const [priceRanges, setPriceRanges] = useState<PriceRange[]>([]);

  useEffect(() => {
    fetchProducts();
  }, [supplierId]);

  const fetchProducts = async () => {
    try {
      console.log('Fetching products for supplier:', supplierId);
      
      const { data, error } = await supabase
        .from('suppliers_product')
        .select('*')
        .eq('supplier_id', supplierId)
        .eq('is_active', true)
        .order('name');

      console.log('Products query result:', { data, error });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      
      console.log('Setting products:', data);
      setProducts((data || []) as SupplierProduct[]);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: "Erro",
        description: `Erro ao carregar produtos: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async () => {
    try {
      // Validação dos campos obrigatórios
      if (!newProduct.name?.trim()) {
        toast({
          title: "Erro",
          description: "Nome do produto é obrigatório",
          variant: "destructive"
        });
        return;
      }

      if (!newProduct.description?.trim()) {
        toast({
          title: "Erro",
          description: "Descrição do produto é obrigatória",
          variant: "destructive"
        });
        return;
      }

      if (!newProduct.additional_item?.trim()) {
        toast({
          title: "Erro",
          description: "Itens inclusos são obrigatórios",
          variant: "destructive"
        });
        return;
      }

      const productData = {
        name: newProduct.name.trim(),
        description: newProduct.description.trim(),
        category: newProduct.category || 'buffet',
        price: newProduct.price || 0,
        pricing_type: newProduct.pricing_type || 'flat_rate',
        special_pricing: newProduct.special_pricing || false,
        special_price: newProduct.special_pricing ? JSON.parse(JSON.stringify(priceRanges)) : null,
        additional_item: newProduct.additional_item.trim(),
        price_additional_hour: newProduct.price_additional_hour?.trim() || null,
        necessary_items: newProduct.necessary_items?.trim() || null,
        tempo_evento: newProduct.tempo_evento || 4,
        available: newProduct.available !== false,
        image_url: newProduct.image_url?.trim() || null,
        supplier_id: supplierId
      };

      console.log('Inserting product data:', productData);

      const result = await auditableInsert('suppliers_product', productData, {
        action: 'create_product',
        supplier_id: supplierId
      });

      if (result.error) {
        console.error('Auditable insert error:', result.error);
        throw result.error;
      }

      toast({
        title: "Sucesso",
        description: "Produto adicionado com sucesso"
      });

      setIsAddModalOpen(false);
      resetNewProduct();
      fetchProducts();
    } catch (error: any) {
      console.error('Error adding product:', error);
      
      let errorMessage = "Erro ao adicionar produto";
      if (error?.message) {
        errorMessage = `Erro: ${error.message}`;
      }
      
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const handleEditProduct = async () => {
    if (!selectedProduct) return;

    try {
      // Validação dos campos obrigatórios
      if (!editProduct.name?.trim()) {
        toast({
          title: "Erro",
          description: "Nome do produto é obrigatório",
          variant: "destructive"
        });
        return;
      }

      if (!editProduct.description?.trim()) {
        toast({
          title: "Erro",
          description: "Descrição do produto é obrigatória",
          variant: "destructive"
        });
        return;
      }

      if (!editProduct.additional_item?.trim()) {
        toast({
          title: "Erro",
          description: "Itens inclusos são obrigatórios",
          variant: "destructive"
        });
        return;
      }

      const productData = {
        name: editProduct.name?.trim(),
        description: editProduct.description?.trim(),
        category: editProduct.category,
        price: editProduct.price,
        pricing_type: editProduct.pricing_type,
        special_pricing: editProduct.special_pricing,
        special_price: editProduct.special_pricing ? JSON.parse(JSON.stringify(priceRanges)) : null,
        additional_item: editProduct.additional_item?.trim(),
        price_additional_hour: editProduct.price_additional_hour?.trim() || null,
        necessary_items: editProduct.necessary_items?.trim() || null,
        tempo_evento: editProduct.tempo_evento,
        available: editProduct.available,
        image_url: editProduct.image_url?.trim() || null
      };

      const result = await auditableUpdate('suppliers_product', productData, selectedProduct.id, {
        action: 'update_product',
        supplier_id: supplierId
      });

      if (result.error) {
        console.error('Auditable update error:', result.error);
        throw result.error;
      }

      toast({
        title: "Sucesso",
        description: "Produto atualizado com sucesso"
      });

      setIsEditModalOpen(false);
      setSelectedProduct(null);
      fetchProducts();
    } catch (error: any) {
      console.error('Error updating product:', error);
      
      let errorMessage = "Erro ao atualizar produto";
      if (error?.message) {
        errorMessage = `Erro: ${error.message}`;
      }
      
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      const { error } = await supabase
        .from('suppliers_product')
        .update({ is_active: false })
        .eq('id', productId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Produto removido com sucesso"
      });

      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover produto",
        variant: "destructive"
      });
    }
  };

  const openEditModal = (product: SupplierProduct) => {
    setSelectedProduct(product);
    setEditProduct(product);
    
    // Set price ranges if it's special pricing
    if (product.special_pricing && product.special_price) {
      setPriceRanges(Array.isArray(product.special_price) ? product.special_price : []);
    } else {
      setPriceRanges([]);
    }
    
    setIsEditModalOpen(true);
  };

  const resetNewProduct = () => {
    setNewProduct({
      name: '',
      description: '',
      category: 'buffet',
      price: 0,
      pricing_type: 'flat_rate',
      special_pricing: false,
      special_price: null,
      additional_item: '',
      price_additional_hour: '',
      necessary_items: '',
      tempo_evento: 4,
      available: true,
      image_url: '',
      supplier_id: supplierId
    });
    setPriceRanges([]);
  };

  const addPriceRange = () => {
    setPriceRanges([...priceRanges, { minGuests: 1, maxGuests: 10, pricePerPerson: 0 }]);
  };

  const updatePriceRange = (index: number, field: keyof PriceRange, value: number) => {
    const updated = [...priceRanges];
    updated[index] = { ...updated[index], [field]: value };
    setPriceRanges(updated);
  };

  const removePriceRange = (index: number) => {
    setPriceRanges(priceRanges.filter((_, i) => i !== index));
  };

  const renderProductForm = (product: Partial<SupplierProduct>, setProduct: Function, isEdit = false) => (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="product-name">Nome do Menu</Label>
          <Input
            id="product-name"
            value={product.name || ''}
            onChange={(e) => setProduct({ ...product, name: e.target.value })}
            placeholder="Ex: Buffet Completo"
          />
        </div>
        <div>
          <Label htmlFor="product-category">Categoria</Label>
          <Select value={product.category} onValueChange={(value) => setProduct({ ...product, category: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="buffet">Buffet</SelectItem>
              <SelectItem value="doces">Doces</SelectItem>
              <SelectItem value="decoracao">Decoração</SelectItem>
              <SelectItem value="descartaveis">Descartáveis</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="product-description">Descrição Detalhada</Label>
        <Textarea
          id="product-description"
          value={product.description || ''}
          onChange={(e) => setProduct({ ...product, description: e.target.value })}
          placeholder="Descreva todos os itens inclusos neste menu..."
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="product-event-time">Tempo de Evento (horas)</Label>
          <Input
            id="product-event-time"
            type="number"
            value={product.tempo_evento || 4}
            onChange={(e) => setProduct({ ...product, tempo_evento: parseInt(e.target.value) })}
            min={1}
            max={24}
          />
        </div>
        <div>
          <Label htmlFor="product-additional-hour-price">Preço por Hora Adicional</Label>
          <Input
            id="product-additional-hour-price"
            value={product.price_additional_hour || ''}
            onChange={(e) => setProduct({ ...product, price_additional_hour: e.target.value })}
            placeholder="Ex: R$ 150,00"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="product-additional-items">Itens Inclusos</Label>
        <Textarea
          id="product-additional-items"
          value={product.additional_item || ''}
          onChange={(e) => setProduct({ ...product, additional_item: e.target.value })}
          placeholder="Liste todos os itens inclusos no serviço..."
          rows={2}
        />
      </div>

      <div>
        <Label htmlFor="product-necessary-items">Itens Necessários</Label>
        <Textarea
          id="product-necessary-items"
          value={product.necessary_items || ''}
          onChange={(e) => setProduct({ ...product, necessary_items: e.target.value })}
          placeholder="Liste itens que o cliente deve providenciar..."
          rows={2}
        />
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="special-pricing"
          checked={product.special_pricing || false}
          onCheckedChange={(checked) => {
            setProduct({ ...product, special_pricing: checked, pricing_type: checked ? 'range_based' : 'flat_rate' });
            if (!checked) setPriceRanges([]);
          }}
        />
        <Label htmlFor="special-pricing">Usar preço por range de pessoas</Label>
      </div>

      {!product.special_pricing && (
        <div>
          <Label htmlFor="product-price">Preço Base</Label>
          <Input
            id="product-price"
            type="number"
            value={product.price || 0}
            onChange={(e) => setProduct({ ...product, price: parseFloat(e.target.value) })}
            placeholder="Preço fixo do serviço"
            step="0.01"
          />
        </div>
      )}

      {product.special_pricing && (
        <div className="space-y-4">
          <PriceRangeManager
            priceRanges={priceRanges}
            onPriceRangesChange={setPriceRanges}
          />
        </div>
      )}

      <div>
        <Label htmlFor="product-image">URL da Imagem</Label>
        <Input
          id="product-image"
          value={product.image_url || ''}
          onChange={(e) => setProduct({ ...product, image_url: e.target.value })}
          placeholder="URL da imagem do produto"
        />
        {product.image_url && (
          <div className="mt-2">
            <ImageCarousel 
              images={getAllImageUrls(product.image_url)}
              alt={product.name || 'Produto'}
              className="h-32"
            />
          </div>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="product-available"
          checked={product.available || false}
          onCheckedChange={(checked) => setProduct({ ...product, available: checked })}
        />
        <Label htmlFor="product-available">Produto disponível</Label>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm text-muted-foreground">Carregando produtos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Produtos de {supplierName}</h3>
          <p className="text-sm text-muted-foreground">{products.length} produto(s) cadastrado(s)</p>
        </div>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Produto
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Adicionar Novo Produto</DialogTitle>
              <DialogDescription>
                Cadastre um novo produto para este fornecedor
              </DialogDescription>
            </DialogHeader>
            {renderProductForm(newProduct, setNewProduct)}
            <div className="flex gap-2 pt-4">
              <Button onClick={handleAddProduct} className="flex-1">
                Adicionar Produto
              </Button>
              <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>
                Cancelar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Editar Produto</DialogTitle>
            <DialogDescription>
              Edite as informações do produto
            </DialogDescription>
          </DialogHeader>
          {renderProductForm(editProduct, setEditProduct, true)}
          <div className="flex gap-2 pt-4">
            <Button onClick={handleEditProduct} className="flex-1">
              Salvar Alterações
            </Button>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancelar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Products List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map((product) => (
          <Card key={product.id} className="overflow-hidden">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base">{product.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary">{product.category}</Badge>
                    <Badge variant={product.available ? "default" : "destructive"}>
                      {product.available ? "Disponível" : "Indisponível"}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground line-clamp-2">{product.description}</p>
              
              <div className="text-sm space-y-1">
                {product.special_pricing ? (
                  <div>
                    <strong>Preço por range de pessoas</strong>
                    {product.special_price && Array.isArray(product.special_price) && (
                      <div className="text-xs text-muted-foreground">
                        {product.special_price.map((range: PriceRange, i: number) => (
                          <div key={i}>
                            {range.minGuests}-{range.maxGuests} pessoas: R$ {range.pricePerPerson}/pessoa
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div><strong>Preço:</strong> R$ {product.price?.toFixed(2) || '0.00'}</div>
                )}
                
                {product.tempo_evento && (
                  <div><strong>Duração:</strong> {product.tempo_evento}h</div>
                )}
                
                {product.price_additional_hour && (
                  <div><strong>Hora adicional:</strong> {product.price_additional_hour}</div>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(product)}
                  className="flex-1"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Editar
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                      <AlertDialogDescription>
                        Tem certeza que deseja remover este produto? Esta ação não pode ser desfeita.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDeleteProduct(product.id)}>
                        Confirmar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center text-muted-foreground py-8">
          <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nenhum produto cadastrado</p>
          <p className="text-sm">Clique em "Adicionar Produto" para começar</p>
        </div>
      )}
    </div>
  );
};

export default SupplierProductManager;