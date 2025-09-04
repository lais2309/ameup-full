import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Users, Package, Mail, Package2, Eye, Power, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import SupplierProductManager from './SupplierProductManager';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useAuditableOperations } from '@/hooks/useAuditableOperations';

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
}

const SupplierManager = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isProductsModalOpen, setIsProductsModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmationName, setConfirmationName] = useState('');
  const { toast } = useToast();
  const { auditableSoftDelete } = useAuditableOperations();

  const [newSupplier, setNewSupplier] = useState({
    name: '',
    contact_email: '',
    contact_phone: '',
    description: '',
    service_type: 'buffet',
    featured: false,
    logo_url: ''
  });

  const [editSupplier, setEditSupplier] = useState({
    name: '',
    contact_email: '',
    contact_phone: '',
    description: '',
    service_type: 'buffet',
    featured: false,
    logo_url: ''
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      // Fetch suppliers with product count (only non-deleted suppliers)
      const { data: suppliersData } = await supabase
        .from('suppliers')
        .select('*')
        .is('deleted_at', null);

      if (suppliersData) {
        // Get product counts for each supplier
        const suppliersWithCounts = await Promise.all(
          suppliersData.map(async (supplier) => {
            const { count } = await supabase
              .from('suppliers_product')
              .select('*', { count: 'exact', head: true })
              .eq('supplier_id', supplier.id)
              .eq('is_active', true);
            
            return {
              ...supplier,
              product_count: count || 0
            };
          })
        );
        
        setSuppliers(suppliersWithCounts);
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar fornecedores",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddSupplier = async () => {
    try {
      const { error } = await supabase
        .from('suppliers')
        .insert([{
          ...newSupplier,
          user_id: null // Will be linked when supplier logs in
        }]);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Fornecedor adicionado com sucesso"
      });

      setIsAddModalOpen(false);
      setNewSupplier({
        name: '',
        contact_email: '',
        contact_phone: '',
        description: '',
        service_type: 'buffet',
        featured: false,
        logo_url: ''
      });
      fetchSuppliers();
    } catch (error) {
      console.error('Error adding supplier:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar fornecedor",
        variant: "destructive"
      });
    }
  };

  const toggleFeatured = async (supplierId: string, currentFeatured: boolean) => {
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ featured: !currentFeatured })
        .eq('id', supplierId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: `Fornecedor ${!currentFeatured ? 'destacado' : 'removido do destaque'}`
      });

      fetchSuppliers();
    } catch (error) {
      console.error('Error updating supplier:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar fornecedor",
        variant: "destructive"
      });
    }
  };

  const toggleSupplierStatus = async (supplierId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ is_active: !currentStatus })
        .eq('id', supplierId);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: `Fornecedor ${!currentStatus ? 'ativado' : 'desativado'} com sucesso`
      });

      fetchSuppliers();
    } catch (error) {
      console.error('Error updating supplier status:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar status do fornecedor",
        variant: "destructive"
      });
    }
  };

  const deleteSupplier = async (supplierId: string) => {
    try {
      // First delete all products associated with this supplier
      const { error: productsError } = await supabase
        .from('suppliers_product')
        .delete()
        .eq('supplier_id', supplierId);

      if (productsError) throw productsError;

      // Then delete the supplier
      const { error: supplierError } = await supabase
        .from('suppliers')
        .delete()
        .eq('id', supplierId);

      if (supplierError) throw supplierError;

      toast({
        title: "Sucesso",
        description: "Fornecedor e produtos excluídos com sucesso"
      });

      setConfirmationName('');
      fetchSuppliers();
    } catch (error) {
      console.error('Error deleting supplier:', error);
      toast({
        title: "Erro",
        description: "Erro ao excluir fornecedor",
        variant: "destructive"
      });
    }
  };

  const handleEditSupplier = async () => {
    if (!selectedSupplier) return;

    try {
      const { error } = await supabase
        .from('suppliers')
        .update(editSupplier)
        .eq('id', selectedSupplier.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Fornecedor atualizado com sucesso"
      });

      setIsEditModalOpen(false);
      setSelectedSupplier(null);
      fetchSuppliers();
    } catch (error) {
      console.error('Error updating supplier:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar fornecedor",
        variant: "destructive"
      });
    }
  };

  const openEditModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setEditSupplier({
      name: supplier.name,
      contact_email: supplier.contact_email,
      contact_phone: supplier.contact_phone || '',
      description: supplier.description || '',
      service_type: supplier.service_type,
      featured: supplier.featured,
      logo_url: supplier.logo_url || ''
    });
    setIsEditModalOpen(true);
  };

  const openProductsModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setIsProductsModalOpen(true);
  };

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         supplier.contact_email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesServiceType = serviceTypeFilter === 'all' || supplier.service_type === serviceTypeFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && supplier.is_active) ||
                         (statusFilter === 'inactive' && !supplier.is_active);
    return matchesSearch && matchesServiceType && matchesStatus;
  });

  if (loading) {
    return <div className="text-center">Carregando fornecedores...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Filters and Add Button */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar fornecedores..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Tipo de Serviço" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Tipos</SelectItem>
            <SelectItem value="buffet">Buffet</SelectItem>
            <SelectItem value="doces">Doces</SelectItem>
            <SelectItem value="decoracao">Decoração</SelectItem>
            <SelectItem value="descartaveis">Descartáveis</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="active">Ativos</SelectItem>
            <SelectItem value="inactive">Inativos</SelectItem>
          </SelectContent>
        </Select>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Fornecedor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Novo Fornecedor</DialogTitle>
              <DialogDescription>
                Cadastre um novo fornecedor no sistema
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="supplier-name">Nome</Label>
                <Input
                  id="supplier-name"
                  value={newSupplier.name}
                  onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="supplier-email">Email</Label>
                <Input
                  id="supplier-email"
                  type="email"
                  value={newSupplier.contact_email}
                  onChange={(e) => setNewSupplier({ ...newSupplier, contact_email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="supplier-phone">Telefone</Label>
                <Input
                  id="supplier-phone"
                  value={newSupplier.contact_phone}
                  onChange={(e) => setNewSupplier({ ...newSupplier, contact_phone: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="supplier-service-type">Tipo de Serviço</Label>
                <Select value={newSupplier.service_type} onValueChange={(value) => setNewSupplier({ ...newSupplier, service_type: value })}>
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
              <div>
                <Label htmlFor="supplier-description">Descrição</Label>
                <Textarea
                  id="supplier-description"
                  value={newSupplier.description}
                  onChange={(e) => setNewSupplier({ ...newSupplier, description: e.target.value })}
                />
              </div>
              <Button onClick={handleAddSupplier} className="w-full">
                Adicionar Fornecedor
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Supplier Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Fornecedor</DialogTitle>
            <DialogDescription>
              Edite as informações do fornecedor
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-supplier-name">Nome</Label>
              <Input
                id="edit-supplier-name"
                value={editSupplier.name}
                onChange={(e) => setEditSupplier({ ...editSupplier, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-supplier-email">Email</Label>
              <Input
                id="edit-supplier-email"
                type="email"
                value={editSupplier.contact_email}
                onChange={(e) => setEditSupplier({ ...editSupplier, contact_email: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-supplier-phone">Telefone</Label>
              <Input
                id="edit-supplier-phone"
                value={editSupplier.contact_phone}
                onChange={(e) => setEditSupplier({ ...editSupplier, contact_phone: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-supplier-service-type">Tipo de Serviço</Label>
              <Select value={editSupplier.service_type} onValueChange={(value) => setEditSupplier({ ...editSupplier, service_type: value })}>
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
            <div>
              <Label htmlFor="edit-supplier-description">Descrição</Label>
              <Textarea
                id="edit-supplier-description"
                value={editSupplier.description}
                onChange={(e) => setEditSupplier({ ...editSupplier, description: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-supplier-logo">URL do Logo</Label>
              <Input
                id="edit-supplier-logo"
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

      {/* Products Management Modal */}
      <Dialog open={isProductsModalOpen} onOpenChange={setIsProductsModalOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Produtos de {selectedSupplier?.name}</DialogTitle>
            <DialogDescription>
              Gerencie os produtos deste fornecedor
            </DialogDescription>
          </DialogHeader>
          {selectedSupplier && (
            <SupplierProductManager 
              supplierId={selectedSupplier.id} 
              supplierName={selectedSupplier.name}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSuppliers.map((supplier) => (
          <Card key={supplier.id} className={`overflow-hidden ${!supplier.is_active ? 'opacity-60' : ''}`}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{supplier.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary">{supplier.service_type}</Badge>
                    {supplier.featured && <Badge variant="default">Destaque</Badge>}
                    <Badge variant={supplier.is_active ? "default" : "destructive"}>
                      {supplier.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>
                </div>
                {supplier.logo_url && (
                  <img src={supplier.logo_url} alt={supplier.name} className="w-12 h-12 rounded-lg object-cover" />
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{supplier.contact_email}</span>
                </div>
                {supplier.contact_phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="h-4 w-4 text-muted-foreground">📞</span>
                    <span>{supplier.contact_phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span>{supplier.product_count} produtos</span>
                </div>
              </div>

              {supplier.description && (
                <p className="text-sm text-muted-foreground">{supplier.description}</p>
              )}

              {/* Ações Principais */}
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => openEditModal(supplier)}
                  className="flex-1"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Editar
                </Button>
                <Button 
                  size="sm" 
                  variant="default"
                  onClick={() => openProductsModal(supplier)}
                  className="flex-1"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Ver Produtos ({supplier.product_count})
                </Button>
              </div>

              {/* Ações de Status */}
              <div className="flex gap-2 mt-2">
                <Button
                  size="sm"
                  variant={supplier.featured ? "default" : "outline"}
                  onClick={() => toggleFeatured(supplier.id, supplier.featured)}
                  className="flex-1"
                >
                  {supplier.featured ? 'Remover Destaque' : 'Destacar'}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant={supplier.is_active ? "outline" : "default"}
                      className="flex-1"
                    >
                      <Power className="h-4 w-4 mr-1" />
                      {supplier.is_active ? 'Desativar' : 'Ativar'}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {supplier.is_active ? 'Desativar' : 'Ativar'} Fornecedor
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {supplier.is_active 
                          ? `Tem certeza que deseja desativar o fornecedor "${supplier.name}"? Seus produtos ficarão indisponíveis temporariamente para novas compras.`
                          : `Tem certeza que deseja ativar o fornecedor "${supplier.name}"? Seus produtos voltarão a ficar disponíveis para compras.`
                        }
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => toggleSupplierStatus(supplier.id, supplier.is_active)}
                      >
                        {supplier.is_active ? 'Desativar' : 'Ativar'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              {/* Ação Crítica */}
              <div className="mt-2">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Excluir Fornecedor
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir Fornecedor</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação é irreversível. O fornecedor "{supplier.name}" será excluído permanentemente do sistema.
                        <br /><br />
                        Para confirmar, digite o nome do fornecedor abaixo:
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-4">
                      <Input
                        placeholder={`Digite: ${supplier.name}`}
                        value={confirmationName}
                        onChange={(e) => setConfirmationName(e.target.value)}
                      />
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel onClick={() => setConfirmationName('')}>
                        Cancelar
                      </AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        disabled={confirmationName !== supplier.name}
                        onClick={() => deleteSupplier(supplier.id)}
                      >
                        Excluir Permanentemente
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredSuppliers.length === 0 && (
        <div className="text-center text-muted-foreground py-8">
          Nenhum fornecedor encontrado
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <Card>
          <CardContent className="flex items-center space-x-2 p-6">
            <Users className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-bold">{suppliers.length}</p>
              <p className="text-sm text-muted-foreground">Total de Fornecedores</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center space-x-2 p-6">
            <Package className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-bold">{suppliers.reduce((sum, s) => sum + s.product_count, 0)}</p>
              <p className="text-sm text-muted-foreground">Total de Produtos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center space-x-2 p-6">
            <div className="h-8 w-8 bg-yellow-500 rounded-full flex items-center justify-center">⭐</div>
            <div>
              <p className="text-2xl font-bold">{suppliers.filter(s => s.featured).length}</p>
              <p className="text-sm text-muted-foreground">Fornecedores em Destaque</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SupplierManager;