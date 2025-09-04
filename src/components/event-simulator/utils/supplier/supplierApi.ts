import { SupplierOption, SupplierCategory } from "../../types/supplierTypes";
import { EventData } from "../../types";
import { supabase } from "@/integrations/supabase/client";
import { calculateSupplierPrice, calculatePricePerPerson } from "./priceUtils";

export const fetchSuppliersByCategory = async (
  category: SupplierCategory,
  eventData: EventData
): Promise<SupplierOption[]> => {
  try {
    console.log(`Fetching suppliers for category: ${category}`);
    
    // Parse event date for availability checking
    const eventDate = eventData.date ? new Date(eventData.date) : new Date();
    
    // Buscar produtos na tabela suppliers_product com filtros de fornecedor
    const { data: mainProducts, error: mainError } = await supabase
      .from('suppliers_product')
      .select(`
        *,
        supplier:suppliers(
          id,
          name,
          logo_url,
          contact_email,
          contact_phone,
          description,
          is_approved,
          is_active,
          available_events,
          available_dates_events
        )
      `)
      .eq('category', category)
      .eq('available', true)
      .eq('is_active', true);

    console.log(`Found ${mainProducts?.length || 0} products for category ${category}`);

    if (mainError) {
      console.error("Error fetching suppliers from main table:", mainError);
    }

    let allSuppliers: SupplierOption[] = [];

    // Filtrar e adicionar produtos da tabela principal
    if (mainProducts?.length) {
      const filteredMainProducts = mainProducts.filter(item => {
        // Verificar se o fornecedor está aprovado e ativo
        if (!item.supplier?.is_approved || !item.supplier?.is_active) {
          return false;
        }
        
        // Verificar disponibilidade por eventos ou datas específicas
        return checkSupplierAvailability(item.supplier, eventDate);
      });
      
      const mainSuppliers = filteredMainProducts.map(item => transformSupplierData(item, eventData));
      allSuppliers.push(...mainSuppliers);
    }

    // Buscar produtos específicos nas tabelas especializadas
    if (category === 'doces') {
      const { data: candyProducts, error: candyError } = await supabase
        .from('candy_products')
        .select(`
          *,
          supplier:suppliers!candy_products_supplier_id_fkey(
            id,
            name,
            logo_url,
            contact_email,
            contact_phone,
            description,
            is_approved,
            is_active,
            available_events,
            available_dates_events
          )
        `)
        .not('supplier_id', 'is', null);

      if (!candyError && candyProducts?.length) {
        const filteredCandyProducts = candyProducts.filter(item => {
          // Verificar se o fornecedor está aprovado e ativo
          if (!item.supplier?.is_approved || !item.supplier?.is_active) {
            return false;
          }
          
          // Verificar disponibilidade por eventos ou datas específicas
          return checkSupplierAvailability(item.supplier, eventDate);
        });
        
        const candySuppliers = filteredCandyProducts.map(item => transformCandyData(item, eventData));
        allSuppliers.push(...candySuppliers);
      }
    }

    if (category === 'decoracao') {
      const { data: decorationProducts, error: decorationError } = await supabase
        .from('decoration_products')
        .select(`
          *,
          supplier:suppliers!decoration_products_supplier_id_fkey(
            id,
            name,
            logo_url,
            contact_email,
            contact_phone,
            description,
            is_approved,
            is_active,
            available_events,
            available_dates_events
          )
        `)
        .not('supplier_id', 'is', null);

      if (!decorationError && decorationProducts?.length) {
        const filteredDecorationProducts = decorationProducts.filter(item => {
          // Verificar se o fornecedor está aprovado e ativo
          if (!item.supplier?.is_approved || !item.supplier?.is_active) {
            return false;
          }
          
          // Verificar disponibilidade por eventos ou datas específicas
          return checkSupplierAvailability(item.supplier, eventDate);
        });
        
        const decorationSuppliers = filteredDecorationProducts.map(item => transformDecorationData(item, eventData));
        allSuppliers.push(...decorationSuppliers);
      }
    }

    // Para categoria buffet, não remover duplicatas por supplier_id para mostrar todos os produtos
    if (category === 'buffet') {
      // Remover apenas duplicatas por item id (produtos únicos)
      const uniqueSuppliers = allSuppliers.filter((supplier, index, self) => 
        index === self.findIndex(s => s.id === supplier.id)
      );
      console.log(`Category ${category}: Found ${allSuppliers.length} total items, ${uniqueSuppliers.length} unique items`);
      return uniqueSuppliers;
    }

    // Para outras categorias, manter o comportamento original
    const uniqueSuppliers = allSuppliers.filter((supplier, index, self) => 
      index === self.findIndex(s => s.supplier?.id === supplier.supplier?.id)
    );

    return uniqueSuppliers;
  } catch (error) {
    console.error("Error in fetchSuppliersByCategory:", error);
    return [];
  }
};

