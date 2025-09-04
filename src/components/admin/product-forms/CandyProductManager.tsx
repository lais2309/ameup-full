import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, Cake, Package } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { DeleteConfirmationDialog } from '@/components/ui/delete-confirmation-dialog';
import ImageUpload from '../ImageUpload';

interface CandyProduct {
  id: number;
  product?: string;
  sub_product?: string;
  size?: string;
  minimum_quantity?: number;
  price?: number;
  seller?: string;
  supplier_id?: string;
  image_url?: string;
}

interface CandyProductManagerProps {
  supplierId: string;
  supplierName: string;
  onRefresh: () => void;
}

const CandyProductManager = ({ supplierId, supplierName, onRefresh }: CandyProductManagerProps) => {
  const [products, setProducts] = useState<CandyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CandyProduct | null>(null);
  const [productToDelete, setProductToDelete] = useState<CandyProduct | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const [newProduct, setNewProduct] = useState<Partial<CandyProduct>>({
    product: '',
    sub_product: '',
    size: '',
    minimum_quantity: 1,
    price: 0,
    seller: 'AmeUp',
    supplier_id: supplierId,
    image_url: ''
  });

  const [editProduct, setEditProduct] = useState<Partial<CandyProduct>>({});

  useEffect(() => {
    fetchProducts();
  }, [supplierId]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('candy_products')
        .select('*')
        .eq('supplier_id', supplierId)
        .order('product');

      if (error) throw error;
      
      setProducts((data || []) as CandyProduct[]);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar produtos de doces",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async () => {
    try {
      if (!newProduct.product?.trim() || !newProduct.price) {
        toast({
          title: "Erro",
          description: "Preencha pelo menos o nome do produto e o preço",
          variant: "destructive"
        });
        return;
      }

      const productData = {
        ...newProduct,
        product: newProduct.product.trim(),
        supplier_id: supplierId
      };

      const { error } = await supabase
        .from('candy_products')
        .insert([productData]);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Produto de doces adicionado com sucesso"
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
      if (!editProduct.product?.trim() || !editProduct.price) {
        toast({
          title: "Erro",
          description: "Preencha pelo menos o nome do produto e o preço",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('candy_products')
        .update(editProduct)
        .eq('id', selectedProduct.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Produto de doces atualizado com sucesso"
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
        .from('candy_products')
        .delete()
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

  const openDeleteModal = (product: CandyProduct) => {
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  const openEditModal = (product: CandyProduct) => {
    setSelectedProduct(product);
    setEditProduct(product);
    setIsEditModalOpen(true);
  };

  const resetNewProduct = () => {
    setNewProduct({
      product: '',
      sub_product: '',
      size: '',
      minimum_quantity: 1,
      price: 0,
      seller: 'AmeUp',
      supplier_id: supplierId,
      image_url: ''
    });
  };

  const candyProducts = ['Brigadeiro', 'Beijinho', 'Cajuzinho', 'Trufa', 'Bombom', 'Doce de Leite', 'Pudim', 'Quindim'];
  const candySubProducts = ['Gourmet', 'Tradicional', 'Diet', 'Vegano', 'Recheado', 'Coberto'];
  const candySizes = ['Pequeno', 'Médio', 'Grande', '100g', '200g', '500g', '1kg'];

  const renderProductForm = (product: Partial<CandyProduct>, setProduct: Function) => (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Produto *</Label>
          <Select value={product.product || ''} onValueChange={(value) => setProduct({ ...product, product: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o doce" />
            </SelectTrigger>
            <SelectContent>
              {candyProducts.map((candy) => (
                <SelectItem key={candy} value={candy}>{candy}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Sub-produto</Label>
          <Select value={product.sub_product || ''} onValueChange={(value) => setProduct({ ...product, sub_product: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o tipo" />
            </SelectTrigger>
            <SelectContent>
              {candySubProducts.map((subProduct) => (
                <SelectItem key={subProduct} value={subProduct}>{subProduct}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Tamanho/Peso</Label>
          <Select value={product.size || ''} onValueChange={(value) => setProduct({ ...product, size: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o tamanho" />
            </SelectTrigger>
            <SelectContent>
              {candySizes.map((size) => (
                <SelectItem key={size} value={size}>{size}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Quantidade Mínima</Label>
          <Input
            type="number"
            value={product.minimum_quantity || 1}
            onChange={(e) => setProduct({ ...product, minimum_quantity: parseInt(e.target.value) })}
            placeholder="Quantidade mínima para pedido"
            min={1}
          />
        </div>
      </div>

      <div>
        <Label>Preço (R$) *</Label>
        <Input
          type="number"
          value={product.price || 0}
          onChange={(e) => setProduct({ ...product, price: parseFloat(e.target.value) })}
          placeholder="Preço por unidade"
          step="0.01"
        />
      </div>

      <ImageUpload
        currentImageUrl={product.image_url}
        onImageUploaded={(imageUrl) => setProduct({ ...product, image_url: imageUrl })}
        onImageRemoved={() => setProduct({ ...product, image_url: '' })}
        bucketName="candy-products"
        folder="products"
      />
    </div>
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm text-muted-foreground">Carregando produtos de doces...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Produtos de Doces</h3>
          <p className="text-sm text-muted-foreground">
            Gerencie produtos de confeitaria e doces personalizados
          </p>
        </div>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetNewProduct}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Doce
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Adicionar Produto de Doces</DialogTitle>
              <DialogDescription>
                Cadastre um novo produto de doces para {supplierName}
              </DialogDescription>
            </DialogHeader>
            {renderProductForm(newProduct, setNewProduct)}
            <Button onClick={handleAddProduct} className="w-full mt-4">
              Adicionar Doce
            </Button>
          </DialogContent>
        </Dialog>
      </div>

      {/* Products List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((product) => (
          <Card key={product.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{product.product}</CardTitle>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary">Doces</Badge>
                    {product.sub_product && (
                      <Badge variant="outline">{product.sub_product}</Badge>
                    )}
                  </div>
                </div>
                {product.image_url && (
                  <img 
                    src={product.image_url} 
                    alt={product.product} 
                    className="w-12 h-12 rounded object-cover"
                  />
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2 text-sm">
                  {product.size && (
                    <div className="flex items-center gap-1">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span>{product.size}</span>
                    </div>
                  )}
                  {product.minimum_quantity && (
                    <div className="text-muted-foreground">
                      Qtd. mínima: {product.minimum_quantity}
                    </div>
                  )}
                </div>

                <div className="font-semibold text-primary">
                  R$ {product.price?.toFixed(2) || '0.00'}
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
            <Cake className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum produto de doces cadastrado</p>
            <p className="text-sm">Adicione o primeiro doce para começar</p>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Produto de Doces</DialogTitle>
            <DialogDescription>
              Edite as informações do produto de doces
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
        title="Excluir Produto de Doces"
        itemName={`o doce "${productToDelete?.product}"`}
        isLoading={isDeleting}
      />
    </div>
  );
};

export default CandyProductManager;
