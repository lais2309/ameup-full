import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Event } from "@/services/eventService";
import { useAuth } from "@/context/AuthContext";
import { getFirstImageUrl } from "@/components/event-simulator/utils/imageUtils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDemoEvent } from "@/components/events/utils";
import EventStatusBadge from "@/components/events/EventStatusBadge";
import DemoAlert from "@/components/events/DemoAlert";
import { TruncatedDescription } from "@/components/ui/truncated-description";
import { Calendar, MapPin, Users, Clock, DollarSign, Trash2 } from "lucide-react";
import { formatCurrency } from "@/components/events/utils";
import { formatDateForDisplay } from "@/utils/dateUtils";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { validateSimulationAccess } from "@/components/event-simulator/utils/apiService";
import { getSessionId, saveCacheData, getCachedItemImage, generateItemCacheKey, cacheItemImage } from "@/utils/sessionStorage";
import { normalizeSelectedSuppliers } from "@/utils/supplierJsonOptimizer";
import { calculateSafeTotal, safeParsePrice } from "@/components/event-simulator/utils/priceUtils";
import { usePlatformTax } from "@/hooks/usePlatformTax";
import { applyPlatformTax } from "@/utils/priceWithTax";
interface EventSimulation {
  id: string;
  guests: number;
  budget: number;
  event_date: string;
  created_at: string;
  user_id?: string;
  cep?: string;
  contact_email?: string;
  selected_suppliers: any;
  calculated_total: number;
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
const EventDetailsPage = () => {
  const {
    user
  } = useAuth();
  const {
    platformTax
  } = usePlatformTax();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get("id");
  const simulationId = searchParams.get("simulationId");
  const [event, setEvent] = useState<Event | null>(null);
  const [simulation, setSimulation] = useState<EventSimulation | null>(null);
  const [selectedSuppliers, setSelectedSuppliers] = useState<SelectedSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [isSimulation, setIsSimulation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supplierNamesCache, setSupplierNamesCache] = useState<{
    [key: string]: string;
  }>({});

  // Função para buscar o nome do fornecedor - funciona com supplier_id ou product_id
  const fetchSupplierName = useCallback(async (id: string, isProductId: boolean = false): Promise<string> => {
    const cacheKey = isProductId ? `product_${id}` : `supplier_${id}`;
    if (supplierNamesCache[cacheKey]) {
      return supplierNamesCache[cacheKey];
    }
    try {
      let supplierName: string;
      if (isProductId) {
        // Para salgados - buscar supplier_id primeiro usando o product_id
        console.log('Fetching supplier name for product ID:', id);
        const {
          data: productData,
          error: productError
        } = await supabase.from('suppliers_product').select(`
            supplier_id,
            suppliers!inner(name)
          `).eq('id', id).maybeSingle();
        if (productError) {
          console.error('Error fetching supplier from suppliers_product:', productError);
          return 'Nome não encontrado';
        }
        if (!productData) {
          console.log('No product found for ID:', id);
          return 'Fornecedor não encontrado';
        }
        supplierName = productData?.suppliers?.name || 'Nome não encontrado';
      } else {
        // Para outras categorias - buscar diretamente na tabela suppliers
        console.log('Fetching supplier name for supplier ID:', id);
        const {
          data,
          error
        } = await supabase.from('suppliers').select('name').eq('id', id).maybeSingle();
        if (error) {
          console.error('Error fetching supplier from suppliers:', error);
          return 'Nome não encontrado';
        }
        if (!data) {
          console.log('No supplier found for ID:', id);
          return 'Fornecedor não encontrado';
        }
        supplierName = data?.name || 'Nome não encontrado';
      }
      console.log('Found supplier name:', supplierName);
      setSupplierNamesCache(prev => ({
        ...prev,
        [cacheKey]: supplierName
      }));
      return supplierName;
    } catch (error) {
      console.error('Error fetching supplier name:', error);
      return 'Erro ao buscar fornecedor';
    }
  }, [supplierNamesCache]);

  // Função para buscar a descrição do produto da tabela suppliers_product
  const fetchProductDescription = useCallback(async (productId: string): Promise<string> => {
    const cacheKey = `description_${productId}`;
    if (supplierNamesCache[cacheKey]) {
      return supplierNamesCache[cacheKey];
    }
    try {
      console.log('Fetching product description for product ID:', productId);
      const {
        data: productData,
        error: productError
      } = await supabase.from('suppliers_product').select('description').eq('id', productId).maybeSingle();
      if (productError) {
        console.error('Error fetching product description:', productError);
        return '';
      }
      const description = productData?.description || '';

      // Cache o resultado
      setSupplierNamesCache(prev => ({
        ...prev,
        [cacheKey]: description
      }));
      return description;
    } catch (error) {
      console.error('Error in fetchProductDescription:', error);
      return '';
    }
  }, [supplierNamesCache]);

  // Componente para exibir o nome do fornecedor
  const SupplierNameDisplay = ({
    item
  }: {
    item: SelectedSupplier;
  }) => {
    const [name, setName] = useState<string>(item.supplier_name && String(item.supplier_name).trim() || '');
    useEffect(() => {
      if (!name) {
        if (item.supplier_id) {
          // Use supplier_id directly
          fetchSupplierName(item.supplier_id, false).then(setName);
        } else if (item.id && (item.category === 'salgados' || item.category === 'buffet')) {
          // For salgados, use product_id to find supplier
          fetchSupplierName(item.id, true).then(setName);
        }
      }
    }, [name, item.supplier_id, item.id, item.category, fetchSupplierName]);
    return <span className="text-sm">{name || 'Fornecedor'}</span>;
  };

  // Componente para exibir a descrição do produto com busca automática se necessário
  const ProductDescriptionDisplay = ({
    item
  }: {
    item: SelectedSupplier;
  }) => {
    const [description, setDescription] = useState<string>(item.description || '');
    useEffect(() => {
      // Se não tem descrição e é um item de salgados/buffet, buscar na tabela suppliers_product
      if (!description && item.id && (item.category === 'salgados' || item.category === 'buffet')) {
        fetchProductDescription(item.id).then(setDescription);
      }
    }, [description, item.id, item.category, fetchProductDescription]);

    // Se não tem descrição, não renderizar nada
    if (!description) {
      return null;
    }
    return <TruncatedDescription description={description} maxLines={5} className="mb-3" />;
  };
  const handleRemoveItem = async (itemId: string) => {
    if (!simulation) {
      toast.error("Não é possível remover item: dados de simulação não encontrados");
      return;
    }

    // Check if user can modify the simulation
    const canModify = user ? simulation.user_id === user.id // Usuário logado deve ser o dono
    : simulation.user_id === null; // Simulação anônima

    if (!canModify) {
      toast.error("Você não tem permissão para modificar esta simulação");
      return;
    }
    console.log("🗑️ [RemoveItem] Removing item with ID:", itemId);
    console.log("🗑️ [RemoveItem] Current simulation structure:", simulation.selected_suppliers);
    console.log("🗑️ [RemoveItem] Current selected suppliers:", selectedSuppliers);
    try {
      // Remove item from local state
      const updatedSuppliers = selectedSuppliers.filter(supplier => supplier.id !== itemId);
      setSelectedSuppliers(updatedSuppliers);

      // Create deep copy of current data
      const updatedSelectedSuppliers = JSON.parse(JSON.stringify(simulation.selected_suppliers || {}));
      let itemFound = false;
      console.log("🗑️ [RemoveItem] Starting removal process for ID:", itemId);
      console.log("🗑️ [RemoveItem] Updated selected suppliers structure:", updatedSelectedSuppliers);

      // Helper function to remove item from menu_items array
      const removeFromMenuItems = (menuItems: any[]) => {
        return menuItems.filter((item: any) => {
          if (item.id !== itemId) return true;
          itemFound = true;
          console.log("🗑️ [RemoveItem] Found and removing item from menu_items:", item);
          return false;
        });
      };

      // Helper function to remove gourmet items
      const removeGourmetItem = (gourmetData: any) => {
        if (gourmetData.items && Array.isArray(gourmetData.items)) {
          const originalLength = gourmetData.items.length;
          gourmetData.items = gourmetData.items.filter((gourmetItem: any, index: number) => {
            if (`gourmet-${index}` !== itemId) return true;
            itemFound = true;
            console.log("🗑️ [RemoveItem] Found and removing gourmet item:", gourmetItem);
            return false;
          });
          return gourmetData.items.length > 0; // Keep the gourmet data if there are still items
        }
        return true;
      };

      // Helper function to remove salgados items with improved logic
      const removeSalgadosItem = (salgadosData: any) => {
        if (Array.isArray(salgadosData)) {
          // Handle array of salgados suppliers
          return salgadosData.filter((supplier: any) => {
            if (supplier.items && Array.isArray(supplier.items)) {
              // Filter items within the supplier
              const originalItemsLength = supplier.items.length;
              supplier.items = supplier.items.filter((item: any, itemIndex: number) => {
                const itemIdToCheck = item.id || `${supplier.supplier_id || supplier.id}-salgado-${itemIndex}`;
                if (itemIdToCheck !== itemId) return true;
                itemFound = true;
                console.log("🗑️ [RemoveItem] Found and removing salgados item:", item);
                return false;
              });
              // Keep supplier if it still has items
              return supplier.items.length > 0;
            } else if (supplier.id === itemId) {
              // Handle single salgados item
              itemFound = true;
              console.log("🗑️ [RemoveItem] Found and removing single salgados item:", supplier);
              return false;
            }
            return true;
          });
        } else if (salgadosData && typeof salgadosData === 'object') {
          if (salgadosData.items && Array.isArray(salgadosData.items)) {
            // Single supplier with items array
            salgadosData.items = salgadosData.items.filter((item: any, itemIndex: number) => {
              const itemIdToCheck = item.id || `${salgadosData.supplier_id || salgadosData.id}-salgado-${itemIndex}`;
              if (itemIdToCheck !== itemId) return true;
              itemFound = true;
              console.log("🗑️ [RemoveItem] Found and removing salgados item from single supplier:", item);
              return false;
            });
            return salgadosData.items.length > 0 ? salgadosData : null;
          } else if (salgadosData.id === itemId) {
            // Single salgados item
            itemFound = true;
            console.log("🗑️ [RemoveItem] Found and removing single salgados object:", salgadosData);
            return null;
          }
        }
        return salgadosData;
      };

      // Helper function to remove bolo/doces items with improved ID matching
      const removeBoloItem = (bolosData: any, category: string) => {
        if (Array.isArray(bolosData)) {
          return bolosData.filter((item: any, itemIndex: number) => {
            // Generate the same ID logic used in display
            const uniqueProps = [item.size, item.flavor, item.filling, item.decoration].filter(Boolean).join('-');
            const supplierId = item.supplier_id || `supplier-${itemIndex}`;
            const itemIdToCheck = item.id || `${supplierId}-bolo-${uniqueProps || itemIndex}`;
            if (itemIdToCheck !== itemId) return true;
            itemFound = true;
            console.log(`🗑️ [RemoveItem] Found and removing ${category} item:`, item);
            return false;
          });
        } else if (bolosData && typeof bolosData === 'object') {
          // Generate the same ID logic for single object
          const uniqueProps = [bolosData.size, bolosData.flavor, bolosData.filling, bolosData.decoration].filter(Boolean).join('-');
          const supplierId = bolosData.supplier_id || 'supplier-single';
          const itemIdToCheck = bolosData.id || `${supplierId}-bolo-${uniqueProps || 'single'}`;
          if (itemIdToCheck === itemId) {
            itemFound = true;
            console.log(`🗑️ [RemoveItem] Found and removing single ${category} item:`, bolosData);
            return null;
          }
        }
        return bolosData;
      };

      // Process selected_suppliers (legacy structure)
      Object.keys(updatedSelectedSuppliers).forEach(category => {
        const categoryData = updatedSelectedSuppliers[category];
        console.log(`🗑️ [RemoveItem] Processing category: ${category}`, categoryData);
        if (category === 'salgados') {
          // Handle salgados with special logic
          const result = removeSalgadosItem(categoryData);
          if (result === null || Array.isArray(result) && result.length === 0) {
            delete updatedSelectedSuppliers[category];
          } else {
            updatedSelectedSuppliers[category] = result;
          }
        } else if (category === 'doces' || category === 'bolos') {
          // Handle bolos/doces with special ID logic
          const result = removeBoloItem(categoryData, category);
          if (result === null || Array.isArray(result) && result.length === 0) {
            delete updatedSelectedSuppliers[category];
          } else {
            updatedSelectedSuppliers[category] = result;
          }
        } else if (Array.isArray(categoryData)) {
          // Handle arrays of items for other categories
          updatedSelectedSuppliers[category] = categoryData.filter((item: any, itemIndex: number) => {
            if (item.type === 'doces_gourmet' && item.items) {
              return removeGourmetItem(item);
            }

            // Generate consistent ID for comparison
            const supplierId = item.supplier_id || item.id || `supplier-${itemIndex}`;
            const itemIdToCheck = item.id || `${supplierId}-${category}-${itemIndex}`;
            if (itemIdToCheck !== itemId) return true;
            itemFound = true;
            console.log("🗑️ [RemoveItem] Found and removing item from array:", item);
            return false;
          });

          // Remove category if empty
          if (updatedSelectedSuppliers[category].length === 0) {
            delete updatedSelectedSuppliers[category];
          }
        } else if (categoryData && typeof categoryData === 'object') {
          // Handle single items or special structures
          if (categoryData.type === 'doces_gourmet' && categoryData.items) {
            if (!removeGourmetItem(categoryData)) {
              delete updatedSelectedSuppliers[category];
            }
          } else {
            // Generate consistent ID for single object
            const supplierId = categoryData.supplier_id || categoryData.id || 'supplier-single';
            const itemIdToCheck = categoryData.id || `${supplierId}-${category}-single`;
            if (itemIdToCheck === itemId) {
              itemFound = true;
              console.log("🗑️ [RemoveItem] Found and removing single item:", categoryData);
              delete updatedSelectedSuppliers[category];
            }
          }

          // Handle unified categories with menu_items
          if (categoryData.menu_items && Array.isArray(categoryData.menu_items)) {
            categoryData.menu_items = removeFromMenuItems(categoryData.menu_items);
            // Remove category if no items left
            if (categoryData.menu_items.length === 0) {
              delete updatedSelectedSuppliers[category];
            }
          }
        }
      });
      if (!itemFound) {
        console.warn("🗑️ [RemoveItem] Item not found in database structure:", itemId);
        console.warn("🗑️ [RemoveItem] Available items in selectedSuppliers:", selectedSuppliers.map(s => ({
          id: s.id,
          name: s.name,
          category: s.category
        })));
        toast.warning("Item não encontrado para remoção");
        return;
      }
      console.log("🗑️ [RemoveItem] Item found and removed, updating database...");

      // Recalculate total using all remaining items
      const allRemainingItems: any[] = [];

      // Collect items from selected_suppliers
      Object.values(updatedSelectedSuppliers).forEach((categoryData: any) => {
        if (Array.isArray(categoryData)) {
          categoryData.forEach((item: any) => {
            if (item.type === 'doces_gourmet' && item.items) {
              allRemainingItems.push(...item.items);
            } else {
              allRemainingItems.push(item);
            }
          });
        } else if (categoryData && typeof categoryData === 'object') {
          if (categoryData.type === 'doces_gourmet' && categoryData.items) {
            allRemainingItems.push(...categoryData.items);
          } else if (categoryData.menu_items && Array.isArray(categoryData.menu_items)) {
            // Handle unified categories
            allRemainingItems.push(...categoryData.menu_items);
          } else {
            allRemainingItems.push(categoryData);
          }
        }
      });
      const newCalculatedTotal = calculateSafeTotal(allRemainingItems);
      console.log("🗑️ [RemoveItem] New calculated total:", newCalculatedTotal);
      const updateData = {
        selected_suppliers: updatedSelectedSuppliers,
        calculated_total: newCalculatedTotal,
        updated_by: user?.id || null
      };
      const {
        error
      } = await supabase.from("event_simulations").update(updateData).eq("id", simulation.id);
      if (error) {
        console.error("Error removing item:", error);
        if (error.code === "42501") {
          toast.error("Erro de permissão: você não pode modificar esta simulação");
        } else {
          toast.error("Erro ao remover item");
        }
        // Revert local state on error
        setSelectedSuppliers(selectedSuppliers);
      } else {
        // Update local simulation state
        setSimulation({
          ...simulation,
          selected_suppliers: updatedSelectedSuppliers,
          calculated_total: newCalculatedTotal
        });
        toast.success("Item removido com sucesso");
      }
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Erro ao remover item");
    }
  };
  useEffect(() => {
    if (!user && !eventId && !simulationId) {
      setDemoMode(true);
    }
    if (simulationId) {
      setIsSimulation(true);
    }
  }, [user, eventId, simulationId]);
  useEffect(() => {
    async function fetchEventOrSimulation() {
      setLoading(true);
      setError(null);
      try {
        if (demoMode) {
          setEvent(getDemoEvent());
          setLoading(false);
          return;
        }
        if (simulationId) {
          // Validate access to simulation
          const sessionId = getSessionId();
          console.log("EventDetailsPage - validating access for:", {
            simulationId,
            userId: user?.id,
            sessionId
          });
          const hasAccess = await validateSimulationAccess(simulationId, user?.id, sessionId);
          if (!hasAccess) {
            setError("Acesso negado: você não tem permissão para visualizar esta simulação");
            setLoading(false);
            return;
          }
          const {
            data,
            error
          } = await supabase.from("event_simulations").select("*").eq("id", simulationId).maybeSingle(); // Use maybeSingle to handle not found cases better

          if (error) {
            console.error("Error fetching simulation:", error);
            if (error.code === "PGRST116") {
              setError("Simulação não encontrada");
            } else if (error.code === "42501") {
              setError("Erro de permissão: faça login para acessar esta simulação");
            } else {
              setError("Erro ao carregar simulação: " + error.message);
            }
          } else if (data) {
            setSimulation(data);

            // Parse selected suppliers from the simulation with improved handling
            if (data.selected_suppliers && typeof data.selected_suppliers === 'object') {
              console.log("📊 [EventDetailsPage] Processing simulation selected_suppliers:", data.selected_suppliers);

              // Normalize to legacy format for consistent processing
              const normalizedData = normalizeSelectedSuppliers(data.selected_suppliers);
              console.log("📊 [EventDetailsPage] Normalized data:", normalizedData);
              const allSuppliers: SelectedSupplier[] = [];
              Object.entries(normalizedData as Record<string, any>).forEach(([category, items]) => {
                console.log(`📊 [EventDetailsPage] Processing category: ${category}`, items);
                if (Array.isArray(items)) {
                  items.forEach((item: any, itemIndex: number) => {
                    console.log(`📊 [EventDetailsPage] Processing item ${itemIndex} in category ${category}:`, item);

                    // Handle salgados with nested items structure
                    if (category === 'salgados' && item.items && Array.isArray(item.items)) {
                      console.log(`📊 [EventDetailsPage] Processing salgados supplier with ${item.items.length} items:`, item);
                      item.items.forEach((salgadoItem: any, salgadoIndex: number) => {
                        const itemId = salgadoItem.id || `${item.supplier_id || item.id}-salgado-${salgadoIndex}`;
                        console.log(`📊 [EventDetailsPage] Creating salgados item with ID: ${itemId}`, salgadoItem);
                        allSuppliers.push({
                          id: itemId,
                          name: salgadoItem.name || item.name || 'Salgado',
                          category: 'salgados',
                          price: salgadoItem.price || 0,
                          totalPrice: salgadoItem.totalPrice || salgadoItem.price || 0,
                          description: salgadoItem.description || item.description || '',
                          quantity: salgadoItem.quantity || 1,
                          supplier_id: item.supplier_id || item.id,
                          supplier_name: item.supplier_name || item.name,
                          image_url: salgadoItem.image_url || salgadoItem.imageUrl || item.image_url || item.imageUrl,
                          ...salgadoItem
                        });
                      });
                    }
                    // Handle doces_gourmet with items array
                    else if (item.type === 'doces_gourmet' && item.items) {
                      item.items.forEach((gourmetItem: any, gourmetIndex: number) => {
                        allSuppliers.push({
                          id: `gourmet-${gourmetIndex}`,
                          name: gourmetItem.name || 'Doce Gourmet',
                          category: 'doces',
                          price: gourmetItem.price || 0,
                          totalPrice: gourmetItem.totalPrice || gourmetItem.price * gourmetItem.quantity,
                          description: '',
                          quantity: gourmetItem.quantity,
                          size: gourmetItem.size,
                          seller: gourmetItem.seller,
                          product: gourmetItem.product,
                          sub_product: gourmetItem.sub_product
                        });
                      });
                    } else {
                      // Generate consistent ID for different item types
                      let itemId: string;
                      if (category === 'doces' || category === 'bolos') {
                        // For cakes/sweets, create ID based on supplier and unique properties
                        const uniqueProps = [item.size, item.flavor, item.filling, item.decoration].filter(Boolean).join('-');
                        const supplierId = item.supplier_id || `supplier-${itemIndex}`;
                        itemId = item.id || `${supplierId}-bolo-${uniqueProps || itemIndex}`;
                      } else {
                        // For other categories, use existing ID or generate based on supplier + category
                        const supplierId = item.supplier_id || item.id || `supplier-${itemIndex}`;
                        itemId = item.id || `${supplierId}-${category}-${itemIndex}`;
                      }
                      console.log(`📊 [EventDetailsPage] Creating item with ID: ${itemId} for category: ${category}`);
                      allSuppliers.push({
                        id: itemId,
                        name: item.name || item.product_name || item.product || 'Item sem nome',
                        category: item.category || category,
                        price: item.price || 0,
                        totalPrice: item.totalPrice || item.total_price || item.price * item.quantity || 0,
                        description: item.description || '',
                        quantity: item.quantity,
                        // Decoration and Disposables properties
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
                        // Cake properties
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
                  console.log(`📊 [EventDetailsPage] Processing single object for category ${category}:`, items);

                  // Handle doces_gourmet with items array
                  if (items.type === 'doces_gourmet' && items.items) {
                    items.items.forEach((gourmetItem: any, gourmetIndex: number) => {
                      allSuppliers.push({
                        id: `gourmet-${gourmetIndex}`,
                        name: gourmetItem.name || 'Doce Gourmet',
                        category: 'doces',
                        price: gourmetItem.price || 0,
                        totalPrice: gourmetItem.totalPrice || gourmetItem.price * gourmetItem.quantity,
                        description: '',
                        quantity: gourmetItem.quantity,
                        size: gourmetItem.size,
                        seller: gourmetItem.seller,
                        product: gourmetItem.product,
                        sub_product: gourmetItem.sub_product
                      });
                    });
                  } else {
                    // Generate consistent ID for single objects
                    let itemId: string;
                    if (category === 'doces' || category === 'bolos') {
                      // For cakes/sweets, create ID based on supplier and unique properties
                      const uniqueProps = [items.size, items.flavor, items.filling, items.decoration].filter(Boolean).join('-');
                      const supplierId = items.supplier_id || 'supplier-single';
                      itemId = items.id || `${supplierId}-bolo-${uniqueProps || 'single'}`;
                    } else {
                      // For other categories
                      const supplierId = items.supplier_id || items.id || 'supplier-single';
                      itemId = items.id || `${supplierId}-${category}-single`;
                    }
                    console.log(`📊 [EventDetailsPage] Creating single item with ID: ${itemId} for category: ${category}`);
                    allSuppliers.push({
                      id: itemId,
                      name: items.name || 'Item sem nome',
                      category: items.category || category,
                      price: items.price || 0,
                      totalPrice: items.totalPrice || 0,
                      description: items.description || '',
                      quantity: items.quantity,
                      // Decoration and Disposables properties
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
                      // Cake properties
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
            }
          }
        } else {
          let query = supabase.from("events").select(`*`);
          if (eventId) {
            query = query.eq("id", eventId);
          } else if (user) {
            query = query.eq("user_id", user.id);
          } else {
            setError("ID do evento não fornecido");
            setLoading(false);
            return;
          }
          query = query.limit(1).order('created_at', {
            ascending: false
          });
          const {
            data,
            error
          } = await query.single();
          if (error) {
            console.error("Error fetching event:", error);
            if (error.code === "PGRST116") {
              setError("Evento não encontrado");
            } else {
              setError("Erro ao carregar evento: " + error.message);
            }
          } else if (data) {
            setEvent({
              ...data,
              suppliers: []
            } as Event);

            // Parse selected suppliers from the event with improved handling
            if (data.selected_suppliers && typeof data.selected_suppliers === 'object') {
              // Normalize to legacy format for consistent processing
              const normalizedData = normalizeSelectedSuppliers(data.selected_suppliers);
              const allSuppliers: SelectedSupplier[] = [];
              Object.entries(normalizedData as Record<string, any>).forEach(([category, items]) => {
                if (Array.isArray(items)) {
                  items.forEach((item: any) => {
                    allSuppliers.push({
                      id: item.id || '',
                      name: item.name || item.product_name || 'Item sem nome',
                      category: item.category || category,
                      price: item.price || 0,
                      totalPrice: item.totalPrice || 0,
                      description: item.description || '',
                      quantity: item.quantity,
                      size: item.size,
                      flavor: item.flavor,
                      filling: item.filling,
                      filling2: item.filling2,
                      decoration: item.decoration,
                      supplier_id: item.supplier_id,
                      supplier_name: item.supplier_name
                    });
                  });
                } else if (items && typeof items === 'object') {
                  allSuppliers.push({
                    id: items.id || '',
                    name: items.name || 'Item sem nome',
                    category: items.category || category,
                    price: items.price || 0,
                    totalPrice: items.totalPrice || 0,
                    description: items.description || '',
                    quantity: items.quantity,
                    size: items.size,
                    flavor: items.flavor,
                    filling: items.filling,
                    filling2: items.filling2,
                    decoration: items.decoration,
                    colors: items.colors,
                    supplier_id: items.supplier_id,
                    supplier_name: items.supplier_name
                  });
                }
              });
              setSelectedSuppliers(allSuppliers);
            }
          }
        }
      } catch (error: any) {
        console.error("Error in fetchEventOrSimulation:", error);
        setError("Erro inesperado ao carregar dados");
      } finally {
        setLoading(false);
      }
    }
    fetchEventOrSimulation();
  }, [eventId, simulationId, user, demoMode]);
  const displayData = simulation ? {
    id: simulation.id,
    occasion: "Simulação de Evento",
    event_type: "Evento Personalizado",
    event_date: simulation.event_date,
    guest_count: simulation.guests,
    total_value: simulation.budget,
    calculated_total: simulation.calculated_total || 0,
    location: simulation.cep ? `CEP: ${simulation.cep}` : 'Localização não informada',
    cep: simulation.cep || null,
    status: 'simulacao' as any,
    payment_method: 'pix' as any,
    suppliers: [],
    created_at: simulation.created_at,
    updated_at: simulation.created_at,
    user_id: simulation.user_id || '',
    additional_details: 'Esta é uma simulação de evento criada através do sistema.'
  } : event ? {
    ...event,
    calculated_total: event.total_value,
    cep: null
  } : null;
  const formatDate = (dateString: string) => {
    try {
      // Use the correct date utility to avoid timezone issues
      const formattedDate = formatDateForDisplay(dateString);

      // Add weekday to match the original format
      const date = new Date(dateString.includes('-') ? dateString + 'T00:00:00' : dateString);
      const weekday = date.toLocaleDateString('pt-BR', {
        weekday: 'long'
      });
      return `${weekday}, ${formattedDate}`;
    } catch (e) {
      return dateString;
    }
  };
  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return "14:00";
    }
  };
  const getCategoryDisplayName = (category: string) => {
    const categoryNames: Record<string, string> = {
      'salgados': 'Salgados',
      'buffet': 'Salgados',
      'doces': 'Doces',
      'doces_gourmet': 'Doces',
      'bolos': 'Doces',
      'decoracao': 'Decoração',
      'descartaveis': 'Descartáveis'
    };
    return categoryNames[category] || category;
  };

  // Component for image thumbnails
  const ItemThumbnail = ({
    imageUrl,
    itemName,
    category,
    item
  }: {
    imageUrl?: string;
    itemName: string;
    category: string;
    item: any;
  }) => {
    const [finalImageUrl, setFinalImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
      setIsLoading(true);
      console.log('ItemThumbnail useEffect - category:', category, 'item:', item);

      // Helper function to get string value from potentially complex object and extract first URL
      const getStringValue = (field: any): string => {
        let value = '';
        if (typeof field === 'string') value = field;else if (field && typeof field === 'object' && field.value && field.value !== 'undefined') value = field.value;

        // Extract first URL if it contains multiple URLs separated by commas
        return value ? getFirstImageUrl(value) || '' : '';
      };

      // Generate a cache key for this item
      const cacheKey = generateItemCacheKey(category, item);

      // Priority 0: If explicit imageUrl prop provided, use it first
      const propImage = getFirstImageUrl(imageUrl || '');
      if (propImage) {
        console.log('Using explicit prop imageUrl:', propImage);
        setFinalImageUrl(propImage);
        try {
          cacheItemImage(category as any, cacheKey, propImage);
        } catch (e) {/* noop */}
        setIsLoading(false);
        return;
      }

      // Priority 0.5: Try cached image
      const cached = getCachedItemImage(category as any, cacheKey);
      if (cached) {
        console.log('Using cached image for', category, cacheKey, cached);
        setFinalImageUrl(cached);
        setIsLoading(false);
        return;
      }

      // Priority 1: Use image_url from saved item data if available
      const directImageUrl = getStringValue(item.image_url);
      if (directImageUrl && directImageUrl !== '' && directImageUrl !== 'undefined') {
        console.log('Using image_url from item:', directImageUrl);
        setFinalImageUrl(directImageUrl);
        try {
          cacheItemImage(category as any, cacheKey, directImageUrl);
        } catch (e) {/* noop */}
        setIsLoading(false);
        return;
      }

      // Priority 2: For salgados/buffet, try to get from supplier data  
      const supplierImage = getStringValue(item.supplier_image);
      if ((category === 'salgados' || item.category === 'buffet') && supplierImage && supplierImage !== '') {
        console.log('Using supplier image for salgados:', supplierImage);
        setFinalImageUrl(supplierImage);
        try {
          cacheItemImage(category as any, cacheKey, supplierImage);
        } catch (e) {/* noop */}
        setIsLoading(false);
        return;
      }

      // Priority 3: Fallback to other image properties
      let fallbackImageUrl = "";
      const itemImage = getStringValue(item.image);
      const itemImageUrl = getStringValue(item.imageUrl);
      if (itemImage && itemImage !== '') {
        fallbackImageUrl = itemImage;
      } else if (itemImageUrl && itemImageUrl !== '') {
        fallbackImageUrl = itemImageUrl;
      }
      if (fallbackImageUrl && fallbackImageUrl !== '') {
        console.log('Using fallback image from item:', fallbackImageUrl);
        setFinalImageUrl(fallbackImageUrl);
        try {
          cacheItemImage(category as any, cacheKey, fallbackImageUrl);
        } catch (e) {/* noop */}
        setIsLoading(false);
        return;
      }

      // Priority 4: Database fallback for disposable items
      if (category === 'descartaveis' && (item.product_id || item.id)) {
        console.log('No image found for disposable, searching database with:', {
          product_id: item.product_id,
          id: item.id,
          category: category
        });
        const searchDatabase = async () => {
          try {
            // Try with ID first
            const searchId = item.id;
            const {
              data,
              error
            } = await supabase.from('disposable_products').select('image_url').eq('id', searchId).single();
            if (error) {
              console.log('Database search by ID failed:', error);
              // Try with product_id if different from id
              if (item.product_id && item.product_id !== item.id) {
                const {
                  data: data2,
                  error: error2
                } = await supabase.from('disposable_products').select('image_url').eq('product_id', item.product_id).limit(1).single();
                if (data2?.image_url) {
                  const dbImageUrl = getFirstImageUrl(data2.image_url);
                  if (dbImageUrl) {
                    console.log('Found image in database (by product_id):', dbImageUrl);
                    setFinalImageUrl(dbImageUrl);
                    try {
                      cacheItemImage(category as any, cacheKey, dbImageUrl);
                    } catch (e) {/* noop */}
                    setIsLoading(false);
                    return;
                  }
                }
              }
            } else if (data?.image_url) {
              const dbImageUrl = getFirstImageUrl(data.image_url);
              if (dbImageUrl) {
                console.log('Found image in database (by id):', dbImageUrl);
                setFinalImageUrl(dbImageUrl);
                try {
                  cacheItemImage(category as any, cacheKey, dbImageUrl);
                } catch (e) {/* noop */}
                setIsLoading(false);
                return;
              }
            }
          } catch (dbError) {
            console.error('Error fetching disposable image from database:', dbError);
          }

          // If database search fails, fall back to category image
          setFallbackImage();
        };
        searchDatabase();
        return;
      }

      // Priority 5: Set category-specific fallback images (do not cache fallbacks)
      const setFallbackImage = () => {
        const fallbackImages = {
          buffet: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=400&fit=crop",
          salgados: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=400&fit=crop",
          doces_gourmet: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=400&fit=crop",
          bolos: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=400&fit=crop",
          doces: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=400&fit=crop",
          decoracao: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=400&fit=crop",
          descartaveis: "https://images.unsplash.com/photo-1618160702438-9b02ab6515c9?w=400&h=400&fit=crop"
        } as const;
        console.log('Using category fallback image for:', category);
        setFinalImageUrl(fallbackImages[category as keyof typeof fallbackImages] || fallbackImages.decoracao);
        setIsLoading(false);
      };
      setFallbackImage();
    }, [category, item, imageUrl]);
    if (isLoading) {
      return <div className="w-12 h-12 rounded-lg bg-gray-200 animate-pulse flex-shrink-0" />;
    }
    if (!finalImageUrl) return null;
    return <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
        <img src={finalImageUrl} alt={itemName} className="w-full h-full object-cover" onError={() => setFinalImageUrl(null)} />
      </div>;
  };

  // Helper functions matching CartSidebar format
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'salgados':
      case 'buffet':
        return '🍖';
      case 'doces':
      case 'doces_gourmet':
      case 'bolos':
        return '🎂';
      case 'decoracao':
        return '🎨';
      case 'descartaveis':
        return '🍽️';
      default:
        return '📦';
    }
  };
  const getCategoryName = (category: string) => {
    switch (category) {
      case 'salgados':
      case 'buffet':
        return 'Salgados';
      case 'doces':
      case 'doces_gourmet':
      case 'bolos':
        return 'Doces';
      case 'decoracao':
        return 'Decoração';
      case 'descartaveis':
        return 'Descartáveis';
      default:
        return category;
    }
  };
  const calculateTotal = () => {
    // Os valores individuais dos suppliers já incluem a taxa da plataforma aplicada
    // então apenas somar os valores totais sem aplicar taxa novamente
    const totalWithTaxIncluded = selectedSuppliers.reduce((total, supplier) => total + supplier.totalPrice, 0);
    console.log('💰 [EventDetails] Total calculation - values already include platform tax:', totalWithTaxIncluded);
    return totalWithTaxIncluded;
  };

  // Save calculated total to database whenever it changes
  useEffect(() => {
    const saveCalculatedTotal = async () => {
      if (!simulation || selectedSuppliers.length === 0) return;
      const newTotal = calculateTotal();

      // Only update if the total has changed
      if (newTotal !== simulation.calculated_total) {
        try {
          const {
            error
          } = await supabase.from("event_simulations").update({
            calculated_total: newTotal
          }).eq("id", simulation.id);
          if (error) {
            console.error("Error updating calculated total:", error);
          } else {
            // Update local simulation state
            setSimulation(prev => prev ? {
              ...prev,
              calculated_total: newTotal
            } : null);
          }
        } catch (error) {
          console.error("Error updating calculated total:", error);
        }
      }
    };
    saveCalculatedTotal();
  }, [selectedSuppliers, simulation?.id]);
  if (loading) {
    return <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
          <div className="container-custom">
            <div className="flex justify-center py-10">
              <svg className="animate-spin h-10 w-10 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          </div>
        </main>
        <Footer />
      </div>;
  }
  if (error || !displayData) {
    return <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
          <div className="container-custom">
            <Card className="border-none shadow-md">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold mb-2 text-red-600">
                  Erro ao carregar dados
                </CardTitle>
                <CardDescription>
                  {error || "Não foi possível acessar os dados necessários"}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <Button variant="outline" onClick={() => window.history.back()}>
                  Voltar
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
        <Footer />
      </div>;
  }
  return <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      
      <main className="flex-grow py-6">
        <div className="container-custom">
          {demoMode && <DemoAlert page="details" />}
          
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <Button onClick={async () => {
            // ✅ Atualizar status para "draft" no banco de dados
            if (simulationId) {
              try {
                console.log('🔄 Atualizando status da simulação para draft...');
                const {
                  error
                } = await supabase.from('event_simulations').update({
                  status: 'draft',
                  updated_at: new Date().toISOString(),
                  updated_by: user?.id || null
                }).eq('id', simulationId);
                if (error) {
                  console.error('❌ Erro ao atualizar status:', error);
                  toast.error('Erro ao atualizar status da simulação');
                } else {
                  console.log('✅ Status atualizado para draft com sucesso');
                  toast.success('Simulação marcada como rascunho');
                }
              } catch (error) {
                console.error('❌ Erro na atualização do status:', error);
                toast.error('Erro inesperado ao atualizar status');
              }
            }

            // Save navigation context to preserve selected items
            if (simulation || event) {
              const simulationId = simulation?.id || event?.id;

              // Extract real categories from selected_suppliers data
              const extractCategoriesFromSimulation = (selectedSuppliersData: any) => {
                if (!selectedSuppliersData) return [];
                const parsedData = typeof selectedSuppliersData === 'string' ? JSON.parse(selectedSuppliersData) : selectedSuppliersData;

                // Normalize to ensure consistent structure
                const normalizedData = normalizeSelectedSuppliers(parsedData);
                return Object.keys(parsedData || {}).filter(category => {
                  const items = parsedData[category];
                  return Array.isArray(items) && items.length > 0;
                });
              };

              // For events, try to get categories from suppliers data, fallback to all categories
              let realCategories: string[] = [];
              if (simulation?.selected_suppliers) {
                realCategories = extractCategoriesFromSimulation(simulation.selected_suppliers);
              } else if (event?.suppliers && event.suppliers.length > 0) {
                // Extract categories from event suppliers
                realCategories = [...new Set(event.suppliers.map(s => s.supplier_service).filter(Boolean))];
              }

              // Save context to preserve cart state when returning from details
              saveCacheData({
                searchData: {
                  selectedCategories: realCategories.length > 0 ? realCategories : ['salgados', 'doces', 'decoracao', 'descartaveis'],
                  guests: displayData.guest_count.toString(),
                  budget: displayData.total_value.toString(),
                  date: new Date(displayData.event_date),
                  cep: displayData.cep || ''
                },
                returnFromDetails: true,
                simulationId: simulationId
              });
            }
            navigate('/resultados-busca');
          }} className="bg-white text-gray-800 hover:bg-gray-50 border border-gray-200 px-6 py-3 rounded-lg font-medium text-lg shadow-sm">
              Continuar simulação
            </Button>
            
            <h1 className="text-xl md:text-2xl font-bold text-center flex-1 px-4 md:px-8 py-4">Resumo do Pedido</h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Event Info & Selected Items */}
            <div className="lg:col-span-2 space-y-6">
              {/* Event Information */}
              <Card className="border border-gray-200 shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2 text-orange-500 mb-2">
                    <Calendar className="h-5 w-5" />
                    <span className="font-semibold text-lg">Informações do Evento</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {displayData.cep && <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        <span>CEP: {displayData.cep}</span>
                      </div>}
                    
                    <div className="flex items-center gap-2 text-gray-600">
                      <Users className="h-4 w-4" />
                      <span>{displayData.guest_count} convidados</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar className="h-4 w-4" />
                      <span>{formatDate(displayData.event_date)}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-gray-600">
                      <DollarSign className="h-4 w-4" />
                      <span>Orçamento: {formatCurrency(displayData.total_value)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Selected Items - Improved Organization */}
              <Card className="border border-gray-200 shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">🛒</span>
                      <span className="font-semibold text-lg text-black">Cardápio Selecionado</span>
                      <Badge variant="secondary" className="ml-2">
                        {selectedSuppliers.length} {selectedSuppliers.length === 1 ? 'item' : 'itens'}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedSuppliers.length === 0 ? <div className="text-center py-8 text-gray-500">
                      <span className="text-4xl mb-4 block">🛒</span>
                      <p>Nenhum item foi selecionado para esta simulação.</p>
                    </div> : <div className="space-y-6">
                      {(() => {
                    // Normalize category function
                    const normalizeCategory = (category: string): string => {
                      const normalizedMap: {
                        [key: string]: string;
                      } = {
                        'buffet': 'salgados',
                        'salgados': 'salgados',
                        'doces_gourmet': 'doces',
                        'bolos': 'doces',
                        'doces': 'doces',
                        'decoracao': 'decoracao',
                        'descartaveis': 'descartaveis'
                      };
                      const lower = category?.toLowerCase() || '';
                      const normalized = normalizedMap[lower] || lower || 'outros';
                      return normalized;
                    };

                    // Group items by category
                    const groupedItems = selectedSuppliers.reduce((acc, item, index) => {
                      const originalCategory = item?.category || 'outros';
                      const normalizedCategory = normalizeCategory(originalCategory);
                      if (!acc[normalizedCategory]) acc[normalizedCategory] = [];
                      acc[normalizedCategory].push(item);
                      return acc;
                    }, {} as {
                      [key: string]: SelectedSupplier[];
                    });

                    // Define category order and filter existing ones
                    const categoryOrder = ['salgados', 'doces', 'decoracao', 'descartaveis'];
                    const categories = categoryOrder.filter(cat => groupedItems[cat] && groupedItems[cat].length > 0);
                    return categories.length === 0 ? <p className="text-center text-gray-500 py-4">Nenhuma categoria encontrada.</p> : categories.map((category, categoryIndex) => <div key={category} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                              {/* Category Header - More prominent */}
                              <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-orange-100 to-yellow-100 flex items-center justify-center">
                                    <span className="text-xl">{getCategoryIcon(category)}</span>
                                  </div>
                                  <div>
                                    <h3 className="font-bold text-xl text-gray-800">
                                      {getCategoryDisplayName(category)}
                                    </h3>
                                    <p className="text-sm text-gray-500">
                                      {groupedItems[category].length} {groupedItems[category].length === 1 ? 'item selecionado' : 'itens selecionados'}
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-bold text-green-600">
                                    {formatCurrency(groupedItems[category].reduce((total, item) => total + (item.totalPrice || item.price || 0), 0))}
                                  </p>
                                  <p className="text-xs text-gray-500">Total da categoria</p>
                                </div>
                              </div>
                              
                              {/* Items List - Better organized */}
                              <div className="space-y-3">
                                {groupedItems[category].map((item, itemIndex) => {
                          // Special formatting for Salgados category
                          if (category === 'salgados') {
                            return <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                         <div className="flex items-start gap-4">
                                           <ItemThumbnail imageUrl={item.image_url} itemName={item.name} category="salgados" item={item} />
                                           
                                           <div className="flex-1 min-w-0">
                                             <div className="space-y-2">
                                               <div className="flex items-start justify-between">
                                                 <div className="flex-1">
                                                   <h4 className="font-semibold text-lg text-gray-900 mb-1">
                                                     <SupplierNameDisplay item={item} />
                                                   </h4>
                                                   <p className="font-medium text-base text-gray-700 mb-2">
                                                     {item.name}
                                                   </p>
                                                     <ProductDescriptionDisplay item={item} />
                                                 </div>
                                                 <Button variant="ghost" size="sm" onClick={() => handleRemoveItem(item.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 ml-2 flex-shrink-0">
                                                   <Trash2 className="h-4 w-4" />
                                                 </Button>
                                               </div>
                                               
                                               <div className="bg-white rounded-md p-3 border border-gray-200">
                                                 <div className="flex items-center justify-between">
                                                   <div>
                                                     <p className="text-sm font-medium text-gray-700">
                                                       Valor por pessoa: R$ {((item.totalPrice || item.price || 0) / (simulation?.guests || 1)).toFixed(2)}
                                                     </p>
                                                     <p className="text-xs text-gray-500">
                                                       Para {simulation?.guests || 1} convidados
                                                     </p>
                                                   </div>
                                                   <p className="text-sm font-medium text-gray-700">
                                                     {formatCurrency(item.totalPrice || item.price || 0)}
                                                   </p>
                                                 </div>
                                               </div>
                                             </div>
                                           </div>
                                         </div>
                                       </div>;
                          }

                          // Default formatting for other categories - Also improved
                          const itemName = (() => {
                            if (item.category === 'doces' && item.size && item.flavor) {
                              // Cake - create full name with all details, NO quantity in title
                              const baseName = item.name || 'Bolo';

                              // Check if size is already in the name to avoid duplication
                              return baseName.toLowerCase().includes(item.size.toLowerCase()) ? baseName : `${baseName} ${item.size}`;
                            } else if ((item.category === 'doces' || item.category === 'doces_gourmet') && item.quantity && !item.flavor) {
                              // Doces Gourmet - mostrar apenas o nome, quantidade vai nas características
                              return item.name;
                            } else if (item.category === 'decoracao' && (item.product || item.sub_product)) {
                              // Decoração - mostrar produto + subproduto no título
                              const productName = item.product || '';
                              const subProductName = item.sub_product || '';
                              const combinedName = [productName, subProductName].filter(Boolean).join(' ');
                              const unit = item.quantity === 1 ? 'unidade' : 'unidades';
                              return combinedName ? `${combinedName} - ${item.quantity} ${unit}` : `${item.name} - ${item.quantity} ${unit}`;
                            } else if (item.quantity && item.quantity >= 1) {
                              // Para todas as outras categorias, sempre mostrar quantidade
                              const unit = item.quantity === 1 ? 'unidade' : 'unidades';
                              return `${item.name} - ${item.quantity} ${unit}`;
                            }
                            return item.name;
                          })();

                          // Get characteristics for each category
                          const characteristics = (() => {
                            const chars = [];

                            // Always show quantity for doces and doces_gourmet in characteristics
                            if (item.quantity && (item.category === 'doces' && !item.flavor || item.category === 'doces_gourmet')) {
                              const unit = item.quantity === 1 ? 'unidade' : 'unidades';
                              chars.push(`Quantidade: ${item.quantity} ${unit}`);
                            } else if (item.quantity && item.quantity > 1 && item.category !== 'doces') {
                              // For other categories, show quantity only if greater than 1
                              const unit = item.quantity === 1 ? 'unidade' : 'unidades';
                              chars.push(`Quantidade: ${item.quantity} ${unit}`);
                            }
                            if (item.category === 'descartaveis') {
                              if (item.color) chars.push(`Cor: ${item.color}`);
                              if (item.size) chars.push(`Tamanho: ${item.size}`);
                              if (item.seller) chars.push(`Vendedor: ${item.seller}`);
                              if (item.material) chars.push(`Material: ${item.material}`);
                              if (item.sub_product) chars.push(`Sub-produto: ${item.sub_product}`);
                              return chars;
                            } else if (item.category === 'decoracao') {
                              if (item.color) chars.push(`Cor: ${item.color}`);
                              if (item.size) chars.push(`Tamanho: ${item.size}`);
                              if (item.seller) chars.push(`Vendedor: ${item.seller}`);
                              if (item.material) chars.push(`Material: ${item.material}`);
                              return chars;
                            } else if (item.category === 'doces' && item.flavor) {
                              // Cakes - don't show quantity in characteristics for cakes
                              if (item.size) chars.push(`Tamanho: ${item.size}`);
                              if (item.flavor) chars.push(`Sabor: ${item.flavor}`);
                              if (item.filling) chars.push(`Recheio: ${item.filling}`);
                              if (item.filling2) chars.push(`2º Recheio: ${item.filling2}`);
                              if (item.decoration) chars.push(`Decoração: ${item.decoration}`);
                              if (item.colors) chars.push(`Cores: ${item.colors}`);
                              return chars;
                            } else if (item.category === 'doces' && !item.flavor && item.seller) {
                              // Doces Gourmet - don't show quantity in characteristics either, it's in the title or not needed
                              if (item.seller) chars.push(`Vendedor: ${item.seller}`);
                              if (item.size) chars.push(`Tamanho: ${item.size}`);
                              return chars;
                            }
                            return chars;
                          })();
                          return <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                     <div className="flex items-start justify-between">
                                       <div className="flex items-start gap-4 flex-1 min-w-0">
                                         <ItemThumbnail imageUrl={item.image_url} itemName={itemName} category={category} item={item} />
                                         
                                         <div className="flex-1 min-w-0">
                                           <h4 className="font-semibold text-lg text-gray-900 mb-1">
                                             {itemName}
                                           </h4>
                                          
                                          {characteristics.length > 0 && <div className="grid grid-cols-1 gap-1 mb-3">
                                              {characteristics.map((char, charIndex) => <p key={charIndex} className="text-sm text-gray-600 bg-white px-2 py-1 rounded border">
                                                  {char}
                                                </p>)}
                                            </div>}
                                         </div>
                                       </div>
                                       
                                       <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                                         <p className="text-sm text-black">
                                           {formatCurrency(item.totalPrice || item.price || 0)}
                                         </p>
                                         
                                         <Button variant="ghost" size="sm" onClick={() => handleRemoveItem(item.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                           <Trash2 className="h-4 w-4" />
                                         </Button>
                                       </div>
                                     </div>
                                   </div>;
                        })}
                            </div>
                            </div>);
                  })()}
                    </div>}
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Financial Summary */}
            <div className="space-y-6">
              {/* Summary Card */}
              <Card className="border border-gray-200 shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2 text-lime-dark mb-2">
                    <DollarSign className="h-5 w-5" />
                    <span className="font-semibold text-lg">Resumo Financeiro</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                     {(() => {
                    // Group by category for summary with proper normalization and ordering
                    const categoryTotals = selectedSuppliers.reduce((acc, supplier) => {
                      const normalizedMap: {
                        [key: string]: string;
                      } = {
                        'buffet': 'salgados',
                        'salgados': 'salgados',
                        'doces_gourmet': 'doces',
                        'bolos': 'doces',
                        'doces': 'doces',
                        'decoracao': 'decoracao',
                        'descartaveis': 'descartaveis'
                      };
                      const originalCategory = supplier?.category || 'outros';
                      const cat = normalizedMap[originalCategory.toLowerCase()] || originalCategory.toLowerCase() || 'outros';
                      if (!acc[cat]) acc[cat] = 0;
                      acc[cat] += supplier.totalPrice || supplier.price || 0;
                      return acc;
                    }, {} as Record<string, number>);

                    // Use the same category order: salgados, doces, decoracao, descartaveis
                    const categoryOrder = ['salgados', 'doces', 'decoracao', 'descartaveis'];
                    const orderedCategories = categoryOrder.filter(cat => categoryTotals[cat] && categoryTotals[cat] > 0);
                    return orderedCategories.map(category => <div key={category} className="flex justify-between items-center text-sm">
                           <span className="flex items-center gap-2">
                             <span>{getCategoryIcon(category)}</span>
                             {getCategoryDisplayName(category)}
                           </span>
                           <span className="font-medium">{formatCurrency(categoryTotals[category])}</span>
                         </div>);
                  })()}
                  </div>
                  
                  
                  
                  
                  
                  <div className="border-t pt-3">
                    <div className="flex justify-between items-center font-bold text-lg">
                      <span>Total Geral:</span>
                      <span className="text-lime-dark">{formatCurrency(calculateTotal())}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Button className="w-full bg-primary hover:bg-primary/90 text-white" onClick={async () => {
                    const simulationId = simulation?.id || event?.id;
                    if (simulationId) {
                      try {
                        const {
                          error
                        } = await supabase.from('event_simulations').update({
                          status: 'details'
                        } as any).eq('id', simulationId);
                        if (error) {
                          console.error('Error updating simulation status:', error);
                          toast.error('Erro ao atualizar status da simulação');
                          return;
                        }

                        // Redirecionar para login obrigatório antes do formulário da festa
                        navigate(`/infos-festa?requireLogin=true&simulationId=${simulationId}`);
                      } catch (error) {
                        console.error('Error updating simulation status:', error);
                        toast.error('Erro ao atualizar status da simulação');
                      }
                    } else {
                      navigate('/infos-festa?requireLogin=true');
                    }
                  }}>
                      Ir para detalhes da Festa
                    </Button>
                    
                    <Button variant="outline" className="w-full" onClick={() => window.print()}>
                      Imprimir Resumo
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>;
};
export default EventDetailsPage;