const transformSupplierData = (item: any, eventData: EventData): SupplierOption => {
  const guestCount = Number(eventData.guests) || 0;
  
  // Usar apenas o nome do produto da tabela suppliers_product
  const productName = item.name;
  
  // Criar o objeto supplier com os dados do produto
  const supplier: SupplierOption = {
    id: item.id,
    name: productName,
    description: item.description,
    basePrice: 0,
    pricePerPerson: Number(item.price) || 0,
    totalPrice: 0,
    price: Number(item.price) || 0,
    category: item.category as SupplierCategory,
    imageUrl: item.image_url || "/placeholder.svg",
    rating: 4.5,
    logoUrl: "/placeholder.svg",
    isPopular: false,
    supplier: item.supplier ? {
      id: item.supplier.id,
      name: item.supplier.name,
      logo_url: item.supplier.logo_url,
      contact_email: item.supplier.contact_email,
      contact_phone: item.supplier.contact_phone,
      description: item.supplier.description
    } : undefined,
    products: [{
      id: item.id,
      name: productName,
      description: item.description,
      price: Number(item.price) || 0,
      category: item.category,
      imageUrl: item.image_url,
      available: item.available,
      additional_item: item.additional_item,
      price_additional_hour: item.price_additional_hour,
      necessary_items: item.necessary_items,
      special_pricing: item.special_pricing || false,
      special_price: item.special_price,
      supplier_email: item.supplier?.contact_email || '',
      tempo_evento: item.tempo_evento
    }]
  };
  
  // Calcular o preço por pessoa correto considerando preços especiais
  supplier.pricePerPerson = calculatePricePerPerson(supplier, guestCount);
  
  // Calcular o preço total usando a nova lógica
  supplier.totalPrice = calculateSupplierPrice(supplier, guestCount, eventData);
  
  return supplier;
};

const transformCandyData = (item: any, eventData: EventData): SupplierOption => {
  const guestCount = Number(eventData.guests) || 0;
  
  const supplier: SupplierOption = {
    id: `candy_${item.id}`,
    name: item.product || 'Produto de Doces',
    description: `${item.product}${item.sub_product ? ` - ${item.sub_product}` : ''}${item.size ? ` (${item.size})` : ''}`,
    basePrice: 0,
    pricePerPerson: Number(item.price) || 50,
    totalPrice: 0,
    price: Number(item.price) || 50,
    category: 'doces' as SupplierCategory,
    imageUrl: "/placeholder.svg",
    rating: 4.5,
    logoUrl: "/placeholder.svg",
    isPopular: false,
    supplier: item.supplier ? {
      id: item.supplier.id,
      name: item.supplier.name,
      logo_url: item.supplier.logo_url,
      contact_email: item.supplier.contact_email,
      contact_phone: item.supplier.contact_phone,
      description: item.supplier.description
    } : undefined,
    products: [{
      id: item.id,
      name: item.product || 'Produto de Doces',
      description: `${item.product}${item.sub_product ? ` - ${item.sub_product}` : ''}`,
      price: Number(item.price) || 50,
      category: 'doces',
      imageUrl: "/placeholder.svg",
      available: true,
      additional_item: 'Doces especiais por pessoa',
      price_additional_hour: null,
      necessary_items: null,
      special_pricing: false,
      special_price: null,
      supplier_email: item.supplier?.contact_email || ''
    }]
  };
  
  supplier.totalPrice = calculateSupplierPrice(supplier, guestCount, eventData);
  
  return supplier;
};

const transformDecorationData = (item: any, eventData: EventData): SupplierOption => {
  const guestCount = Number(eventData.guests) || 0;
  
  const supplier: SupplierOption = {
    id: `decoration_${item.id}`,
    name: item.product || 'Produto de Decoração',
    description: `${item.product}${item.sub_product ? ` - ${item.sub_product}` : ''}${item.size ? ` (${item.size})` : ''}${item.color ? ` - ${item.color}` : ''}`,
    basePrice: 0,
    pricePerPerson: Number(item.price) || 100,
    totalPrice: 0,
    price: Number(item.price) || 100,
    category: 'decoracao' as SupplierCategory,
    imageUrl: item.image_url || "/placeholder.svg",
    rating: 4.5,
    logoUrl: "/placeholder.svg",
    isPopular: false,
    supplier: item.supplier ? {
      id: item.supplier.id,
      name: item.supplier.name,
      logo_url: item.supplier.logo_url,
      contact_email: item.supplier.contact_email,
      contact_phone: item.supplier.contact_phone,
      description: item.supplier.description
    } : undefined,
    products: [{
      id: item.id,
      name: item.product || 'Produto de Decoração',
      description: `${item.product}${item.sub_product ? ` - ${item.sub_product}` : ''}`,
      price: Number(item.price) || 100,
      category: 'decoracao',
      imageUrl: item.image_url || "/placeholder.svg",
      available: true,
      additional_item: 'Itens de decoração temática',
      price_additional_hour: null,
      necessary_items: null,
      special_pricing: false,
      special_price: null,
      supplier_email: item.supplier?.contact_email || ''
    }]
  };
  
  supplier.totalPrice = calculateSupplierPrice(supplier, guestCount, eventData);
  
  return supplier;
};

