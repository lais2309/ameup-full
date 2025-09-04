import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Edit, Trash2, Clock, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import PriceRangeManager from '../PriceRangeManager';
import { useAuditableOperations } from '@/hooks/useAuditableOperations';
import { DeleteConfirmationDialog } from '@/components/ui/delete-confirmation-dialog';
import { ImageCarousel } from '@/components/ui/image-carousel';
import { getAllImageUrls } from '@/components/event-simulator/utils/imageUtils';

interface BuffetProduct {
  id: string;
  name: string;
  description: string;
  category: string;
  price?: number;
  pricing_type?: 'flat_rate' | 'range_based';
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

interface BuffetProductManagerProps {
  supplierId: string;
  supplierName: string;
  onRefresh: () => void;
}

const BuffetProductManager = ({ supplierId, supplierName, onRefresh }: BuffetProductManagerProps) => {
  const [products, setProducts] = useState<BuffetProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<BuffetProduct | null>(null);
  const [productToDelete, setProductToDelete] = useState<BuffetProduct | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const { auditableInsert, auditableUpdate } = useAuditableOperations();

  const [newProduct, setNewProduct] = useState<Partial<BuffetProduct>>({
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

  const [editProduct, setEditProduct] = useState<Partial<BuffetProduct>>({});
  const [priceRanges, setPriceRanges] = useState<PriceRange[]>([]);

  useEffect(() => {
    fetchProducts();
  }, [supplierId]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('suppliers_product')
        .select('*')
        .eq('supplier_id', supplierId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      
      setProducts((data || []) as BuffetProduct[]);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar produtos",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async () => {
    try {
      if (!newProduct.name?.trim() || !newProduct.description?.trim() || !newProduct.additional_item?.trim()) {
        toast({
          title: "Erro",
          description: "Preencha todos os campos obrigatórios",
          variant: "destructive"
        });
        return;
      }

      const productData = {
        name: newProduct.name.trim(),
        description: newProduct.description.trim(),
        category: 'buffet',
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

      const result = await auditableInsert('suppliers_product', productData, {
        action: 'create_buffet_product',
        supplier_id: supplierId
      });

      if (result.error) throw result.error;

      toast({
        title: "Sucesso",
        description: "Produto de buffet adicionado com sucesso"
      });

      setIsAddModalOpen(false);
      resetNewProduct();
      fetchProducts();
      onRefresh();
    } catch (error: any) {
      console.error('Error adding product:', error);
      toast({
        title: "Erro",
        description: `Erro ao adicionar produto: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const handleEditProduct = async () => {
    if (!selectedProduct) return;

    try {
      if (!editProduct.name?.trim() || !editProduct.description?.trim() || !editProduct.additional_item?.trim()) {
        toast({
          title: "Erro",
          description: "Preencha todos os campos obrigatórios",
          variant: "destructive"
        });
        return;
      }

      const productData = {
        name: editProduct.name?.trim(),
        description: editProduct.description?.trim(),
        category: 'buffet',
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
        action: 'update_buffet_product',
        supplier_id: supplierId
      });

      if (result.error) throw result.error;

      toast({
        title: "Sucesso",
        description: "Produto de buffet atualizado com sucesso"
      });

      setIsEditModalOpen(false);
      setSelectedProduct(null);
      fetchProducts();
      onRefresh();
    } catch (error: any) {
      console.error('Error updating product:', error);
      toast({
        title: "Erro",
        description: `Erro ao atualizar produto: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete) return;
    
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from('suppliers_product')
        .update({ is_active: false })
        .eq('id', productToDelete.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Produto removido com sucesso"
      });

      setIsDeleteModalOpen(false);
      setProductToDelete(null);
      fetchProducts();
      onRefresh();
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover produto",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const openDeleteModal = (product: BuffetProduct) => {
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  const openEditModal = (product: BuffetProduct) => {
    setSelectedProduct(product);
    setEditProduct(product);
    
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

  const renderProductForm = (product: Partial<BuffetProduct>, setProduct: Function) => (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Nome do Menu *</Label>
          <Input
            value={product.name || ''}
            onChange={(e) => setProduct({ ...product, name: e.target.value })}
            placeholder="Ex: Buffet Completo"
          />
        </div>
        <div>
          <Label>Tempo de Evento (horas)</Label>
          <div className="relative">
            <Clock className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              type="number"
              value={product.tempo_evento || 4}
              onChange={(e) => setProduct({ ...product, tempo_evento: parseInt(e.target.value) })}
              min={1}
              max={24}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      <div>
        <Label>Descrição Detalhada *</Label>
        <Textarea
          value={product.description || ''}
          onChange={(e) => setProduct({ ...product, description: e.target.value })}
          placeholder="Descreva todos os itens inclusos neste menu..."
          rows={3}
        />
      </div>

      <div>
        <Label>Itens Inclusos *</Label>
        <Textarea
          value={product.additional_item || ''}
          onChange={(e) => setProduct({ ...product, additional_item: e.target.value })}
          placeholder="Liste todos os itens inclusos no serviço..."
          rows={2}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Preço por Hora Adicional</Label>
          <Input
            value={product.price_additional_hour || ''}
            onChange={(e) => setProduct({ ...product, price_additional_hour: e.target.value })}
            placeholder="Ex: R$ 150,00"
          />
        </div>
        <div>
          <Label>URL da Imagem</Label>
          <Input
            value={product.image_url || ''}
            onChange={(e) => setProduct({ ...product, image_url: e.target.value })}
            placeholder="URL da imagem do produto"
          />
          {product.image_url && (
            <div className="mt-2">
              <ImageCarousel 
                images={getAllImageUrls(product.image_url)}
                alt={product.name || 'Buffet'}
                className="h-32"
              />
            </div>
          )}
        </div>
      </div>

      <div>
        <Label>Itens Necessários (Fornecidos pelo Cliente)</Label>
        <Textarea
          value={product.necessary_items || ''}
          onChange={(e) => setProduct({ ...product, necessary_items: e.target.value })}
          placeholder="Liste itens que o cliente deve providenciar..."
          rows={2}
        />
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          checked={product.special_pricing || false}
          onCheckedChange={(checked) => {
            setProduct({ ...product, special_pricing: checked, pricing_type: checked ? 'range_based' : 'flat_rate' });
            if (!checked) setPriceRanges([]);
          }}
        />
        <Label>Usar precificação por faixa de pessoas</Label>
      </div>

      {!product.special_pricing && (
        <div>
          <Label>Preço Base</Label>
          <Input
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

      <div className="flex items-center space-x-2">
        <Checkbox
          checked={product.available || false}
          onCheckedChange={(checked) => setProduct({ ...product, available: checked })}
        />
        <Label>Produto disponível</Label>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm text-muted-foreground">Carregando produtos de buffet...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Produtos de Buffet</h3>
          <p className="text-sm text-muted-foreground">
            Gerencie os menus de buffet com precificação personalizada
          </p>
        </div>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetNewProduct}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Menu
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Adicionar Novo Menu de Buffet</DialogTitle>
              <DialogDescription>
                Cadastre um novo menu de buffet para {supplierName}
              </DialogDescription>
            </DialogHeader>
            {renderProductForm(newProduct, setNewProduct)}
            <Button onClick={handleAddProduct} className="w-full mt-4">
              Adicionar Menu
            </Button>
          </DialogContent>
        </Dialog>
      </div>

      {/* Products List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map((product) => (
          <Card key={product.id} className={`${!product.available ? 'opacity-60' : ''}`}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{product.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary">Buffet</Badge>
                    {!product.available && (
                      <Badge variant="destructive">Indisponível</Badge>
                    )}
                    {product.special_pricing && (
                      <Badge variant="outline">
                        <Users className="h-3 w-3 mr-1" />
                        Por Pessoa
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-sm line-clamp-2">{product.description}</p>
                
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {product.tempo_evento}h
                  </div>
                  {product.special_pricing && product.min_guests_supported && product.max_guests_supported && (
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {product.min_guests_supported}-{product.max_guests_supported} pessoas
                    </div>
                  )}
                  {!product.special_pricing && product.price && (
                    <div className="font-semibold text-primary">
                      R$ {product.price.toFixed(2)}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(product)}
                    className="flex-1"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openDeleteModal(product)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-12">
          <div className="text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum menu de buffet cadastrado</p>
            <p className="text-sm">Adicione o primeiro menu para começar</p>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Menu de Buffet</DialogTitle>
            <DialogDescription>
              Edite as informações do menu de buffet
            </DialogDescription>
          </DialogHeader>
          {renderProductForm(editProduct, setEditProduct)}
          <Button onClick={handleEditProduct} className="w-full mt-4">
            Salvar Alterações
          </Button>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationDialog
        isOpen={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        onConfirm={handleDeleteProduct}
        title="Excluir Menu de Buffet"
        itemName={`o menu "${productToDelete?.name}"`}
        isLoading={isDeleting}
      />
    </div>
  );
};

export default BuffetProductManager;