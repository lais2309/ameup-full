import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Edit, Package, Mail, Power, Trash2, Star, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { parseServiceTypes, getCategoryIcon, getCategoryColor, getCategoryName } from '@/utils/supplierUtils';

interface Supplier {
  id: string;
  name: string;
  contact_email: string;
  contact_phone?: string;
  description?: string;
  service_type: string;
  featured: boolean;
  logo_url?: string;
  product_count: number;
  is_active: boolean;
  category_counts?: { [key: string]: number };
}

interface SupplierCategoryCardProps {
  supplier: Supplier;
  currentCategory?: string;
  onManageProducts: (supplier: Supplier, categoryId?: string) => void;
  onRefresh: () => void;
}

const SupplierCategoryCard = ({ supplier, currentCategory, onManageProducts, onRefresh }: SupplierCategoryCardProps) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [confirmationName, setConfirmationName] = useState('');
  const { toast } = useToast();

  const [editSupplier, setEditSupplier] = useState({
    name: supplier.name,
    contact_email: supplier.contact_email,
    contact_phone: supplier.contact_phone || '',
    description: supplier.description || '',
    service_type: supplier.service_type,
    featured: supplier.featured,
    logo_url: supplier.logo_url || ''
  });

  const serviceTypes = parseServiceTypes(supplier.service_type);
  const [selectedServiceTypes, setSelectedServiceTypes] = useState<string[]>(serviceTypes);

  const availableServiceTypes = [
    { id: 'buffet', name: 'Buffet' },
    { id: 'doces', name: 'Doces' },
    { id: 'decoracao', name: 'Decoração' },
    { id: 'descartaveis', name: 'Descartáveis' },
    { id: 'bolo', name: 'Bolos' }
  ];

  const handleEditSupplier = async () => {
    try {
      const updatedSupplier = {
        ...editSupplier,
        service_type: selectedServiceTypes.join(',')
      };
      
      const { error } = await supabase
        .from('suppliers')
        .update(updatedSupplier)
        .eq('id', supplier.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Fornecedor atualizado com sucesso"
      });

      setIsEditModalOpen(false);
      onRefresh();
    } catch (error) {
      console.error('Error updating supplier:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar fornecedor",
        variant: "destructive"
      });
    }
  };

  const toggleFeatured = async () => {
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ featured: !supplier.featured })
        .eq('id', supplier.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: `Fornecedor ${!supplier.featured ? 'destacado' : 'removido do destaque'}`
      });

      onRefresh();
    } catch (error) {
      console.error('Error updating supplier:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar fornecedor",
        variant: "destructive"
      });
    }
  };

  const toggleSupplierStatus = async () => {
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ is_active: !supplier.is_active })
        .eq('id', supplier.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: `Fornecedor ${!supplier.is_active ? 'ativado' : 'desativado'} com sucesso`
      });

      onRefresh();
    } catch (error) {
      console.error('Error updating supplier status:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar status do fornecedor",
        variant: "destructive"
      });
    }
  };

  const deleteSupplier = async () => {
    try {
      // Soft delete products first
      const { error: productsError } = await supabase
        .from('suppliers_product')
        .update({ is_active: false })
        .eq('supplier_id', supplier.id);

      if (productsError) throw productsError;

      // Soft delete supplier
      const { error: supplierError } = await supabase
        .from('suppliers')
        .update({ 
          deleted_at: new Date().toISOString(),
          is_active: false 
        })
        .eq('id', supplier.id);

      if (supplierError) throw supplierError;

      toast({
        title: "Sucesso",
        description: "Fornecedor removido com sucesso"
      });

      setConfirmationName('');
      onRefresh();
    } catch (error) {
      console.error('Error deleting supplier:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover fornecedor",
        variant: "destructive"
      });
    }
  };

  return (
    <Card className={`overflow-hidden transition-all hover:shadow-lg ${!supplier.is_active ? 'opacity-60' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {serviceTypes.map((type, index) => (
                <div key={index} className="flex items-center gap-1">
                  <div className={`w-3 h-3 rounded-full ${getCategoryColor(type)}`} />
                  <span className="text-lg">{getCategoryIcon(type)}</span>
                  <Badge variant="secondary" className="text-xs">
                    {getCategoryName(type)}
                  </Badge>
                </div>
              ))}
              {supplier.featured && (
                <Badge className="text-xs bg-yellow-500">
                  <Star className="h-3 w-3 mr-1" />
                  Destaque
                </Badge>
              )}
              {!supplier.is_active && (
                <Badge variant="destructive" className="text-xs">
                  Inativo
                </Badge>
              )}
            </div>
            <CardTitle className="text-lg line-clamp-2">{supplier.name}</CardTitle>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span className="truncate">{supplier.contact_email}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Package className="h-4 w-4" />
            {currentCategory && currentCategory !== 'all' ? (
              <span>{supplier.category_counts?.[currentCategory] || 0} produtos de {getCategoryName(currentCategory)}</span>
            ) : (
              <span>{supplier.product_count} produtos total</span>
            )}
          </div>
        </div>

        {supplier.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {supplier.description}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onManageProducts(supplier, currentCategory)}
            className="flex-1"
          >
            <Package className="h-4 w-4 mr-2" />
            {currentCategory && currentCategory !== 'all' ? `Produtos ${getCategoryName(currentCategory)}` : 'Produtos'}
          </Button>
          
          <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                <Edit className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Editar Fornecedor</DialogTitle>
                <DialogDescription>
                  Edite as informações do fornecedor
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Nome</Label>
                  <Input
                    value={editSupplier.name}
                    onChange={(e) => setEditSupplier({ ...editSupplier, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={editSupplier.contact_email}
                    onChange={(e) => setEditSupplier({ ...editSupplier, contact_email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Telefone</Label>
                  <Input
                    value={editSupplier.contact_phone}
                    onChange={(e) => setEditSupplier({ ...editSupplier, contact_phone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Tipos de Serviço</Label>
                  <div className="space-y-2 mt-2">
                    {availableServiceTypes.map((type) => (
                      <div key={type.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={type.id}
                          checked={selectedServiceTypes.includes(type.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedServiceTypes([...selectedServiceTypes, type.id]);
                            } else {
                              setSelectedServiceTypes(selectedServiceTypes.filter(t => t !== type.id));
                            }
                          }}
                        />
                        <Label htmlFor={type.id} className="text-sm">
                          {type.name}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Descrição</Label>
                  <Textarea
                    value={editSupplier.description}
                    onChange={(e) => setEditSupplier({ ...editSupplier, description: e.target.value })}
                  />
                </div>
                <div>
                  <Label>URL do Logo</Label>
                  <Input
                    value={editSupplier.logo_url}
                    onChange={(e) => setEditSupplier({ ...editSupplier, logo_url: e.target.value })}
                  />
                </div>
                <Button onClick={handleEditSupplier} className="w-full">
                  Salvar Alterações
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            size="sm"
            variant="outline"
            onClick={toggleFeatured}
            className={supplier.featured ? 'text-yellow-600' : ''}
          >
            <Star className="h-4 w-4" />
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={toggleSupplierStatus}
            className={supplier.is_active ? 'text-red-600' : 'text-green-600'}
          >
            <Power className="h-4 w-4" />
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="outline" className="text-red-600">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação irá excluir permanentemente o fornecedor "{supplier.name}" e todos os seus produtos. 
                  Digite o nome do fornecedor para confirmar:
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Input
                value={confirmationName}
                onChange={(e) => setConfirmationName(e.target.value)}
                placeholder={`Digite "${supplier.name}" para confirmar`}
              />
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setConfirmationName('')}>
                  Cancelar
                </AlertDialogCancel>
                <AlertDialogAction 
                  onClick={deleteSupplier}
                  disabled={confirmationName !== supplier.name}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Excluir Definitivamente
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
};

export default SupplierCategoryCard;