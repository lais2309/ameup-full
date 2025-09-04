import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, TreePine, Palette, Ruler, Package } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { DeleteConfirmationDialog } from '@/components/ui/delete-confirmation-dialog';
import { ImageCarousel } from '@/components/ui/image-carousel';
import { getAllImageUrls } from '@/components/event-simulator/utils/imageUtils';

interface DecorationProduct {
  id: string;
  product: string;
  sub_product?: string;
  color?: string;
  material?: string;
  size?: string;
  units?: string;
  units_stock?: number;
  price?: number;
  product_code: string;
  seller?: string;
  image_url?: string;
  supplier_id?: string;
}

interface DecorationProductManagerProps {
  supplierId: string;
  supplierName: string;
  onRefresh: () => void;
}

const DecorationProductManager = ({ supplierId, supplierName, onRefresh }: DecorationProductManagerProps) => {
  const [products, setProducts] = useState<DecorationProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<DecorationProduct | null>(null);
  const [productToDelete, setProductToDelete] = useState<DecorationProduct | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const [newProduct, setNewProduct] = useState<Partial<DecorationProduct>>({
    product: '',
    sub_product: '',
    color: '',
    material: '',
    size: '',
    units: '',
    units_stock: 0,
    price: 0,
    product_code: '',
    seller: 'AmeUp',
    image_url: '',
    supplier_id: supplierId
  });

  const [editProduct, setEditProduct] = useState<Partial<DecorationProduct>>({});

  useEffect(() => {
    fetchProducts();
  }, [supplierId]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('decoration_products')
        .select('*')
        .eq('supplier_id', supplierId)
        .order('product');

      if (error) throw error;
      
      setProducts((data || []) as DecorationProduct[]);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar produtos de decoração",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const generateProductCode = () => {
    return 'DEC_' + Date.now().toString(36).toUpperCase();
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
        product_code: newProduct.product_code || generateProductCode(),
        supplier_id: supplierId
      };

      const { error } = await supabase
        .from('decoration_products')
        .insert([productData]);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Produto de decoração adicionado com sucesso"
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
        .from('decoration_products')
        .update(editProduct)
        .eq('id', selectedProduct.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Produto de decoração atualizado com sucesso"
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
        .from('decoration_products')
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

  const openDeleteModal = (product: DecorationProduct) => {
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  const openEditModal = (product: DecorationProduct) => {
    setSelectedProduct(product);
    setEditProduct(product);
    setIsEditModalOpen(true);
  };

  const resetNewProduct = () => {
    setNewProduct({
      product: '',
      sub_product: '',
      color: '',
      material: '',
      size: '',
      units: '',
      units_stock: 0,
      price: 0,
      product_code: '',
      seller: 'AmeUp',
      image_url: '',
      supplier_id: supplierId
    });
  };

  const decorationProducts = ['Balões', 'Painéis', 'Toalhas', 'Centros de Mesa', 'Arranjos', 'Velas', 'Fitas'];
  const commonMaterials = ['Látex', 'Metalizado', 'Papel', 'Tecido', 'Acrílico', 'Madeira', 'Vidro'];
  const commonColors = ['Dourado', 'Prata', 'Rosa', 'Azul', 'Verde', 'Vermelho', 'Branco', 'Preto', 'Multicolor'];
  const commonSizes = ['P', 'M', 'G', 'GG', '10cm', '20cm', '30cm', '50cm', '1m', '1,5m', '2m'];

  const renderProductForm = (product: Partial<DecorationProduct>, setProduct: Function) => (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Produto *</Label>
          <Select value={product.product || ''} onValueChange={(value) => setProduct({ ...product, product: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o produto" />
            </SelectTrigger>
            <SelectContent>
              {decorationProducts.map((prod) => (
                <SelectItem key={prod} value={prod}>{prod}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Sub-produto</Label>
          <Input
            value={product.sub_product || ''}
            onChange={(e) => setProduct({ ...product, sub_product: e.target.value })}
            placeholder="Ex: Temático, Simples, Luxo"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Código do Produto</Label>
          <Input
            value={product.product_code || ''}
            onChange={(e) => setProduct({ ...product, product_code: e.target.value })}
            placeholder="Código interno"
          />
        </div>
        <div>
          <Label>Preço (R$) *</Label>
          <Input
            type="number"
            value={product.price || 0}
            onChange={(e) => setProduct({ ...product, price: parseFloat(e.target.value) })}
            placeholder="Preço do item"
            step="0.01"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label>Cor</Label>
          <Select value={product.color || ''} onValueChange={(value) => setProduct({ ...product, color: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a cor" />
            </SelectTrigger>
            <SelectContent>
              {commonColors.map((color) => (
                <SelectItem key={color} value={color}>{color}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Material</Label>
          <Select value={product.material || ''} onValueChange={(value) => setProduct({ ...product, material: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o material" />
            </SelectTrigger>
            <SelectContent>
              {commonMaterials.map((material) => (
                <SelectItem key={material} value={material}>{material}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Tamanho</Label>
          <Select value={product.size || ''} onValueChange={(value) => setProduct({ ...product, size: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o tamanho" />
            </SelectTrigger>
            <SelectContent>
              {commonSizes.map((size) => (
                <SelectItem key={size} value={size}>{size}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Unidades</Label>
          <Input
            value={product.units || ''}
            onChange={(e) => setProduct({ ...product, units: e.target.value })}
            placeholder="Ex: Pacote c/ 10, Unidade"
          />
        </div>
        <div>
          <Label>Estoque</Label>
          <Input
            type="number"
            value={product.units_stock || 0}
            onChange={(e) => setProduct({ ...product, units_stock: parseInt(e.target.value) })}
            placeholder="Quantidade em estoque"
          />
        </div>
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
              alt={product.product || 'Decoração'}
              className="h-32"
            />
          </div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm text-muted-foreground">Carregando produtos de decoração...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Produtos de Decoração</h3>
          <p className="text-sm text-muted-foreground">
            Gerencie itens de decoração por tipo, cor, material e dimensões
          </p>
        </div>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetNewProduct}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Produto
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Adicionar Produto de Decoração</DialogTitle>
              <DialogDescription>
                Cadastre um novo produto de decoração para {supplierName}
              </DialogDescription>
            </DialogHeader>
            {renderProductForm(newProduct, setNewProduct)}
            <Button onClick={handleAddProduct} className="w-full mt-4">
              Adicionar Produto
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
                    <Badge variant="secondary">Decoração</Badge>
                    {product.sub_product && (
                      <Badge variant="outline">{product.sub_product}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {product.color && (
                    <div className="flex items-center gap-1">
                      <Palette className="h-4 w-4 text-muted-foreground" />
                      <span>{product.color}</span>
                    </div>
                  )}
                  {product.size && (
                    <div className="flex items-center gap-1">
                      <Ruler className="h-4 w-4 text-muted-foreground" />
                      <span>{product.size}</span>
                    </div>
                  )}
                  {product.material && (
                    <div className="flex items-center gap-1">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span>{product.material}</span>
                    </div>
                  )}
                  {product.units && (
                    <div className="text-muted-foreground">
                      {product.units}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="font-semibold text-primary">
                    R$ {product.price?.toFixed(2) || '0.00'}
                  </div>
                  {product.units_stock !== undefined && (
                    <div className="text-sm text-muted-foreground">
                      Estoque: {product.units_stock}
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
            <TreePine className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum produto de decoração cadastrado</p>
            <p className="text-sm">Adicione o primeiro produto para começar</p>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Produto de Decoração</DialogTitle>
            <DialogDescription>
              Edite as informações do produto de decoração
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
        title="Excluir Produto de Decoração"
        itemName={`o produto "${productToDelete?.product}"`}
        isLoading={isDeleting}
      />
    </div>
  );
};

export default DecorationProductManager;