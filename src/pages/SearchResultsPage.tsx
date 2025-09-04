import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FixedPagination } from "@/components/FixedPagination";
import { Toaster } from "sonner";
import { getSupplierRecommendations } from "@/components/event-simulator/utils/supplier/supplierApi";
import { SupplierOption } from "@/components/event-simulator/types/supplierTypes";
import { Loader2, Calendar, Users, DollarSign, MapPin, Filter, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, ShoppingCart, Edit2, Check, X } from "lucide-react";

import { saveSimulationForPayment } from "@/services/simulationService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { fetchCEPInfo } from "@/components/event-simulator/utils/apiService";
import { getCategoryName } from "@/components/event-simulator/utils/formatters";
import EventFiltersForm, { EventFiltersData } from "@/components/EventFiltersForm";
import EventCategoryStatus from "@/components/EventCategoryStatus";
import { CategorySteps } from "@/components/CategorySteps";
import { Utensils, Cake, Palette, Package } from "lucide-react";
import { SupplierCard } from "@/components/event-simulator/components/supplier/SupplierCard";
import { SupplierGridView } from "@/components/event-simulator/components/SupplierGridView";
import { calculateSupplierPrice } from "@/components/event-simulator/utils/supplier/priceUtils";
import { saveEventSimulation } from "@/components/event-simulator/utils/apiService";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { EventData } from "@/components/event-simulator/types";
import { DisposableProductSelector } from "@/components/event-simulator/components/DisposableProductSelector";
import { DisposableProductWithQuantity } from "@/components/event-simulator/utils/disposableProductsApi";
import { DecorationProductsManager, DecorationProductsManagerRef } from "@/components/event-simulator/components/DecorationProductsManager";
import { DisposableProductsManager, DisposableProductsManagerRef } from "@/components/event-simulator/components/DisposableProductsManager";
import SweetsPersonalizer from "@/components/event-simulator/components/SweetsPersonalizer";
import { DisposableProduct } from "@/components/event-simulator/types/disposableTypes";
import { ProductsContainer } from "@/components/event-simulator/components/ProductsContainer";

// Interface estendida para produtos descartáveis com quantidade
interface DisposableProductWithInfo extends DisposableProduct {
  quantity?: number;
  totalPrice?: number;
  suppliers?: {
    id?: string;
    name: string;
  };
}
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CartSidebar } from "@/components/cart/CartSidebar";
import { FloatingCartButton } from "@/components/cart/FloatingCartButton";
import { saveCacheData, loadCacheData, clearCacheData, getSessionId } from "@/utils/sessionStorage";
import { safeParsePrice, calculateSafeTotal } from "@/components/event-simulator/utils/priceUtils";
import { supabase } from "@/integrations/supabase/client";
import { persistSelectionToDatabase, formatMonetaryValue } from "@/utils/persistSimulation";
import { optimizeSelectedSuppliers } from "@/utils/supplierJsonOptimizer";
import { formatDateForStorage, parseDateFromStorage, formatDateForDisplay, normalizeDate } from "@/utils/dateUtils";
import { usePlatformTax } from "@/hooks/usePlatformTax";
import { applyPlatformTaxToSelectedSuppliers } from "@/utils/priceWithTax";

// Interface para representar uma variante selecionada de produto descartável
interface SelectedDisposableVariant {
  id: string;
  product_id: string;
  product_name: string;
  sub_product?: string | null;
  seller?: string | null;
  supplier_id?: string | null;
  product_code?: string | null;
  material?: string | null;
  color?: string | null;
  size?: string | null;
  units?: number | null;
  price: number;
  quantity: number;
  totalPrice: number;
}

const SearchResultsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Hook para taxa da plataforma
  const { platformTax, isLoading: isPlatformTaxLoading } = usePlatformTax();
  
  // Ref para scroll suave na mudança de categorias
  const filtersRef = useRef<HTMLDivElement>(null);
  // Ref para scroll para a seção de CategorySteps
  const categoryStepsRef = useRef<HTMLDivElement>(null);
  
  const [suppliers, setSuppliers] = useState<{ [key: string]: SupplierOption[] }>({});
  const [loading, setLoading] = useState(true);
  const [searchData, setSearchData] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedSuppliers, setSelectedSuppliers] = useState<{ [key: string]: SupplierOption[] }>({});
  const [selectedDisposableProducts, setSelectedDisposableProducts] = useState<SelectedDisposableVariant[]>([]);
  const [selectedDecorationItems, setSelectedDecorationItems] = useState<any[]>([]);
  const [selectedDisposableItems, setSelectedDisposableItems] = useState<DisposableProductWithInfo[]>([]);
  const [tempSelectedCategories, setTempSelectedCategories] = useState<string[]>([]);
  const [selectedSweetsItems, setSelectedSweetsItems] = useState<any[]>([]);
  const [selectedCakeItems, setSelectedCakeItems] = useState<any[]>([]);
  const [currentViewingCategory, setCurrentViewingCategory] = useState<string>("");
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [sweetsCurrentView, setSweetsCurrentView] = useState<'main' | 'cake' | 'gourmet'>('main');
  const [simulationId, setSimulationId] = useState<string | null>(null);
  
  // Estados para controlar carregamento e timing
  const [isLoadingSimulation, setIsLoadingSimulation] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const lastSavedData = useRef<any>(null);
  
  // Manager refs for external sync
  const decorationManagerRef = useRef<DecorationProductsManagerRef>(null);
  const disposableManagerRef = useRef<DisposableProductsManagerRef>(null);
  
  // Estados para edição dos critérios de busca
  const [isEditingCep, setIsEditingCep] = useState(false);
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [isEditingGuests, setIsEditingGuests] = useState(false);
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  
  // Estados temporários para edição
  const [editCep, setEditCep] = useState("");
  const [editDate, setEditDate] = useState<Date | undefined>(undefined);
  const [editGuests, setEditGuests] = useState("");
  const [editBudget, setEditBudget] = useState("");
  
  // Estado para carregamento de CEP
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  
  // Ref to track last execution times for debouncing
  const lastExecutionRef = useRef<{[key: string]: number}>({});
  
  // Estados para filtros de descartáveis
  const [selectedDisposableProductFilters, setSelectedDisposableProductFilters] = useState<string[]>([]);
  const [selectedDisposableColorFilters, setSelectedDisposableColorFilters] = useState<string[]>([]);
  const [selectedDecorationProductFilters, setSelectedDecorationProductFilters] = useState<string[]>([]);
  const [selectedDecorationColorFilters, setSelectedDecorationColorFilters] = useState<string[]>([]);
  
  // State para controlar a visibilidade da paginação fixa
  const [showFixedPagination, setShowFixedPagination] = useState(true);

  // Helper function to build complete selected_suppliers data - MEMOIZED with monetary formatting
  const buildSelectedSuppliersData = useMemo(() => {
    const data: any = {};
    
    // Add traditional suppliers by category with monetary formatting
    Object.entries(selectedSuppliers).forEach(([category, items]) => {
      if (Array.isArray(items) && items.length > 0) {
        data[category] = items.map(item => ({
          ...item,
          totalPrice: formatMonetaryValue(item.totalPrice),
          price: formatMonetaryValue(item.price),
          basePrice: formatMonetaryValue(item.basePrice),
          pricePerPerson: formatMonetaryValue(item.pricePerPerson),
          priceAdditionalHour: formatMonetaryValue(item.priceAdditionalHour),
          specialPrice: item.specialPrice ? item.specialPrice.map((range: any) => ({
            ...range,
            pricePerPerson: formatMonetaryValue(range.pricePerPerson)
          })) : item.specialPrice
        }));
      }
    });
    
    // Add disposable products with monetary formatting
    if (selectedDisposableProducts.length > 0) {
      data.descartaveis = selectedDisposableProducts.map(item => ({
        ...item,
        price: formatMonetaryValue(item.price),
        totalPrice: formatMonetaryValue(item.totalPrice)
      }));
    }
    
    // Add decoration items with monetary formatting
    if (selectedDecorationItems.length > 0) {
      data.decoracao = selectedDecorationItems.map(item => ({
        ...item,
        price: formatMonetaryValue(item.price),
        totalPrice: formatMonetaryValue(item.totalPrice)
      }));
    }
    
    // Add sweets and cakes together as 'doces' with monetary formatting
    if (selectedSweetsItems.length > 0 || selectedCakeItems.length > 0) {
      const allSweets = [
        ...selectedSweetsItems.map(item => ({
          ...item,
          price: formatMonetaryValue(item.price),
          totalPrice: formatMonetaryValue(item.totalPrice)
        })),
        ...selectedCakeItems.map(item => ({
          ...item,
          price: formatMonetaryValue(item.price),
          totalPrice: formatMonetaryValue(item.totalPrice)
        }))
      ];
      data.doces = allSweets;
    }
    
    return data;
  }, [selectedSuppliers, selectedDisposableProducts, selectedDecorationItems, selectedSweetsItems, selectedCakeItems]);

  // Save to cache function (on-demand only)
  const saveToCache = useCallback(async (trigger?: string) => {
    if (!dataLoaded) return;
    
    console.log(`💾 Save triggered by: ${trigger}`);
    
    // Save to session storage immediately
    saveCacheData({
      selectedSuppliers,
      selectedDisposableProducts,
      selectedDecorationItems,
      selectedSweetsItems,
      selectedCakeItems
    });
    
    // Save to database if simulation exists
    if (simulationId && user?.id) {
      try {
        const updateData = {
          selected_suppliers: optimizeSelectedSuppliers(buildSelectedSuppliersData, parseInt(searchData.guests)),
          selected_categories: tempSelectedCategories,
          updated_at: new Date().toISOString(),
          updated_by: user.id
        };
        
        const { error } = await supabase
          .from('event_simulations')
          .update(updateData)
          .eq('id', simulationId);
          
        if (!error) {
          lastSavedData.current = { selected_suppliers: optimizeSelectedSuppliers(buildSelectedSuppliersData, parseInt(searchData.guests)), selected_categories: tempSelectedCategories };
          console.log(`✅ Database updated successfully for trigger: ${trigger}`);
        }
      } catch (error) {
        console.error(`❌ Error saving to database for trigger ${trigger}:`, error);
      }
    }
  }, [dataLoaded, selectedSuppliers, selectedDisposableProducts, selectedDecorationItems, selectedSweetsItems, selectedCakeItems, buildSelectedSuppliersData, tempSelectedCategories, simulationId, user?.id]);

  // Função para detectar se o usuário está próximo ao final da página
  useEffect(() => {
    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      
      // Se o usuário estiver a 300px do final da página, esconde a paginação fixa
      const isNearBottom = scrollTop + windowHeight >= documentHeight - 300;
      setShowFixedPagination(!isNearBottom);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Function to load simulation data from database - FIXED DATE HANDLING
  const loadSimulationData = async (simulationId: string) => {
    try {
      setIsLoadingSimulation(true);
      setDataLoaded(false);
      setLoading(true);
      
      const { data: simulation, error } = await supabase
        .from('event_simulations')
        .select('*')
        .eq('id', simulationId)
        .single();

      if (error) {
        console.error('Error loading simulation:', error);
        return;
      }

      if (simulation) {
        // Parse the event date using our date utility - FIXED
        const eventDate = parseDateFromStorage(simulation.event_date);
        
        // FIXED PRIORITY ORDER - Now prioritizing categories extracted from selected_suppliers
        let selectedCategories = [];
        
        // Helper function to extract categories from selected_suppliers
        const extractCategoriesFromSelectedSuppliers = (selectedSuppliersData: any) => {
          if (!selectedSuppliersData) return [];
          
          const parsedData = typeof selectedSuppliersData === 'string' 
            ? JSON.parse(selectedSuppliersData) 
            : selectedSuppliersData;
          
          return Object.keys(parsedData || {}).filter(category => {
            const items = parsedData[category];
            return Array.isArray(items) && items.length > 0;
          });
        };

        // PRIORITY 1: Extract from selected_suppliers (source of truth for saved items)
        const categoriesFromSuppliers = extractCategoriesFromSelectedSuppliers(simulation.selected_suppliers);
        
        if (categoriesFromSuppliers.length > 0) {
          selectedCategories = categoriesFromSuppliers;
          console.log('✅ Using categories extracted from selected_suppliers (priority 1):', selectedCategories);
        } else if (simulation.selected_categories && simulation.selected_categories.length > 0) {
          // PRIORITY 2: Use selected_categories field as fallback
          selectedCategories = simulation.selected_categories;
          console.log('⚠️ Using categories from selected_categories field (priority 2):', selectedCategories);
        } else {
          // PRIORITY 3: Default fallback
          selectedCategories = ['salgados', 'doces', 'decoracao', 'descartaveis'];
          console.log('🔄 Using default categories (priority 3):', selectedCategories);
        }
        
        // Set search data with determined categories - FIXED DATE
        const searchData = {
          selectedCategories,
          guests: simulation.guests.toString(),
          budget: simulation.budget.toString(),
          date: eventDate, // Now using properly parsed date
          cep: simulation.cep || ''
        };
        
        setSearchData(searchData);
        setTempSelectedCategories(searchData.selectedCategories);
        
        // Parse selected suppliers from the simulation
        if (simulation.selected_suppliers) {
          const selectedSuppliersData = typeof simulation.selected_suppliers === 'string' 
            ? JSON.parse(simulation.selected_suppliers) 
            : simulation.selected_suppliers;
            
          // Reconstruct the selected items state
          const newSelectedSuppliers: { [key: string]: any[] } = {};
          const newSelectedDisposableProducts: any[] = [];
          const newSelectedDecorationItems: any[] = [];
          const newSelectedSweetsItems: any[] = [];
          const newSelectedCakeItems: any[] = [];
          
          console.log('🗃️ LOADING SIMULATION DATA - selectedSuppliersData:', selectedSuppliersData);
          
          Object.entries(selectedSuppliersData).forEach(([category, items]: [string, any]) => {
            console.log(`📂 Processando categoria: ${category}, items:`, items);
            
            if (category === 'descartaveis') {
              // ✅ Simplificar normalização - apenas garantir quantity
              const normalizedDisposableItems = (Array.isArray(items) ? items : []).map(item => {
                console.log('🔧 Normalizando disposable item (mínimo):', item);
                const normalized = {
                  ...item, // MANTER EXATAMENTE como está no banco
                  quantity: item.quantity || 1
                };
                console.log('🔧 Item normalizado:', normalized);
                return normalized;
              });
              console.log('✅ Disposable items normalizados FINAL:', normalizedDisposableItems);
              newSelectedDisposableProducts.push(...normalizedDisposableItems);
            } else if (category === 'decoracao') {
              // ✅ Simplificar normalização - apenas garantir quantity  
              const normalizedDecorationItems = (Array.isArray(items) ? items : []).map(item => {
                console.log('🔧 Normalizando decoration item (mínimo):', item);
                const normalized = {
                  ...item, // MANTER EXATAMENTE como está no banco
                  quantity: item.quantity || 1
                };
                console.log('🔧 Item normalizado:', normalized);
                return normalized;
              });
              console.log('✅ Decoration items normalizados FINAL:', normalizedDecorationItems);
              newSelectedDecorationItems.push(...normalizedDecorationItems);
            } else if (category === 'doces') {
              // Separate cakes from other sweets
              const itemsArray = Array.isArray(items) ? items : [];
              itemsArray.forEach(item => {
                if (item.type === 'bolo') {
                  newSelectedCakeItems.push(item);
                } else {
                  newSelectedSweetsItems.push(item);
                }
              });
            } else {
              // ✅ CORREÇÃO PARA SALGADOS - Processar estruturas complexas
              console.log(`🔧 Processando categoria tradicional: ${category}`);
              
              if (Array.isArray(items)) {
                // ✅ VERIFICAR SE É ESTRUTURA DE SALGADOS (array de suppliers com items)
                if (items.length > 0 && items[0].items && Array.isArray(items[0].items)) {
                  // Estrutura de salgados: array de suppliers com items
                  console.log(`🔧 ${category} detectada estrutura de suppliers com items:`, items);
                  const flattenedItems: any[] = [];
                  items.forEach((supplier: any) => {
                    if (supplier.items && Array.isArray(supplier.items)) {
                      const itemsWithSupplier = supplier.items.map((item: any) => ({
                        ...item,
                        description: item.description, // ✅ Garantir que description seja preservada
                        supplier_id: supplier.id,
                        supplier_name: supplier.name,
                        supplier_email: supplier.contact_email,
                        supplier_phone: supplier.contact_phone,
                        supplier_logo: supplier.logo_url
                      }));
                      flattenedItems.push(...itemsWithSupplier);
                    }
                  });
                  console.log(`✅ ${category} estrutura de salgados achatada:`, flattenedItems);
                  newSelectedSuppliers[category] = flattenedItems;
                } else {
                  // Array direto de itens (outras categorias)
                  console.log(`✅ ${category} é array direto:`, items);
                  newSelectedSuppliers[category] = items;
                }
              } else if (items && typeof items === 'object') {
                // Se é um objeto (possível estrutura otimizada), processar
                console.log(`🔧 ${category} é objeto, processando estrutura:`, items);
                
                // Verificar se tem fornecedores como chaves UUID
                const supplierKeys = Object.keys(items).filter(key => 
                  key.length > 10 && key.includes('-') // UUID pattern
                );
                
                if (supplierKeys.length > 0) {
                  // Estrutura otimizada por supplier_id
                  const flattenedItems: any[] = [];
                  supplierKeys.forEach(supplierId => {
                    const supplierData = items[supplierId];
                    if (supplierData && supplierData.items && Array.isArray(supplierData.items)) {
                      // Adicionar supplier_id aos itens se não existir
                      const itemsWithSupplier = supplierData.items.map((item: any) => ({
                        ...item,
                        supplier_id: item.supplier_id || supplierId,
                        supplier_name: item.supplier_name || supplierData.name
                      }));
                      flattenedItems.push(...itemsWithSupplier);
                    }
                  });
                  console.log(`✅ ${category} estrutura otimizada processada:`, flattenedItems);
                  newSelectedSuppliers[category] = flattenedItems;
                } else {
                  // Possível objeto único, converter para array
                  console.log(`🔧 ${category} objeto único, convertendo para array`);
                  newSelectedSuppliers[category] = [items];
                }
              } else {
                // Fallback seguro
                console.log(`⚠️ ${category} formato não reconhecido, usando array vazio`);
                newSelectedSuppliers[category] = [];
              }
            }
          });
          
          // Update all states
          console.log('📝 SETTING STATES:');
          console.log('📝 newSelectedSuppliers:', newSelectedSuppliers);
          console.log('📝 newSelectedDisposableProducts:', newSelectedDisposableProducts);
          console.log('📝 newSelectedDecorationItems:', newSelectedDecorationItems);
          console.log('📝 newSelectedSweetsItems:', newSelectedSweetsItems);
          console.log('📝 newSelectedCakeItems:', newSelectedCakeItems);
          
          setSelectedSuppliers(newSelectedSuppliers);
          setSelectedDisposableProducts(newSelectedDisposableProducts);
          // Set disposable items for the manager component
          setSelectedDisposableItems(newSelectedDisposableProducts);
          setSelectedDecorationItems(newSelectedDecorationItems);
          setSelectedSweetsItems(newSelectedSweetsItems);
          setSelectedCakeItems(newSelectedCakeItems);
          
          // Set current category based on categories with selected items
          const categoriesWithItems = [];
          if (Object.keys(newSelectedSuppliers).length > 0) {
            categoriesWithItems.push(...Object.keys(newSelectedSuppliers));
          }
          if (newSelectedDisposableProducts.length > 0) {
            categoriesWithItems.push('descartaveis');
          }
          if (newSelectedDecorationItems.length > 0) {
            categoriesWithItems.push('decoracao');
          }
          if (newSelectedSweetsItems.length > 0 || newSelectedCakeItems.length > 0) {
            categoriesWithItems.push('doces');
          }
          
          // Set current viewing category to first category with items, or first available category
          const firstCategoryWithItems = searchData.selectedCategories.find(cat => categoriesWithItems.includes(cat));
          setCurrentViewingCategory(firstCategoryWithItems || searchData.selectedCategories[0]);
          
          console.log('✅ Estados definidos, categorias com itens:', categoriesWithItems);
          console.log('✅ Categoria atual definida:', firstCategoryWithItems || searchData.selectedCategories[0]);
        }
        
        // Load the supplier results for display - FIXED DATE FORMAT
        await loadSearchResults(
          searchData.selectedCategories,
          parseInt(searchData.guests),
          parseInt(searchData.budget),
          formatDateForStorage(eventDate), // Use proper format for API
          searchData.cep
        );
        
        console.log('✅ Loaded simulation data successfully:', simulation);
        
        // ✅ Forçar atualização do total após carregamento
        setTimeout(() => {
          console.log('🔄 Forçando atualização do carrinho após carregamento...');
          saveToCache('simulation-loaded');
        }, 100);
        
        // ✅ Sinalizar que dados foram carregados
        setDataLoaded(true);
      }
    } catch (error) {
      console.error('❌ Error loading simulation data:', error);
    } finally {
      setIsLoadingSimulation(false);
      setLoading(false);
    }
  };

  const loadSearchResults = async (categories: string[], guests: number, budget: number, dateStr: string, cep: string) => {
    try {
      setLoading(true);
      
      // AGUARDAR que a taxa da plataforma seja carregada antes de prosseguir
      if (isPlatformTaxLoading) {
        console.log('⏳ Aguardando carregamento da taxa da plataforma...');
        return; // Não fazer nada se ainda estiver carregando
      }

      // Parse date properly with fallback
      const eventDate = dateStr ? parseDateFromStorage(dateStr) : (() => {
        const defaultDate = new Date();
        defaultDate.setDate(defaultDate.getDate() + 15);
        return defaultDate;
      })();

      // Ensure categories are in the correct order: salgados, doces, decoracao, descartaveis
      const orderedCategories = ['salgados', 'doces', 'decoracao', 'descartaveis'].filter(cat => categories.includes(cat));

      setSearchData({
        selectedCategories: orderedCategories,
        guests: guests.toString(),
        budget: budget.toString(),
        date: eventDate, // Properly parsed date object
        cep: cep
      });

      // Create event data for API calls - FIXED DATE FORMAT
      const eventData: EventData = {
        guests: guests.toString(),
        budget: budget.toString(),
        eventType: 'festa',
        selectedCategories: orderedCategories,
        date: formatDateForStorage(eventDate), // Use consistent date format
        location: {
          city: 'São Paulo',
          state: 'SP'
        }
      };

      console.log(`🔍 [loadSearchResults] Carregando resultados com taxa da plataforma: ${platformTax}%`);

      // Fetch real supplier data using the API
      const suppliersResult = await getSupplierRecommendations(eventData, orderedCategories);
      
      // SEMPRE aplicar taxa da plataforma aos valores dos fornecedores
      let processedSuppliers = suppliersResult;
      if (platformTax > 0) {
        console.log(`💰 Aplicando taxa da plataforma de ${platformTax}% aos fornecedores`, suppliersResult);
         // Aplicar taxa da plataforma aos valores calculados dos fornecedores
          Object.entries(suppliersResult).forEach(([category, suppliers]: [string, any]) => {
            if (Array.isArray(suppliers)) {
              suppliers.forEach((supplier: any) => {
                // Preservar preços originais ANTES da aplicação da taxa
                supplier.originalPricePerPerson = supplier.pricePerPerson;
                supplier.originalTotalPrice = supplier.totalPrice;
                
                // SEMPRE recalcular com taxa usando função que considera ranges e taxa
                const guestCount = guests; // Usar o valor atual de convidados
                supplier.totalPrice = calculateSupplierPrice(supplier, guestCount, eventData, platformTax);
                supplier.pricePerPerson = supplier.totalPrice / guestCount;
                
                console.log(`💰 Fornecedor ${supplier.name}: Original ${supplier.originalTotalPrice} -> Com taxa ${supplier.totalPrice}`);
              });
            }
          });
        console.log('💰 Fornecedores com taxa aplicada:', processedSuppliers);
      }
      
      setSuppliers(processedSuppliers);
      
      // Set the first category as current viewing category for simulation
      if (orderedCategories.length > 0) {
        setCurrentViewingCategory(orderedCategories[0]);
      }
    } catch (error) {
      console.error("Error loading search results:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // AGUARDAR que a taxa da plataforma seja carregada antes de prosseguir
    if (isPlatformTaxLoading) {
      console.log('⏳ Aguardando carregamento da taxa da plataforma antes de carregar resultados...');
      return;
    }
    
    // Check for simulationId first (from HeroSection or URL)
    const urlSimulationId = searchParams.get('simulationId');
    const cachedData = loadCacheData();
    const cachedSimulationId = cachedData?.simulationId;
    
    console.log('🔍 Checking for simulationId:', { 
      urlSimulationId, 
      cachedSimulationId, 
      platformTax,
      searchParams: Object.fromEntries(searchParams.entries()) 
    });
    
    if (urlSimulationId || cachedSimulationId) {
      const finalSimulationId = urlSimulationId || cachedSimulationId;
      console.log('✅ Found simulationId, loading simulation data:', finalSimulationId);
      setSimulationId(finalSimulationId);
      saveCacheData({ simulationId: finalSimulationId });
      loadSimulationData(finalSimulationId);
    } else if (cachedData && cachedData.searchData) {
      // Check if returning from details page with simulation data
      if (cachedData.returnFromDetails && cachedData.simulationId) {
        console.log('🔄 Returning from details page, loading simulation data...');
        saveCacheData({ returnFromDetails: false });
        setSimulationId(cachedData.simulationId);
        loadSimulationData(cachedData.simulationId);
      } else {
        // Restore from cache normally (fallback for old flow)
        setSearchData(cachedData.searchData);
        setSelectedSuppliers(cachedData.selectedSuppliers || {});
        setSelectedDisposableProducts(cachedData.selectedDisposableProducts || []);
        setSelectedDisposableItems(cachedData.selectedDisposableItems || []);
        setSelectedDecorationItems(cachedData.selectedDecorationItems || []);
        setSelectedSweetsItems(cachedData.selectedSweetsItems || []);
        setSelectedCakeItems(cachedData.selectedCakeItems || []);
        setCurrentViewingCategory(cachedData.currentViewingCategory || '');
        setTempSelectedCategories(cachedData.searchData.selectedCategories);
        
        console.log('Restored data from cache:', cachedData);
        
        // Still load results to ensure we have the supplier data
        loadSearchResults(
          cachedData.searchData.selectedCategories,
          parseInt(cachedData.searchData.guests),
          parseInt(cachedData.searchData.budget),
          cachedData.searchData.date.toISOString(),
          cachedData.searchData.cep
        );
      }
    } else {
      // Extract search parameters normally (fallback for old flow)
      const categories = searchParams.get('categories')?.split(',') || [];
      const guests = parseInt(searchParams.get('guests') || '20');
      const budget = parseInt(searchParams.get('budget') || '2000');
      const dateStr = searchParams.get('date') || '';
      const cep = searchParams.get('cep') || '';

      // Use existing searchData.date if available and dateStr is empty
      const finalDateStr = dateStr || (searchData.date ? formatDateForStorage(new Date(searchData.date)) : '');
      
      loadSearchResults(categories, guests, budget, finalDateStr, cep);
      setTempSelectedCategories(categories);
    }
  }, [searchParams, isPlatformTaxLoading, platformTax]);

  const handleEditToggle = () => {
    setIsEditing(!isEditing);
  };

  // Unified function to clear all selections
  const clearAllSelections = () => {
    setSelectedSuppliers({});
    setSelectedDisposableProducts([]);
    setSelectedDecorationItems([]);
    setSelectedDisposableItems([]);
    setSelectedSweetsItems([]);
    setSelectedCakeItems([]);
    setCurrentViewingCategory("");
    clearCacheData();
  };

  const handleFormSubmit = async (formData: EventFiltersData) => {
    // Clear all previous selections when updating filters
    clearAllSelections();
    
    // Update simulation with new selected categories if we have a simulationId
    if (simulationId) {
      try {
        console.log('🔄 Updating simulation categories:', formData.selectedCategories, 'for simulationId:', simulationId);
        console.log('🔄 Current user:', user?.id);
        
        // Get session ID for anonymous users  
        const sessionId = getSessionId();
        console.log('🔄 Current sessionId:', sessionId);
        
        const updateData: any = { 
          selected_categories: formData.selectedCategories,
          guests: formData.guestCount,
          budget: formData.budget,
          event_date: formData.date!.toISOString(),
          cep: formData.cep,
          updated_at: new Date().toISOString()
        };
        
        // Add user_id for authenticated users only
        if (user?.id) {
          updateData.updated_by = user.id;
        }
        
        console.log('🔄 Update data to be sent:', updateData);
        
        const { data, error } = await supabase
          .from('event_simulations')
          .update(updateData)
          .eq('id', simulationId)
          .select();
        
        if (error) {
          console.error('❌ Error updating simulation categories:', error);
          console.error('❌ Error details:', { 
            message: error.message, 
            details: error.details,
            hint: error.hint,
            code: error.code 
          });
          toast.error('Erro ao atualizar filtros da simulação');
        } else {
          console.log('✅ Simulation updated successfully:', data);
          
          // Update tempSelectedCategories to reflect the change
          setTempSelectedCategories(formData.selectedCategories);
          
          toast.success('Filtros atualizados com sucesso!');
        }
      } catch (error) {
        console.error('❌ Exception updating simulation categories:', error);
        toast.error('Erro inesperado ao atualizar filtros');
      }
    } else {
      console.warn('⚠️ No simulationId found, skipping database update');
      console.warn('⚠️ Current search params:', Object.fromEntries(searchParams.entries()));
      console.warn('⚠️ Cached data:', loadCacheData());
    }
    
    // Update URL params
    const params = new URLSearchParams({
      categories: formData.selectedCategories.join(','),
      guests: formData.guestCount.toString(),
      budget: formData.budget.toString(),
      date: formData.date!.toISOString(),
      cep: formData.cep
    });

    setSearchParams(params);
    setIsEditing(false);
    
    console.log('🔄 Filters updated, all selections cleared');
  };

  const handleSelectSupplier = useCallback((supplier: SupplierOption) => {
    // Prevent multiple rapid executions
    const now = Date.now();
    const lastExecutionKey = `supplier-${supplier.id}`;
    if (lastExecutionRef.current[lastExecutionKey] && (now - lastExecutionRef.current[lastExecutionKey]) < 500) {
      console.log('Debouncing supplier selection');
      return;
    }
    lastExecutionRef.current[lastExecutionKey] = now;

    // Map the supplier category to the current viewing category for proper storage
    const storageCategory = currentViewingCategory || supplier.category;
    const categorySuppliers = selectedSuppliers[storageCategory] || [];
    const isAlreadySelected = categorySuppliers.some(s => s.id === supplier.id);
    
    let newSelectedSuppliers;
    if (isAlreadySelected) {
      // Remove supplier if already selected
      newSelectedSuppliers = {
        ...selectedSuppliers,
        [storageCategory]: categorySuppliers.filter(s => s.id !== supplier.id)
      };
    } else {
      // Add supplier if not selected
      newSelectedSuppliers = {
        ...selectedSuppliers,
        [storageCategory]: [...categorySuppliers, supplier]
      };
    }
    
    setSelectedSuppliers(newSelectedSuppliers);
    
    // Trigger save after toast to prevent re-renders that could retrigger notification
    setTimeout(() => {
      saveToCache('supplier_selection');
    }, 100);
    
    console.log("Toggled supplier:", supplier);
  }, [selectedSuppliers, currentViewingCategory]);

  const handleRemoveSupplier = (categoryId: string, supplierId?: string) => {
    if (supplierId) {
      setSelectedSuppliers(prev => ({
        ...prev,
        [categoryId]: (prev[categoryId] || []).filter(s => s.id !== supplierId)
      }));
    } else {
      setSelectedSuppliers(prev => {
        const newSelectedSuppliers = { ...prev };
        delete newSelectedSuppliers[categoryId];
        return newSelectedSuppliers;
      });
    }
    
    console.log("Removed supplier from category:", categoryId);
    setCurrentViewingCategory(categoryId);
  };

  const handleRemoveCartItem = useCallback(async (category: string, itemId: string) => {
    // Prevent multiple rapid executions
    const now = Date.now();
    const removalKey = `remove-${category}-${itemId}`;
    if (lastExecutionRef.current[removalKey] && (now - lastExecutionRef.current[removalKey]) < 500) {
      console.log('🚨 Debouncing item removal');
      return;
    }
    lastExecutionRef.current[removalKey] = now;

    console.log(`🗑️ REMOVING ITEM FROM CART - Category: ${category}, ItemId: ${itemId}`);
    console.log('🗑️ Current selectedSweetsItems count:', selectedSweetsItems.length);
    console.log('🗑️ Current selectedCakeItems count:', selectedCakeItems.length);
    
    // Find item name before removal for notification
    let itemName = '';
    
    if (category === 'descartaveis') {
      const itemToRemove = selectedDisposableProducts.find(item => item.id === itemId);
      itemName = itemToRemove?.product_name || 'Item';
      
      console.log(`🗑️ STEP 1: Removing disposable item with ID: ${itemId}`);
      console.log(`🗑️ STEP 1: Found item to remove:`, itemToRemove);
      
      // STEP 1: Remove from state array
      setSelectedDisposableProducts(prev => {
        const filtered = prev.filter(item => item.id !== itemId);
        console.log(`🗑️ STEP 1: Disposable products before: ${prev.length}, after: ${filtered.length}`);
        return filtered;
      });
      
      // STEP 2: Sync manager internal state
      console.log(`🗑️ STEP 2: Syncing disposable manager internal state for ID: ${itemId}`);
      if (disposableManagerRef.current) {
        disposableManagerRef.current.removeByUniqueId(itemId);
        console.log(`🗑️ STEP 2: Called disposableManagerRef.removeByUniqueId(${itemId})`);
      } else {
        console.warn(`🗑️ STEP 2: disposableManagerRef.current is null`);
      }
      
    } else if (category === 'decoracao') {
      // Use consistent ID logic matching CartSidebar
      const itemToRemove = selectedDecorationItems.find((item: any) => {
        const uniqueId = item.id || item.product_code || `${item.product}-${item.color}-${item.size}`;
        return uniqueId === itemId;
      });
      itemName = itemToRemove?.name || itemToRemove?.product || 'Item de decoração';
      
      console.log(`🗑️ STEP 1: Removing decoration item with ID: ${itemId}`);
      console.log(`🗑️ STEP 1: Found item to remove:`, itemToRemove);
      
      // STEP 1: Remove from state array
      setSelectedDecorationItems(prev => {
        const filtered = prev.filter((item: any) => {
          const uniqueId = item.id || item.product_code || `${item.product}-${item.color}-${item.size}`;
          return uniqueId !== itemId;
        });
        console.log(`🗑️ STEP 1: Decoration items before: ${prev.length}, after: ${filtered.length}`);
        return filtered;
      });
      
      // STEP 2: Sync manager internal state
      console.log(`🗑️ STEP 2: Syncing decoration manager internal state for ID: ${itemId}`);
      if (decorationManagerRef.current) {
        decorationManagerRef.current.removeByUniqueId(itemId);
        console.log(`🗑️ STEP 2: Called decorationManagerRef.removeByUniqueId(${itemId})`);
      } else {
        console.warn(`🗑️ STEP 2: decorationManagerRef.current is null`);
      }
    } else if (category === 'doces') {
      if (itemId.startsWith('gourmet-')) {
        // Para doces gourmet, usar ID do produto ao invés de índice
        const gourmetProductId = itemId.replace('gourmet-', '');
        let gourmetItemName = 'Doce gourmet';
        
        // Encontrar o nome do item antes da remoção
        selectedSweetsItems.forEach(item => {
          if (item.type === 'doces_gourmet' && item.items) {
            const foundItem = item.items.find((gourmetItem: any) => 
              gourmetItem.id?.toString() === gourmetProductId || 
              gourmetItem.product_id?.toString() === gourmetProductId
            );
            if (foundItem) {
              gourmetItemName = foundItem.name || foundItem.product_name || 'Doce gourmet';
            }
          }
        });
        
        // Remover item específico dos doces gourmet usando ID
        setSelectedSweetsItems(prev => prev.map(item => {
          if (item.type === 'doces_gourmet' && item.items) {
            const updatedItems = item.items.filter((gourmetItem: any) => 
              gourmetItem.id?.toString() !== gourmetProductId && 
              gourmetItem.product_id?.toString() !== gourmetProductId
            );
            return { ...item, items: updatedItems };
          }
          return item;
        }).filter(item => item.type !== 'doces_gourmet' || (item.items && item.items.length > 0)));
      } else if (itemId.startsWith('cake-')) {
        // Para bolos, usar ID único do bolo
        const cakeId = itemId.replace('cake-', '');
        let cakeItemName = 'Bolo';
        
        // Encontrar o nome do bolo antes da remoção
        selectedSweetsItems.forEach((item, index) => {
          if (item.type === 'bolo' && item.items) {
            const foundCake = item.items.find((cakeItem: any, cakeIndex: number) => {
              const expectedId = (cakeItem.id || cakeIndex).toString();
              return expectedId === cakeId;
            });
            if (foundCake) {
              cakeItemName = foundCake.name || 'Bolo';
            }
          } else if ((item.flavor || item.filling) && !item.type) {
            // Bolo individual
            const expectedId = (item.id || index).toString();
            if (expectedId === cakeId) {
              cakeItemName = item.name || 'Bolo';
            }
          }
        });
        
        // Também procurar em selectedCakeItems
        selectedCakeItems.forEach((item, index) => {
          if (item.type === 'bolo' && item.items) {
            const foundCake = item.items.find((cakeItem: any, cakeIndex: number) => {
              const expectedId = (cakeItem.id || cakeIndex).toString();
              return expectedId === cakeId;
            });
            if (foundCake) {
              cakeItemName = foundCake.name || 'Bolo';
            }
          } else if ((item.flavor || item.filling)) {
            // Bolo individual
            const expectedId = (item.id || index).toString();
            if (expectedId === cakeId) {
              cakeItemName = item.name || 'Bolo';
            }
          }
        });
        
        console.log(`Removing cake with ID: ${cakeId}, name: ${cakeItemName}`);
        
        setSelectedSweetsItems(prev => {
          // Salvar referência do array original ANTES de qualquer modificação
          const originalItems = [...prev];
          
          console.log(`Total items before removal: ${originalItems.length}`);
          console.log(`Looking for cake ID: ${cakeId}`);
          
          // Usar uma única lógica unificada para remoção de todos os tipos de bolo
          const filteredItems = originalItems.filter((item, originalIndex) => {
            // Verificar se é um container de bolos
            if (item.type === 'bolo' && item.items) {
              // Filtrar os subitens do container
              const updatedSubItems = item.items.filter((cakeItem: any, cakeIndex: number) => {
                const expectedId = (cakeItem.id || cakeIndex).toString();
                const shouldKeep = expectedId !== cakeId;
                if (!shouldKeep) {
                  console.log(`Found and removing cake from container: ${cakeItem.name || 'Bolo'} with ID ${expectedId}`);
                }
                return shouldKeep;
              });
              
              // Se o container ainda tem itens, manter ele com os itens filtrados
              if (updatedSubItems.length > 0) {
                return { ...item, items: updatedSubItems };
              } else {
                // Se não tem mais itens, remover o container inteiro
                console.log(`Removing empty cake container`);
                return null;
              }
            }
            
            // Verificar se é um bolo individual (tem flavor/filling mas sem type)
            const isIndividualCake = (item.flavor || item.filling) && !item.type;
            if (isIndividualCake) {
              const expectedId = (item.id || originalIndex).toString();
              const shouldKeep = expectedId !== cakeId;
              if (!shouldKeep) {
                console.log(`Found and removing individual cake: ${item.name || 'Bolo'} with ID ${expectedId}`);
              }
              return shouldKeep ? item : null;
            }
            
            // Para outros itens, manter
            return item;
          }).filter(item => item !== null); // Remover itens marcados como null
          
          console.log(`Total items after removal: ${filteredItems.length}`);
          console.log(`Cakes after removal: ${filteredItems.filter(item => 
            item.type === 'bolo' || item.flavor || item.filling
          ).length} items`);
          
          return filteredItems;
        });
        
        // Também remover de selectedCakeItems se necessário
        setSelectedCakeItems(prev => {
          const originalItems = [...prev];
          
          const filteredItems = originalItems.filter((item, originalIndex) => {
            // Verificar se é um container de bolos
            if (item.type === 'bolo' && item.items) {
              // Filtrar os subitens do container
              const updatedSubItems = item.items.filter((cakeItem: any, cakeIndex: number) => {
                const expectedId = (cakeItem.id || cakeIndex).toString();
                return expectedId !== cakeId;
              });
              
              // Se o container ainda tem itens, manter ele com os itens filtrados
              if (updatedSubItems.length > 0) {
                return { ...item, items: updatedSubItems };
              } else {
                // Se não tem mais itens, remover o container inteiro
                return null;
              }
            }
            
            // Verificar se é um bolo individual
            const isIndividualCake = (item.flavor || item.filling);
            if (isIndividualCake) {
              const expectedId = (item.id || originalIndex).toString();
              return expectedId !== cakeId ? item : null;
            }
            
            // Para outros itens, manter
            return item;
          }).filter(item => item !== null);
          
          return filteredItems;
        });
        
        itemName = cakeItemName;
      } else {
        // Para outros doces, manter lógica de índice mas com validação
        const sweetIndex = parseInt(itemId.replace('sweets-', ''));
        const itemToRemove = selectedSweetsItems[sweetIndex];
        const itemName = itemToRemove?.name || itemToRemove?.product_name || 'Doce';
        
        if (itemToRemove) {
          setSelectedSweetsItems(prev => {
            const filtered = prev.filter((_, index) => index !== sweetIndex);
            console.log(`Sweets items before: ${prev.length}, after: ${filtered.length}`);
            return filtered;
          });
        }
      }
    } else if (category === 'salgados' || category === 'buffet') {
      // Find supplier name before removal
      const categorySuppliers = selectedSuppliers[category] || [];
      const supplierToRemove = categorySuppliers.find(supplier => supplier.id === itemId);
      const supplierName = supplierToRemove?.name || 'Fornecedor';
      
      // Remover fornecedor da categoria salgados/buffet
      setSelectedSuppliers(prev => {
        const newSelected = { ...prev };
        if (newSelected[category]) {
          newSelected[category] = newSelected[category].filter(supplier => supplier.id !== itemId);
          if (newSelected[category].length === 0) {
            delete newSelected[category];
          }
        }
        console.log(`Suppliers in ${category} removed item ${itemId}`);
        return newSelected;
      });
    } else {
      // Find supplier name before removal for other categories
      const categorySuppliers = selectedSuppliers[category] || [];
      const supplierToRemove = categorySuppliers.find(supplier => supplier.id === itemId);
      const supplierName = supplierToRemove?.name || 'Fornecedor';
      
      // Para outras categorias de fornecedores
      handleRemoveSupplier(category, itemId);
    }

    // Trigger save after removal with delay to prevent re-renders that could retrigger notification
    setTimeout(() => {
      saveToCache('item_removal');
    }, 100);
  }, [selectedDisposableProducts, selectedDecorationItems, selectedSweetsItems, selectedCakeItems, selectedSuppliers]);

  const handleCategoryClick = (categoryId: string) => {
    // Save current state before changing category
    saveToCache('category_change');
    
    setCurrentViewingCategory(categoryId);
    saveCacheData({ currentViewingCategory: categoryId });
    
    // Scroll para o topo da página primeiro, depois para a seção de filtros
    window.scrollTo({ top: 0, behavior: 'instant' });
    
    // Pequeno delay para garantir que o conteúdo seja renderizado antes do scroll
    setTimeout(() => {
      // Para categoria doces, fazer scroll diretamente para a seção de personalização
      if (categoryId === 'doces') {
        const sweetsSection = document.querySelector('[data-testid="sweets-personalizer"]') || 
                            document.querySelector('.space-y-8'); // fallback para o container principal dos doces
        if (sweetsSection) {
          sweetsSection.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'center' 
          });
          return;
        }
      }
      
      // Para outras categorias, scroll padrão para filtros
      filtersRef.current?.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }, 200);
  };

  const handleDisposableProductsChange = useCallback((products: DisposableProductWithQuantity[]) => {
    const variants: SelectedDisposableVariant[] = products.map(item => ({
      id: item.variantId,
      product_id: item.product.product_id,
      product_name: item.product.product_name,
      sub_product: item.product.sub_product || null,
      seller: item.product.seller || null,
      supplier_id: item.product.supplier_id || (item.product.suppliers as any)?.id || null,
      product_code: item.product.product_code || null,
      material: item.product.material || null,
      color: item.product.color || null,
      size: item.product.size || null,
      units: item.product.units || null,
      price: item.product.price,
      quantity: item.quantity,
      totalPrice: item.totalPrice
    }));
    
    setSelectedDisposableProducts(variants);
    saveToCache('disposable_products_change');
    console.log("Selected disposable variants:", variants);
  }, [saveToCache]);

  const handleDecorationItemsChange = useCallback((items: any[]) => {
    console.log("🎨 [SearchResults] handleDecorationItemsChange called", { itemsCount: items.length });
    
    // Verifica se realmente houve mudança nos itens
    const hasChanged = JSON.stringify(selectedDecorationItems) !== JSON.stringify(items);
    
    if (hasChanged) {
      setSelectedDecorationItems(items);
      console.log("🎨 [SearchResults] selectedDecorationItems updated:", items.length, items);
      
      // Só salva no cache se os dados já foram carregados
      if (dataLoaded) {
        saveToCache('decoration_items_change');
      }
    } else {
      console.log("🎨 [SearchResults] No changes detected in decoration items");
    }
  }, [selectedDecorationItems, dataLoaded, saveToCache]);

  const handleDisposableItemsChange = (items: DisposableProductWithInfo[]) => {
    // Convert to the format expected by the cart
    const disposableVariants = items.map(item => ({
      id: item.id,
      product_id: item.product_id || item.id,
      product_name: item.product_name,
      sub_product: item.sub_product,
      seller: item.seller,
      supplier_id: item.supplier_id || (item.suppliers as any)?.id || null,
      product_code: item.product_code,
      material: item.material,
      color: item.color,
      size: item.size,
      units: item.units,
      price: item.price,
      quantity: item.quantity || 1,
      totalPrice: item.totalPrice || (item.price * (item.quantity || 1))
    }));
    
    setSelectedDisposableItems(items);
    setSelectedDisposableProducts(disposableVariants);
    saveToCache('disposable_items_change');
    console.log("Selected disposable items:", items);
  };

  const handleCategoryToggle = (categoryId: string) => {
    setTempSelectedCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleUpdateSearch = async () => {
    if (!searchData) return;
    
    console.log("=== HANDLE UPDATE SEARCH ===");
    console.log("tempSelectedCategories:", tempSelectedCategories);
    console.log("simulationId:", simulationId);
    console.log("================================");
    
    // Save selected categories immediately to database
    if (simulationId) {
      try {
        const updateData = {
          selected_categories: tempSelectedCategories,
          updated_at: new Date().toISOString(),
          updated_by: user?.id || null
        };
        
        console.log("📤 Saving categories to database:", updateData);
        
        const { error } = await supabase
          .from('event_simulations')
          .update(updateData)
          .eq('id', simulationId);
          
        if (error) {
          console.error("❌ Error updating categories:", error);
        } else {
          console.log("✅ Categories saved successfully to database");
        }
      } catch (error) {
        console.error("❌ Error in category update:", error);
      }
    }
    
    // Update searchData to sync tempSelectedCategories
    setSearchData(prev => ({
      ...prev,
      selectedCategories: tempSelectedCategories
    }));
    
    // Clear all previous selections when updating search categories
    clearAllSelections();
    
    // Update the current viewing category to the first selected category
    if (tempSelectedCategories.length > 0) {
      setCurrentViewingCategory(tempSelectedCategories[0]);
    }
    
    const params = new URLSearchParams({
      categories: tempSelectedCategories.join(','),
      guests: searchData.guests,
      budget: searchData.budget,
      date: formatDateForStorage(searchData.date),
      cep: searchData.cep
    });
    
    setSearchParams(params);
    console.log('✅ Search updated, categories saved, all selections cleared, new categories:', tempSelectedCategories);
  };

  const handleSweetsItemsChange = useCallback((items: any[]) => {
    setSelectedSweetsItems(items);
    saveToCache('sweets_items_change');
    console.log("Selected sweets items:", items);
    
    // Auto scroll to CategorySteps section when items are selected
    if (items.length > 0) {
      // Pequeno delay para garantir que o conteúdo seja renderizado antes do scroll
      setTimeout(() => {
        if (categoryStepsRef.current) {
          const elementTop = categoryStepsRef.current.offsetTop;
          const offset = -120; // pixels para posicionar no topo com pequeno margin
          window.scrollTo({
            top: elementTop + offset,
            behavior: 'smooth'
          });
        }
      }, 100);
    }
  }, [saveToCache]);

  const handleCakeItemsChange = useCallback((items: any[]) => {
    setSelectedCakeItems(items);
    saveToCache('cake_items_change');
    console.log("Selected cake items:", items);
    
    // Auto scroll to CategorySteps section when items are selected
    if (items.length > 0) {
      // Pequeno delay para garantir que o conteúdo seja renderizado antes do scroll
      setTimeout(() => {
        if (categoryStepsRef.current) {
          const elementTop = categoryStepsRef.current.offsetTop;
          const offset = -120; // pixels para posicionar no topo com pequeno margin
          window.scrollTo({
            top: elementTop + offset,
            behavior: 'smooth'
          });
        }
      }, 100);
    }
  }, [saveToCache]);

  const handleCompleteSimulation = async () => {
    if (!searchData || creatingEvent) return;
    
    // Final save before completing simulation
    await saveToCache('simulation_completion');

    setCreatingEvent(true);
    
    try {
      if (simulationId) {
        // Build complete selected_suppliers data before final update
        const selectedSuppliersData = optimizeSelectedSuppliers(buildSelectedSuppliersData, parseInt(searchData.guests));
        
        console.log("Final update for simulation:", simulationId);
        console.log("Final selected_suppliers data:", selectedSuppliersData);
        
        const { error } = await supabase
          .from('event_simulations')
          .update({
            status: 'simulation',
            payment_status: 'pending',
            selected_suppliers: selectedSuppliersData,
            updated_at: new Date().toISOString(),
            updated_by: user?.id || null
          })
          .eq('id', simulationId);
          
        if (error) {
          console.error("Error updating simulation status:", error);
          throw error;
        }
        
        console.log("✅ Simulation status and data updated successfully");
        
        // Navigate to event details page with existing simulation ID
        navigate(`/evento-detalhe?simulationId=${simulationId}`);
      } else {
        // Fallback: create new simulation (old flow)
        const simulationData = {
          guests: searchData.guests,
          budget: searchData.budget,
          eventDate: searchData.date.toISOString(),
          cep: searchData.cep,
          selectedCategories: searchData.selectedCategories,
          selectedSuppliers,
          selectedDisposableProducts,
          selectedDecorationItems,
          selectedSweetsItems,
          selectedCakeItems
        };

        console.log("Creating new simulation (fallback):", simulationData);
        const newSimulationId = await saveSimulationForPayment(simulationData, user?.id);
        
        if (newSimulationId) {
          console.log("Simulation saved successfully:", newSimulationId);
          
          // Update cache with final simulation ID
          saveCacheData({ simulationId: newSimulationId });
          
          // Navigate to event details page with simulation ID
          navigate(`/evento-detalhe?simulationId=${newSimulationId}`);
        } else {
          console.error("Failed to save simulation - no ID returned");
          toast.error("Erro ao salvar simulação. Tente novamente.");
        }
      }
    } catch (error) {
      console.error("Error completing simulation:", error);
      toast.error(`Erro ao processar simulação: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    } finally {
      setCreatingEvent(false);
    }
  };

  // Edit handlers for search criteria
  const handleEditCep = () => {
    setEditCep(searchData?.cep || "");
    setIsEditingCep(true);
  };
  
  const handleSaveCep = async () => {
    if (!editCep || editCep.length < 9) {
      toast.error("CEP deve ter 8 dígitos");
      return;
    }
    
    setIsLoadingCep(true);
    
    try {
      // Validate CEP by fetching address info
      const cepData = await fetchCEPInfo(editCep.replace(/\D/g, ''));
      if (!cepData) {
        toast.error("CEP não encontrado. Verifique o número digitado.");
        setIsLoadingCep(false);
        return;
      }
      
      await updateSearchCriteria('cep', editCep);
      setIsEditingCep(false);
    } catch (error) {
      console.error("Error validating CEP:", error);
      toast.error("Erro ao validar CEP. Tente novamente.");
    } finally {
      setIsLoadingCep(false);
    }
  };
  
  const handleCancelCepEdit = () => {
    setIsEditingCep(false);
    setEditCep("");
  };
  
  const handleEditDate = () => {
    setEditDate(searchData?.date || new Date());
    setIsEditingDate(true);
  };
  
  const handleSaveDate = async () => {
    if (!editDate) return;
    
    // Validate that the selected date respects the 15-day rule
    const minDate = new Date();
    minDate.setDate(minDate.getDate() + 15);
    
    if (editDate < minDate) {
      toast.error("A data deve ser pelo menos 15 dias a partir de hoje");
      return;
    }
    
    await updateSearchCriteria('event_date', editDate);
    setIsEditingDate(false);
  };
  
  const handleCancelDateEdit = () => {
    setIsEditingDate(false);
    setEditDate(undefined);
  };
  
  const handleEditGuests = () => {
    setEditGuests(searchData?.guests || "");
    setIsEditingGuests(true);
  };
  
  const handleSaveGuests = async () => {
    const guests = parseInt(editGuests);
    if (guests < 1) {
      toast.error("Número de convidados deve ser maior que 0");
      return;
    }
    if (guests > 60) {
      toast.error("Número máximo de convidados é 60");
      return;
    }
    
    await updateSearchCriteria('guests', guests);
    setIsEditingGuests(false);
  };
  
  const handleCancelGuestsEdit = () => {
    setIsEditingGuests(false);
    setEditGuests("");
  };
  
  const handleEditBudget = () => {
    setEditBudget(searchData?.budget || "");
    setIsEditingBudget(true);
  };
  
  const handleSaveBudget = async () => {
    const budget = parseInt(editBudget);
    if (budget < 1) {
      toast.error("Orçamento deve ser maior que R$ 0");
      return;
    }
    
    await updateSearchCriteria('budget', budget);
    setIsEditingBudget(false);
  };
  
  const handleCancelBudgetEdit = () => {
    setIsEditingBudget(false);
    setEditBudget("");
  };

  // Custom update function with validation and reloading - FIXED DATE HANDLING
  const updateSearchCriteria = async (field: string, value: any) => {
    if (!simulationId) return;
    
    try {
      const updateData: any = {
        [field]: field === 'event_date' ? formatDateForStorage(value) : value, // FIXED: Use proper date format
        updated_at: new Date().toISOString()
      };
      
      if (user?.id) {
        updateData.updated_by = user.id;
      }
      
      const { error } = await supabase
        .from('event_simulations')
        .update(updateData)
        .eq('id', simulationId);
        
      if (error) throw error;
      
      // Update local search data - FIXED DATE HANDLING
      const updatedSearchData = {
        ...searchData,
        [field === 'event_date' ? 'date' : field === 'guests' ? 'guests' : field === 'budget' ? 'budget' : 'cep']: 
          field === 'event_date' ? value : value.toString() // Keep date as Date object locally
      };
      
      setSearchData(updatedSearchData);
      
      // Clear selections and reload results
      clearAllSelections();
      
      if (field === 'event_date') {
        await loadSearchResults(
          updatedSearchData.selectedCategories,
          parseInt(updatedSearchData.guests),
          parseInt(updatedSearchData.budget),
          formatDateForStorage(value), // Use proper format for API
          updatedSearchData.cep
        );
      } else {
        await loadSearchResults(
          updatedSearchData.selectedCategories,
          parseInt(field === 'guests' ? value : updatedSearchData.guests),
          parseInt(field === 'budget' ? value : updatedSearchData.budget),
          formatDateForStorage(updatedSearchData.date), // Use proper format for API
          field === 'cep' ? value : updatedSearchData.cep
        );
      }
      
      toast.success("Critérios atualizados com sucesso!");
      
    } catch (error) {
      console.error(`Error updating ${field}:`, error);
      toast.error("Erro ao atualizar critérios. Tente novamente.");
    }
  };

  if (loading && !searchData) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-lg text-gray-600">Buscando fornecedores...</p>
          </div>
        </main>
        <Footer />
        <Toaster position="top-center" />
      </div>
    );
  }

  if (creatingEvent) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-lg text-gray-600">Criando sua simulação...</p>
            <p className="text-sm text-gray-500 mt-2">Aguarde, estamos finalizando os detalhes</p>
          </div>
        </main>
        <Footer />
        <Toaster position="top-center" />
      </div>
    );
  }

  const hasResults = Object.values(suppliers).some(categorySuppliers => categorySuppliers.length > 0) || 
                    (searchData?.selectedCategories?.includes('descartaveis'));
  const currentCategorySuppliers = currentViewingCategory ? suppliers[currentViewingCategory] || [] : [];

  // Calculate total items in cart - soma as quantidades, não apenas a contagem de itens únicos
  const totalCartItems = Object.values(selectedSuppliers).reduce((acc, suppliers) => acc + suppliers.length, 0) + 
                         selectedDisposableProducts.reduce((acc, item) => acc + (item.quantity || 1), 0) + 
                         selectedDecorationItems.reduce((acc, item) => acc + (item.quantity || 1), 0) + 
                         selectedSweetsItems.reduce((acc, item) => {
                           if (item.type === 'doces_gourmet' && item.items) {
                             return acc + item.items.reduce((subAcc: number, gourmetItem: any) => subAcc + (gourmetItem.quantity || 1), 0);
                           }
                           return acc + (item.quantity || 1);
                         }, 0) + 
                         selectedCakeItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  // Calculate completed categories
  const completedCategories = searchData?.selectedCategories?.filter(categoryId => {
    if (categoryId === 'descartaveis') {
      return selectedDisposableItems.length > 0;
    } else if (categoryId === 'decoracao') {
      return selectedDecorationItems.length > 0;
    } else if (categoryId === 'doces') {
      return selectedSweetsItems.length > 0 || selectedCakeItems.length > 0;
    } else {
      return selectedSuppliers[categoryId] && selectedSuppliers[categoryId].length > 0;
    }
  }) || [];

  // Calculate minimum date (15 days from now)
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 15);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      
      <main className="flex-grow">
        {/* Header Section */}
        <div className="bg-white border-b">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
            <div className="flex items-center gap-2 sm:gap-4 mb-4 sm:mb-6">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/')}
                className="flex items-center gap-1 sm:gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Voltar</span>
              </Button>
            </div>

            {!isEditing ? (
              searchData && (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-3 sm:gap-0">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900 heading-2">Resultados da sua busca</h1>
                  </div>
                  
                   {/* Search Form Layout - Following reference image */}
                   <div className="bg-white rounded-lg border p-4 sm:p-6 mb-4 sm:mb-6">
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
                        {/* Local CEP Field */}
                        <div>
                          <label className="block text-sm font-normal text-gray-700 mb-2">Local</label>
                          {isEditingCep ? (
                            <div className="flex gap-2">
                              <Input
                                value={editCep}
                                onChange={(e) => {
                                  const formatted = e.target.value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').substr(0, 9);
                                  setEditCep(formatted);
                                }}
                                placeholder="00000-000"
                                className="text-sm"
                                disabled={isLoadingCep}
                              />
                              <Button size="sm" onClick={handleSaveCep} disabled={isLoadingCep}>
                                {isLoadingCep ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                              </Button>
                              <Button size="sm" variant="outline" onClick={handleCancelCepEdit}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="border rounded-md px-3 py-2 bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors" onClick={handleEditCep}>
                              <span className="text-gray-900 font-normal text-sm">{searchData.cep}</span>
                              <Edit2 className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                        
                        {/* Data Field - FIXED DATE DISPLAY */}
                        <div>
                          <label className="block text-sm font-normal text-gray-700 mb-2">Data</label>
                          {isEditingDate ? (
                            <div className="flex gap-2">
                              <Popover open={isEditingDate}>
                                <PopoverTrigger asChild>
                                  <Button variant="outline" className="justify-start text-left font-normal text-sm">
                                    {editDate ? formatDateForDisplay(editDate) : "Selecione a data"}
                                    <Calendar className="ml-2 h-4 w-4" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                  <CalendarComponent
                                    mode="single"
                                    selected={editDate}
                                    onSelect={setEditDate}
                                    disabled={(date) => date < minDate}
                                    locale={ptBR}
                                    defaultMonth={minDate}
                                    initialFocus
                                  />
                                  <div className="p-2 flex gap-2">
                                    <Button size="sm" onClick={handleSaveDate} disabled={!editDate}>
                                      <Check className="h-4 w-4" />
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={handleCancelDateEdit}>
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </PopoverContent>
                              </Popover>
                            </div>
                          ) : (
                            <div className="border rounded-md px-3 py-2 bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors" onClick={handleEditDate}>
                              <span className="text-gray-900 font-normal text-sm">{formatDateForDisplay(searchData.date)}</span>
                              <Edit2 className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                        
                        {/* Convidados Field */}
                        <div>
                          <label className="block text-sm font-normal text-gray-700 mb-2">Convidados</label>
                          {isEditingGuests ? (
                            <div className="flex gap-2">
                              <Input
                                type="number"
                                value={editGuests}
                                onChange={(e) => setEditGuests(e.target.value)}
                                placeholder="Número de convidados"
                                className="text-sm"
                                 min="1"
                                 max="60"
                              />
                              <Button size="sm" onClick={handleSaveGuests} disabled={!editGuests || parseInt(editGuests) < 1}>
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="outline" onClick={handleCancelGuestsEdit}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="border rounded-md px-3 py-2 bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors" onClick={handleEditGuests}>
                              <span className="text-gray-900 font-normal text-sm">{searchData.guests}</span>
                              <Edit2 className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                        
                        {/* Orçamento Field */}
                        <div>
                          <label className="block text-sm font-normal text-gray-700 mb-2">Orçamento</label>
                          {isEditingBudget ? (
                            <div className="flex gap-2">
                              <Input
                                type="number"
                                value={editBudget}
                                onChange={(e) => setEditBudget(e.target.value)}
                                placeholder="Orçamento em R$"
                                className="text-sm"
                                min="1"
                              />
                              <Button size="sm" onClick={handleSaveBudget} disabled={!editBudget || parseInt(editBudget) < 1}>
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="outline" onClick={handleCancelBudgetEdit}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="border rounded-md px-3 py-2 bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors" onClick={handleEditBudget}>
                              <span className="text-gray-900 font-normal text-sm">R$ {parseInt(searchData.budget).toLocaleString()}</span>
                              <Edit2 className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                     </div>

                     {/* Categories Selection */}
                     <div className="mb-4 sm:mb-6">
                       <p className="text-sm font-normal text-gray-700 mb-3">Selecione os serviços necessários:</p>
                       <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3">
                          {[
                            { id: 'salgados', name: 'Salgados', icon: '🥩' },
                            { id: 'doces', name: 'Doces', icon: '🍰' },
                            { id: 'decoracao', name: 'Decoração', icon: '🎈' },
                            { id: 'descartaveis', name: 'Descartáveis', icon: '🍽️' }
                           ].map((category) => {
                            const isSelected = tempSelectedCategories.includes(category.id);
                            return (
                              <Badge
                                key={category.id}
                                variant={isSelected ? "default" : "outline"}
                                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-normal cursor-pointer transition-colors ${
                                  isSelected 
                                    ? 'bg-primary text-white border-primary' 
                                    : 'bg-white text-gray-700 border-gray-300 hover:border-primary'
                                }`}
                                onClick={() => handleCategoryToggle(category.id)}
                              >
                                <span className="mr-1 sm:mr-2 font-normal">{category.icon}</span>
                                <span className="font-normal">{category.name}</span>
                                {isSelected && <span className="ml-1 sm:ml-2 font-normal">✓</span>}
                              </Badge>
                            );
                          })}
                       </div>
                     </div>

                      {/* Action Buttons */}
                      {JSON.stringify(tempSelectedCategories) !== JSON.stringify(searchData.selectedCategories) && (
                        <div className="flex gap-3">
                          <Button 
                            variant="outline"
                            className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 text-sm rounded-full"
                            onClick={handleUpdateSearch}
                            size="sm"
                          >
                            🔍 Atualizar Busca
                          </Button>
                        </div>
                      )}
                  </div>
                </div>
              )
            ) : (
              <EventFiltersForm
                initialData={searchData ? {
                  selectedCategories: searchData.selectedCategories,
                  guestCount: parseInt(searchData.guests),
                  budget: parseInt(searchData.budget),
                  date: searchData.date,
                  cep: searchData.cep
                } : undefined}
                onSubmit={handleFormSubmit}
                submitButtonText="Atualizar busca"
              />
            )}
          </div>
        </div>

        {/* Results Content */}
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-8 pb-24 sm:pb-8">
          {/* Instruction Text */}
          <div className="text-center mb-6">
            <h2 className="text-xl font-semibold heading-2">
              Agora é só escolher o melhor fornecedor ou produto para sua festa
            </h2>
          </div>

          {/* Category Steps */}
          <div ref={categoryStepsRef}>
            {searchData && (
              <CategorySteps
                categories={searchData.selectedCategories}
                currentCategory={currentViewingCategory}
                completedCategories={completedCategories}
              />
            )}
          </div>

          {/* Results - with ref for smooth scrolling */}
          <div ref={filtersRef}>
            {loading && searchData ? (
              <Card className="p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className="text-lg text-gray-600">Atualizando resultados...</p>
              </Card>
            ) : hasResults ? (
              <div className="space-y-8">
                {/* Decoration Products Manager */}
                {currentViewingCategory === 'decoracao' && (
                  <ProductsContainer>
                    <DecorationProductsManager 
                      ref={decorationManagerRef}
                      onItemsChange={handleDecorationItemsChange}
                      guestCount={parseInt(searchData?.guests || '50')}
                      selectedProductFilters={selectedDecorationProductFilters}
                      onProductFiltersChange={setSelectedDecorationProductFilters}
                      selectedColorFilters={selectedDecorationColorFilters}
                      onColorFiltersChange={setSelectedDecorationColorFilters}
                      initialSelectedItems={selectedDecorationItems}
                      platformTax={platformTax}
                    />
                  </ProductsContainer>
                )}

                {/* Sweets Personalizer */}
                {currentViewingCategory === 'doces' && (
                  <div>
                    <SweetsPersonalizer 
                      onItemsChange={handleSweetsItemsChange}
                      onCakeItemsChange={handleCakeItemsChange}
                      initialSelectedItems={selectedSweetsItems}
                      initialSelectedCakes={selectedCakeItems}
                      onViewChange={setSweetsCurrentView}
                      platformTax={platformTax}
                    />
                  </div>
                )}

                {/* Disposable Products */}
                {currentViewingCategory === 'descartaveis' && (
                  <ProductsContainer>
                    {(() => {
                      console.log('🗑️ SearchResultsPage - Renderizando DisposableProductsManager');
                      console.log('🗑️ SearchResultsPage - selectedDisposableProducts:', selectedDisposableProducts);
                      console.log('🗑️ SearchResultsPage - selectedDisposableProducts.length:', selectedDisposableProducts.length);
                      console.log('🗑️ SearchResultsPage - dataLoaded:', dataLoaded);
                      console.log('🗑️ SearchResultsPage - simulationId:', simulationId);
                      return null;
                    })()}
                    <DisposableProductsManager 
                      ref={disposableManagerRef}
                      onItemsChange={handleDisposableItemsChange}
                      guestCount={parseInt(searchData?.guests || '50')}
                      selectedProductFilters={selectedDisposableProductFilters}
                      selectedColorFilters={selectedDisposableColorFilters}
                      onProductFiltersChange={setSelectedDisposableProductFilters}
                      onColorFiltersChange={setSelectedDisposableColorFilters}
                      initialSelectedItems={selectedDisposableItems}
                      platformTax={platformTax}
                    />
                  </ProductsContainer>
                )}

               {/* Regular Suppliers */}
               {currentViewingCategory && currentViewingCategory !== 'descartaveis' && currentViewingCategory !== 'decoracao' && currentViewingCategory !== 'doces' && currentCategorySuppliers.length > 0 && (
                 <div>
                   <div className="mb-8 text-center">
                     <h2 className="text-2xl font-bold mb-4 heading-2">
                       {getCategoryName(currentViewingCategory)}
                     </h2>
                   </div>
                   
                   <SupplierGridView
                     suppliers={currentCategorySuppliers}
                     guestCount={parseInt(searchData?.guests || '20')}
                     onSelectSupplier={handleSelectSupplier}
                     selectedSuppliers={selectedSuppliers[currentViewingCategory] || []}
                   />
                </div>
              )}
              
              {/* No category selected */}
              {!currentViewingCategory && (
                <Card className="p-8 text-center">
                  <h2 className="text-xl font-semibold mb-4 text-gray-900">Selecione uma categoria</h2>
                  <p className="text-gray-600">
                    Clique em uma das categorias acima para ver os fornecedores disponíveis.
                  </p>
                </Card>
              )}
              </div>
            ) : (
              <Card className="p-8 text-center">
                <h2 className="text-xl font-semibold mb-4 text-gray-900">Nenhum resultado encontrado</h2>
                <p className="text-gray-600 mb-4">
                  Não encontramos fornecedores para os critérios selecionados.
                </p>
                <Button onClick={handleEditToggle} variant="outline">
                  Ajustar filtros de busca
                </Button>
              </Card>
            )}
          </div>
        </div>
       </main>
       
       {/* Fixed Pagination - Always visible except when near bottom */}
       {searchData && currentViewingCategory && !(currentViewingCategory === 'doces' && sweetsCurrentView !== 'main') && (
         <FixedPagination
           currentViewingCategory={currentViewingCategory}
           selectedCategories={searchData.selectedCategories}
           hasSelection={(() => {
             return currentViewingCategory === 'descartaveis' 
               ? selectedDisposableItems.length > 0
               : currentViewingCategory === 'decoracao'
                 ? selectedDecorationItems.length > 0
                 : currentViewingCategory === 'doces'
                   ? selectedSweetsItems.length > 0 || selectedCakeItems.length > 0
                   : selectedSuppliers[currentViewingCategory]?.length > 0;
           })()}
           completedCategories={searchData.selectedCategories.filter(categoryId => {
             if (categoryId === 'descartaveis') {
               return selectedDisposableItems.length > 0;
             } else if (categoryId === 'decoracao') {
               return selectedDecorationItems.length > 0;
             } else if (categoryId === 'doces') {
               return selectedSweetsItems.length > 0 || selectedCakeItems.length > 0;
             } else {
               return selectedSuppliers[categoryId] && selectedSuppliers[categoryId].length > 0;
             }
           })}
           selectedItemCount={(() => {
             return currentViewingCategory === 'descartaveis' 
               ? selectedDisposableItems.length
               : currentViewingCategory === 'decoracao'
                 ? selectedDecorationItems.length
                 : currentViewingCategory === 'doces'
                   ? selectedSweetsItems.length + selectedCakeItems.length
                 : selectedSuppliers[currentViewingCategory]?.length || 0;
           })()}
           onCategoryClick={handleCategoryClick}
           onCompleteSimulation={handleCompleteSimulation}
           shouldHide={!showFixedPagination}
         />
       )}
        
        <Footer />
        <Toaster position="top-center" />


        {/* Floating Cart Button */}
        {totalCartItems > 0 && (
          <FloatingCartButton
            itemCount={totalCartItems}
            onClick={() => setIsCartOpen(true)}
          />
        )}

        {/* Cart Sidebar */}
        <CartSidebar
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          selectedSuppliers={selectedSuppliers}
          selectedDisposableProducts={selectedDisposableProducts}
          selectedDecorationItems={selectedDecorationItems}
          selectedSweetsItems={selectedSweetsItems}
          selectedCakeItems={selectedCakeItems}
          onRemoveItem={handleRemoveCartItem}
          onCompleteOrder={handleCompleteSimulation}
          guestCount={parseInt(searchData?.guests || '50')}
        />
      </div>
    );
  };
  
  export default SearchResultsPage;