export const fetchAllSuppliers = async (): Promise<SupplierOption[]> => {
  try {
    const { data, error } = await supabase
      .from('suppliers_product')
      .select(`
        *,
        supplier:suppliers(
          id,
          name,
          logo_url,
          contact_email,
          contact_phone,
          description
        )
      `)
      .eq('available', true);

    if (error) {
      console.error("Error fetching all suppliers:", error);
      return [];
    }

    // Para fetchAllSuppliers, usamos dados padrão para o cálculo
    const defaultEventData = {
      guests: "20",
      budget: "2000",
      eventType: "personalizado",
      selectedCategories: [],
      date: new Date().toISOString(),
      location: { city: "São Paulo", state: "SP" }
    };

    return data?.map(item => transformSupplierData(item, defaultEventData)) || [];
  } catch (error) {
    console.error("Error in fetchAllSuppliers:", error);
    return [];
  }
};

// Mapear categoria do frontend para categoria do banco de dados
const mapCategoryToDatabase = (category: string): SupplierCategory => {
  const categoryMap: { [key: string]: SupplierCategory } = {
    'salgados': 'buffet',
    'doces': 'doces',
    'decoracao': 'decoracao',
    'descartaveis': 'descartaveis'
  };
  
  return categoryMap[category] || category as SupplierCategory;
};

export const getSupplierRecommendations = async (
  eventData: EventData,
  selectedCategories: string[]
): Promise<{ [key: string]: SupplierOption[] }> => {
  const recommendations: { [key: string]: SupplierOption[] } = {};

  console.log("🔍 [getSupplierRecommendations] Processing categories:", selectedCategories);
  console.log("🔍 [getSupplierRecommendations] Event data:", eventData);

  for (const category of selectedCategories) {
    try {
      console.log(`\n🔍 [CATEGORY DEBUG] Processing: ${category}`);
      
      // Mapear categoria para o banco de dados ANTES de fazer a consulta
      const databaseCategory = mapCategoryToDatabase(category);
      console.log(`🔍 [CATEGORY DEBUG] Mapping "${category}" to database category "${databaseCategory}"`);
      
      const suppliers = await fetchSuppliersByCategory(databaseCategory, eventData);
      
      // Manter a chave original do frontend
      recommendations[category] = suppliers;
      
      console.log(`🔍 [CATEGORY DEBUG] Found ${suppliers.length} suppliers for "${category}" (mapped to ${databaseCategory})`);
    } catch (error) {
      console.error(`❌ [ERROR] Error fetching recommendations for ${category}:`, error);
      recommendations[category] = [];
    }
  }

  console.log("\n🔍 [getSupplierRecommendations] Final recommendations:", 
    Object.keys(recommendations).map(key => ({
      category: key,
      count: recommendations[key].length,
      suppliers: recommendations[key].map(s => s.name)
    })));

  return recommendations;
};

// Helper function to check supplier availability based on available_events or available_dates_events
const checkSupplierAvailability = (supplier: any, eventDate: Date): boolean => {
  // Se tem available_events definido (incluindo 0), considerar como configurado
  if (supplier.available_events !== null && supplier.available_events !== undefined) {
    // 0 significa temporariamente indisponível, mas ainda mostra no sistema
    return supplier.available_events >= 0;
  }
  
  // Se não tem available_events ou é 0, verificar available_dates_events
  if (supplier.available_dates_events && typeof supplier.available_dates_events === 'object') {
    try {
      const availableDates = supplier.available_dates_events;
      
      // Formatar a data do evento para comparação (YYYY-MM-DD)
      const eventDateString = eventDate.toISOString().split('T')[0];
      
      // Verificar se existe uma entrada para a data do evento
      if (availableDates[eventDateString] && availableDates[eventDateString].available_events > 0) {
        return true;
      }
      
      // Se não encontrou a data específica, considerar indisponível
      return false;
    } catch (error) {
      console.error('Error parsing available_dates_events:', error);
      return false;
    }
  }
  
  // Se não tem nenhum dos campos de disponibilidade, considerar indisponível
  return false;
};
