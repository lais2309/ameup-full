import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Edit, Trash2, Plus, Cake, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '../ImageUpload';
import CakeFillingForm from './CakeFillingForm';
import CakeSizeForm from './CakeSizeForm';

interface CakeProductManagerProps {
  supplierId: string;
  supplierName: string;
  onRefresh: () => void;
}

interface CakeFlavor {
  id: string;
  name: string;
  additional_price: number;
  is_premium: boolean;
  available: boolean;
  order_index: number;
}

interface CakeFilling {
  id: string;
  name: string;
  filling_type: string;
  additional_price: number;
  available: boolean;
  order_index: number;
}

interface CakeDecoration {
  id: string;
  name: string;
  additional_price: number;
  is_special: boolean;
  available: boolean;
  order_index: number;
  number_colors?: number;
  Image_url?: string;
}

interface CakeSize {
  id: string;
  name: string;
  subtitle?: string;
  serves?: string;
  weight_kg?: number;
  base_price: number;
  order_index: number;
}

const CakeProductManager = ({ supplierId, supplierName, onRefresh }: CakeProductManagerProps) => {
  const [flavors, setFlavors] = useState<CakeFlavor[]>([]);
  const [fillings, setFillings] = useState<CakeFilling[]>([]);
  const [decorations, setDecorations] = useState<CakeDecoration[]>([]);
  const [sizes, setSizes] = useState<CakeSize[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddFlavorOpen, setIsAddFlavorOpen] = useState(false);
  const [isAddFillingOpen, setIsAddFillingOpen] = useState(false);
  const [isAddDecorationOpen, setIsAddDecorationOpen] = useState(false);
  const [isAddSizeOpen, setIsAddSizeOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchAllProducts();
  }, [supplierId]);

  const fetchAllProducts = async () => {
    try {
      setLoading(true);
      
      const [flavorsData, fillingsData, decorationsData, sizesData] = await Promise.all([
        supabase.from('cake_flavors').select('*').eq('supplier_id', supplierId).order('order_index'),
        supabase.from('cake_fillings').select('*').eq('supplier_id', supplierId).order('order_index'),
        supabase.from('cake_decorations').select('*').eq('supplier_id', supplierId).order('order_index'),
        supabase.from('cake_sizes').select('*').eq('supplier_id', supplierId).order('order_index')
      ]);

      setFlavors(flavorsData.data || []);
      setFillings(fillingsData.data || []);
      setDecorations(decorationsData.data || []);
      setSizes(sizesData.data || []);
    } catch (error) {
      console.error('Error fetching cake products:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar produtos de bolo",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddFlavor = async (flavorData: Partial<CakeFlavor>) => {
    try {
      const { error } = await supabase
        .from('cake_flavors')
        .insert({
          name: flavorData.name || '',
          additional_price: flavorData.additional_price || 0,
          is_premium: flavorData.is_premium || false,
          available: flavorData.available !== undefined ? flavorData.available : true,
          supplier_id: supplierId,
          order_index: flavors.length
        });

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Sabor adicionado com sucesso"
      });

      setIsAddFlavorOpen(false);
      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error adding flavor:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar sabor",
        variant: "destructive"
      });
    }
  };

  const handleDeleteFlavor = async (flavorId: string) => {
    try {
      const { error } = await supabase
        .from('cake_flavors')
        .delete()
        .eq('id', flavorId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Sabor removido com sucesso"
      });

      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error deleting flavor:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover sabor",
        variant: "destructive"
      });
    }
  };

  const handleDeleteFilling = async (fillingId: string) => {
    try {
      const { error } = await supabase
        .from('cake_fillings')
        .delete()
        .eq('id', fillingId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Recheio removido com sucesso"
      });

      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error deleting filling:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover recheio",
        variant: "destructive"
      });
    }
  };

  const handleAddDecoration = async (decorationData: Partial<CakeDecoration>) => {
    try {
      const { error } = await supabase
        .from('cake_decorations')
        .insert({
          name: decorationData.name || '',
          additional_price: decorationData.additional_price || 0,
          is_special: decorationData.is_special || false,
          available: decorationData.available !== undefined ? decorationData.available : true,
          number_colors: decorationData.number_colors || 0,
          Image_url: decorationData.Image_url || null,
          supplier_id: supplierId,
          order_index: decorations.length
        });

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Decoração adicionada com sucesso"
      });

      setIsAddDecorationOpen(false);
      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error adding decoration:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar decoração",
        variant: "destructive"
      });
    }
  };

  const handleUpdateDecorationImage = async (decorationId: string, imageUrl: string) => {
    try {
      const { error } = await supabase
        .from('cake_decorations')
        .update({ Image_url: imageUrl })
        .eq('id', decorationId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Imagem da decoração atualizada"
      });

      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error updating decoration image:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar imagem da decoração",
        variant: "destructive"
      });
    }
  };

  const handleRemoveDecorationImage = async (decorationId: string) => {
    try {
      const { error } = await supabase
        .from('cake_decorations')
        .update({ Image_url: null })
        .eq('id', decorationId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Imagem da decoração removida"
      });

      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error removing decoration image:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover imagem da decoração",
        variant: "destructive"
      });
    }
  };

  const handleDeleteDecoration = async (decorationId: string) => {
    try {
      const { error } = await supabase
        .from('cake_decorations')
        .delete()
        .eq('id', decorationId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Decoração removida com sucesso"
      });

      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error deleting decoration:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover decoração",
        variant: "destructive"
      });
    }
  };

  const handleAddFilling = async (fillingData: Partial<CakeFilling>) => {
    try {
      const { error } = await supabase
        .from('cake_fillings')
        .insert({
          name: fillingData.name || '',
          filling_type: fillingData.filling_type || '',
          additional_price: fillingData.additional_price || 0,
          available: fillingData.available !== undefined ? fillingData.available : true,
          supplier_id: supplierId,
          order_index: fillings.length
        });

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Recheio adicionado com sucesso"
      });

      setIsAddFillingOpen(false);
      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error adding filling:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar recheio",
        variant: "destructive"
      });
    }
  };

  const handleAddSize = async (sizeData: Partial<CakeSize>) => {
    try {
      const { error } = await supabase
        .from('cake_sizes')
        .insert({
          id: `cake_size_${Date.now()}`,
          name: sizeData.name || '',
          subtitle: sizeData.subtitle || null,
          serves: sizeData.serves || null,
          weight_kg: sizeData.weight_kg || null,
          base_price: sizeData.base_price || 0,
          supplier_id: supplierId,
          order_index: sizes.length
        });

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Tamanho adicionado com sucesso"
      });

      setIsAddSizeOpen(false);
      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error adding size:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar tamanho",
        variant: "destructive"
      });
    }
  };

  const handleDeleteSize = async (sizeId: string) => {
    try {
      const { error } = await supabase
        .from('cake_sizes')
        .delete()
        .eq('id', sizeId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Tamanho removido com sucesso"
      });

      fetchAllProducts();
      onRefresh();
    } catch (error) {
      console.error('Error deleting size:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover tamanho",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return <div className="text-center">Carregando produtos de bolo...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Cake className="h-5 w-5" />
            Produtos de Bolo - {supplierName}
          </h3>
          <p className="text-sm text-muted-foreground">
            Gerencie sabores, recheios, decorações e tamanhos de bolos
          </p>
        </div>
      </div>

      <Tabs defaultValue="flavors" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="flavors">
            Sabores ({flavors.length})
          </TabsTrigger>
          <TabsTrigger value="fillings">
            Recheios ({fillings.length})
          </TabsTrigger>
          <TabsTrigger value="decorations">
            Decorações ({decorations.length})
          </TabsTrigger>
          <TabsTrigger value="sizes">
            Tamanhos ({sizes.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="flavors" className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-md font-medium">Sabores Disponíveis</h4>
            <Dialog open={isAddFlavorOpen} onOpenChange={setIsAddFlavorOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Sabor
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Novo Sabor</DialogTitle>
                  <DialogDescription>
                    Adicione um novo sabor de bolo
                  </DialogDescription>
                </DialogHeader>
                <FlavorForm onSubmit={handleAddFlavor} />
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {flavors.map((flavor) => (
              <Card key={flavor.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-sm">{flavor.name}</CardTitle>
                    <div className="flex gap-1 items-center">
                      {flavor.is_premium && (
                        <Badge variant="secondary" className="text-xs">Premium</Badge>
                      )}
                      {!flavor.available && (
                        <Badge variant="destructive" className="text-xs">Indisponível</Badge>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="outline" className="h-6 w-6 p-0 text-red-600">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja excluir o sabor "{flavor.name}"?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteFlavor(flavor.id)} className="bg-red-600 hover:bg-red-700">
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground">
                    Preço adicional: R$ {flavor.additional_price.toFixed(2)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {flavors.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              Nenhum sabor cadastrado ainda
            </div>
          )}
        </TabsContent>

        <TabsContent value="fillings" className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-md font-medium">Recheios Disponíveis</h4>
            <Dialog open={isAddFillingOpen} onOpenChange={setIsAddFillingOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Recheio
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Novo Recheio</DialogTitle>
                  <DialogDescription>
                    Adicione um novo recheio de bolo
                  </DialogDescription>
                </DialogHeader>
                <CakeFillingForm onSubmit={handleAddFilling} />
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fillings.map((filling) => (
              <Card key={filling.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-sm">{filling.name}</CardTitle>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline" className="h-6 w-6 p-0 text-red-600">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                          <AlertDialogDescription>
                            Tem certeza que deseja excluir o recheio "{filling.name}"?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteFilling(filling.id)} className="bg-red-600 hover:bg-red-700">
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <div>Tipo: {filling.filling_type}</div>
                    <div>Preço adicional: R$ {filling.additional_price.toFixed(2)}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {fillings.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              Nenhum recheio cadastrado ainda
            </div>
          )}
        </TabsContent>

        <TabsContent value="decorations" className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-md font-medium">Decorações Disponíveis</h4>
            <Dialog open={isAddDecorationOpen} onOpenChange={setIsAddDecorationOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Decoração
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Nova Decoração</DialogTitle>
                  <DialogDescription>
                    Adicione uma nova decoração de bolo
                  </DialogDescription>
                </DialogHeader>
                <DecorationForm onSubmit={handleAddDecoration} />
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {decorations.map((decoration) => (
              <Card key={decoration.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-sm">{decoration.name}</CardTitle>
                    <div className="flex gap-1 items-center">
                      {decoration.is_special && (
                        <Badge variant="secondary" className="text-xs">Especial</Badge>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="outline" className="h-6 w-6 p-0 text-red-600">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja excluir a decoração "{decoration.name}"?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteDecoration(decoration.id)} className="bg-red-600 hover:bg-red-700">
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1 text-sm text-muted-foreground">
                    {decoration.number_colors && (
                      <div>Cores: {decoration.number_colors}</div>
                    )}
                    <div>Preço adicional: R$ {decoration.additional_price.toFixed(2)}</div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">Imagem da Decoração</Label>
                    <ImageUpload
                      currentImageUrl={decoration.Image_url || undefined}
                      onImageUploaded={(imageUrl) => handleUpdateDecorationImage(decoration.id, imageUrl)}
                      onImageRemoved={() => handleRemoveDecorationImage(decoration.id)}
                      bucketName="cake-decorations"
                      folder="decorations"
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {decorations.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              Nenhuma decoração cadastrada ainda
            </div>
          )}
        </TabsContent>

        <TabsContent value="sizes" className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-md font-medium">Tamanhos Disponíveis</h4>
            <Dialog open={isAddSizeOpen} onOpenChange={setIsAddSizeOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Tamanho
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Novo Tamanho</DialogTitle>
                  <DialogDescription>
                    Adicione um novo tamanho de bolo
                  </DialogDescription>
                </DialogHeader>
                <CakeSizeForm onSubmit={handleAddSize} />
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sizes.map((size) => (
              <Card key={size.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-sm">{size.name}</CardTitle>
                      {size.subtitle && (
                        <p className="text-xs text-muted-foreground">{size.subtitle}</p>
                      )}
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline" className="h-6 w-6 p-0 text-red-600">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                          <AlertDialogDescription>
                            Tem certeza que deseja excluir o tamanho "{size.name}"?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteSize(size.id)} className="bg-red-600 hover:bg-red-700">
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    {size.serves && <div>Serve: {size.serves}</div>}
                    {size.weight_kg && <div>Peso: {size.weight_kg}kg</div>}
                    <div className="font-medium">Preço base: R$ {size.base_price.toFixed(2)}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {sizes.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              Nenhum tamanho cadastrado ainda
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Formulário para adicionar sabor
const FlavorForm = ({ onSubmit }: { onSubmit: (data: Partial<CakeFlavor>) => void }) => {
  const [formData, setFormData] = useState({
    name: '',
    additional_price: 0,
    is_premium: false,
    available: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Nome do Sabor</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="price">Preço Adicional (R$)</Label>
        <Input
          id="price"
          type="number"
          step="0.01"
          value={formData.additional_price}
          onChange={(e) => setFormData({ ...formData, additional_price: parseFloat(e.target.value) || 0 })}
        />
      </div>
      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="premium"
          checked={formData.is_premium}
          onChange={(e) => setFormData({ ...formData, is_premium: e.target.checked })}
        />
        <Label htmlFor="premium">Sabor Premium</Label>
      </div>
      <Button type="submit" className="w-full">
        Adicionar Sabor
      </Button>
    </form>
  );
};

// Formulário para adicionar decoração
const DecorationForm = ({ onSubmit }: { onSubmit: (data: Partial<CakeDecoration>) => void }) => {
  const [formData, setFormData] = useState({
    name: '',
    additional_price: 0,
    is_special: false,
    available: true,
    number_colors: 0,
    Image_url: null as string | null
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Nome da Decoração</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="price">Preço Adicional (R$)</Label>
        <Input
          id="price"
          type="number"
          step="0.01"
          value={formData.additional_price}
          onChange={(e) => setFormData({ ...formData, additional_price: parseFloat(e.target.value) || 0 })}
        />
      </div>
      <div>
        <Label htmlFor="colors">Número de Cores</Label>
        <Input
          id="colors"
          type="number"
          value={formData.number_colors}
          onChange={(e) => setFormData({ ...formData, number_colors: parseInt(e.target.value) || 0 })}
        />
      </div>
      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="special"
          checked={formData.is_special}
          onChange={(e) => setFormData({ ...formData, is_special: e.target.checked })}
        />
        <Label htmlFor="special">Decoração Especial</Label>
      </div>
      <div className="space-y-2">
        <Label>Imagem da Decoração</Label>
        <ImageUpload
          currentImageUrl={formData.Image_url || undefined}
          onImageUploaded={(imageUrl) => setFormData({ ...formData, Image_url: imageUrl })}
          onImageRemoved={() => setFormData({ ...formData, Image_url: null })}
          bucketName="cake-decorations"
          folder="decorations"
        />
      </div>
      <Button type="submit" className="w-full">
        Adicionar Decoração
      </Button>
    </form>
  );
};

export default CakeProductManager;
