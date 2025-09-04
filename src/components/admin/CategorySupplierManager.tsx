import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Package, ChefHat, TreePine, Trash, UtensilsCrossed, Cake } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import SupplierCategoryCard from './SupplierCategoryCard';
import CategoryProductManager from './CategoryProductManager';
import AddSupplierModal from './AddSupplierModal';
import PendingSuppliers from './PendingSuppliers';
import RejectedSuppliers from './RejectedSuppliers';
import { parseServiceTypes, hasServiceType, calculateCategoryProductCount } from '@/utils/supplierUtils';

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

interface CategoryData {
  id: string;
  name: string;
  icon: typeof Package;
  color: string;
  suppliers: Supplier[];
  count: number;
}

const CategorySupplierManager = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [currentCategory, setCurrentCategory] = useState<string>('');
  const [isProductsModalOpen, setIsProductsModalOpen] = useState(false);
  const { toast } = useToast();

  const categories: CategoryData[] = [
    {
      id: 'buffet',
      name: 'Buffet',
      icon: UtensilsCrossed,
      color: 'bg-blue-500',
      suppliers: [],
      count: 0
    },
    {
      id: 'doces',
      name: 'Doces',
      icon: ChefHat,
      color: 'bg-pink-500',
      suppliers: [],
      count: 0
    },
    {
      id: 'decoracao',
      name: 'Decoração',
      icon: TreePine,
      color: 'bg-green-500',
      suppliers: [],
      count: 0
    },
    {
      id: 'descartaveis',
      name: 'Descartáveis',
      icon: Trash,
      color: 'bg-orange-500',
      suppliers: [],
      count: 0
    },
    {
      id: 'bolo',
      name: 'Bolos',
      icon: Cake,
      color: 'bg-purple-500',
      suppliers: [],
      count: 0
    }
  ];

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const { data: suppliersData } = await supabase
        .from('suppliers')
        .select('*')
        .eq('is_approved', true) // Only show approved suppliers
        .is('deleted_at', null);

      if (suppliersData) {
        const suppliersWithCounts = await Promise.all(
          suppliersData.map(async (supplier) => {
            const serviceTypes = parseServiceTypes(supplier.service_type);
            const categoryCounts: { [key: string]: number } = {};
            let totalCount = 0;
            
            // Calculate product count for each category that the supplier offers
            for (const categoryId of serviceTypes) {
              console.log(`Calculating products for supplier ${supplier.name}, category: ${categoryId}`);
              const count = await calculateCategoryProductCount(supplier.id, categoryId, supabase);
              console.log(`Found ${count} products for ${supplier.name} in category ${categoryId}`);
              categoryCounts[categoryId] = count;
              totalCount += count;
            }
            
            return {
              ...supplier,
              product_count: totalCount,
              category_counts: categoryCounts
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

  const getSuppliersByCategory = (categoryId: string) => {
    if (categoryId === 'all') return suppliers;
    const filtered = suppliers.filter(supplier => hasServiceType(supplier, categoryId));
    console.log(`Category ${categoryId}: found ${filtered.length} suppliers`);
    return filtered;
  };

  const getFilteredSuppliers = () => {
    let filtered = suppliers;
    
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(supplier => hasServiceType(supplier, selectedCategory));
    }
    
    if (searchTerm) {
      filtered = filtered.filter(supplier => 
        supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        supplier.contact_email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(supplier => 
        statusFilter === 'active' ? supplier.is_active : !supplier.is_active
      );
    }
    
    return filtered;
  };

  const openProductsModal = (supplier: Supplier, categoryId?: string) => {
    setSelectedSupplier(supplier);
    setCurrentCategory(categoryId || '');
    setIsProductsModalOpen(true);
  };

  if (loading) {
    return <div className="text-center">Carregando fornecedores...</div>;
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="approved" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="approved">Gestão de Fornecedores</TabsTrigger>
          <TabsTrigger value="pending">Novos Fornecedores</TabsTrigger>
          <TabsTrigger value="rejected">Fornecedores Rejeitados</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <PendingSuppliers />
        </TabsContent>

        <TabsContent value="rejected">
          <RejectedSuppliers />
        </TabsContent>

        <TabsContent value="approved">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold">Gerenciar Fornecedores</h1>
                <p className="text-muted-foreground">Administre fornecedores e seus produtos por categoria</p>
              </div>
              <AddSupplierModal onSuccess={fetchSuppliers} />
            </div>
      
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Buscar fornecedores..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as Categorias</SelectItem>
            <SelectItem value="buffet">Buffet</SelectItem>
            <SelectItem value="doces">Doces</SelectItem>
            <SelectItem value="decoracao">Decoração</SelectItem>
            <SelectItem value="descartaveis">Descartáveis</SelectItem>
            <SelectItem value="bolo">Bolos</SelectItem>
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
      </div>

      {/* Category Tabs */}
      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="all">Todos</TabsTrigger>
          {categories.map((category) => {
            const Icon = category.icon;
            const categorySuppliers = getSuppliersByCategory(category.id);
            const totalProducts = categorySuppliers.reduce((sum, s) => sum + (s.category_counts?.[category.id] || 0), 0);
            return (
              <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                <span>{category.name}</span>
                <Badge variant="secondary" className="ml-1">
                  {totalProducts} produtos
                </Badge>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="all" className="space-y-6">
          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((category) => {
              const categorySuppliers = getSuppliersByCategory(category.id);
              const activeSuppliers = categorySuppliers.filter(s => s.is_active).length;
              const totalProducts = categorySuppliers.reduce((sum, s) => sum + (s.category_counts?.[category.id] || 0), 0);
              
              return (
                <Card key={category.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <category.icon className="h-6 w-6 text-muted-foreground" />
                      <Badge variant="outline">{categorySuppliers.length}</Badge>
                    </div>
                    <CardTitle className="text-lg">{category.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div>Ativos: {activeSuppliers}</div>
                      <div>Produtos: {totalProducts}</div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* All Suppliers List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {getFilteredSuppliers().map((supplier) => (
              <SupplierCategoryCard
                key={supplier.id}
                supplier={supplier}
                currentCategory={selectedCategory}
                onManageProducts={openProductsModal}
                onRefresh={fetchSuppliers}
              />
            ))}
            {getFilteredSuppliers().length === 0 && (
              <div className="col-span-full text-center py-8">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                  Nenhum fornecedor encontrado
                </h3>
                <p className="text-sm text-muted-foreground">
                  {searchTerm || selectedCategory !== 'all' || statusFilter !== 'all' 
                    ? 'Tente ajustar os filtros para ver mais fornecedores.' 
                    : 'Não há fornecedores cadastrados no sistema.'
                  }
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {categories.map((category) => (
          <TabsContent key={category.id} value={category.id} className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <category.icon className="h-6 w-6" />
                  Fornecedores de {category.name}
                </h2>
                <p className="text-muted-foreground">
                  Gerencie fornecedores da categoria {category.name.toLowerCase()}
                </p>
              </div>
              <Badge variant="outline" className="text-lg px-3 py-1">
                {getSuppliersByCategory(category.id).reduce((sum, s) => sum + (s.category_counts?.[category.id] || 0), 0)} produtos
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {getSuppliersByCategory(category.id)
                .filter(supplier => {
                  const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                     supplier.contact_email.toLowerCase().includes(searchTerm.toLowerCase());
                  const matchesStatus = statusFilter === 'all' || 
                                       (statusFilter === 'active' && supplier.is_active) ||
                                       (statusFilter === 'inactive' && !supplier.is_active);
                  return matchesSearch && matchesStatus;
                })
                .map((supplier) => (
                  <SupplierCategoryCard
                    key={supplier.id}
                    supplier={supplier}
                    currentCategory={category.id}
                    onManageProducts={openProductsModal}
                    onRefresh={fetchSuppliers}
                  />
                ))}
              {getSuppliersByCategory(category.id)
                .filter(supplier => {
                  const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                     supplier.contact_email.toLowerCase().includes(searchTerm.toLowerCase());
                  const matchesStatus = statusFilter === 'all' || 
                                       (statusFilter === 'active' && supplier.is_active) ||
                                       (statusFilter === 'inactive' && !supplier.is_active);
                  return matchesSearch && matchesStatus;
                }).length === 0 && (
                <div className="col-span-full text-center py-8">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                    Nenhum fornecedor encontrado
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {searchTerm || statusFilter !== 'all' 
                      ? 'Tente ajustar os filtros para ver mais fornecedores.' 
                      : `Não há fornecedores cadastrados na categoria ${category.name}.`
                    }
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        ))}
          </Tabs>

          {/* Products Management Modal */}
          {selectedSupplier && (
            <CategoryProductManager
              supplier={selectedSupplier}
              currentCategory={currentCategory}
              isOpen={isProductsModalOpen}
              onClose={() => {
                setIsProductsModalOpen(false);
                setSelectedSupplier(null);
                setCurrentCategory('');
              }}
              onRefresh={fetchSuppliers}
            />
          )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CategorySupplierManager;