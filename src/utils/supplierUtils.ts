// Utility functions for handling multiple service types in suppliers

export const parseServiceTypes = (serviceType: string): string[] => {
  if (!serviceType) return [];
  return serviceType.split(',').map(type => type.trim()).filter(Boolean);
};

export const hasServiceType = (supplier: { service_type: string }, categoryId: string): boolean => {
  const types = parseServiceTypes(supplier.service_type);
  
  // Normalize supplier types: remove accents, lowercase, trim
  const normalizedTypes = types.map(type => 
    type.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
  );
  
  // Normalize categoryId the same way
  const normalizedCategoryId = categoryId.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  
  // Map database values to category IDs
  const categoryMapping: { [key: string]: string[] } = {
    'buffet': ['buffet', 'salgados'],
    'doces': ['doces', 'doce', 'gourmet'],
    'decoracao': ['decoracao', 'decoração'],
    'descartaveis': ['descartaveis', 'descartáveis', 'descartavel'],
    'bolo': ['bolo', 'bolos', 'cake']
  };
  
  const possibleMatches = categoryMapping[normalizedCategoryId] || [normalizedCategoryId];
  return possibleMatches.some(match => normalizedTypes.includes(match));
};

export const getSupplierCategories = (supplier: { service_type: string }): string[] => {
  return parseServiceTypes(supplier.service_type);
};

export const formatServiceTypes = (types: string[]): string => {
  return types.join(', ');
};

export const getCategoryIcon = (serviceType: string) => {
  switch (serviceType) {
    case 'buffet': return '🍽️';
    case 'doces': return '🧁';
    case 'decoracao': return '🎨';
    case 'descartaveis': return '🥤';
    case 'bolo': return '🎂';
    default: return '📦';
  }
};

export const getCategoryColor = (serviceType: string) => {
  switch (serviceType) {
    case 'buffet': return 'bg-blue-500';
    case 'doces': return 'bg-pink-500';
    case 'decoracao': return 'bg-green-500';
    case 'descartaveis': return 'bg-orange-500';
    case 'bolo': return 'bg-purple-500';
    default: return 'bg-gray-500';
  }
};

export const getCategoryName = (categoryId: string): string => {
  switch (categoryId) {
    case 'buffet': return 'Buffet';
    case 'doces': return 'Doces';
    case 'decoracao': return 'Decoração';
    case 'descartaveis': return 'Descartáveis';
    case 'bolo': return 'Bolos';
    default: return categoryId;
  }
};

export interface CategoryProductCount {
  categoryId: string;
  count: number;
}

// OPTIMIZED: Get all category product counts in a single database call
export const getAllCategoryProductCounts = async (
  supplierId: string,
  supabase: any
): Promise<CategoryProductCount[]> => {
  try {
    const { data, error } = await supabase.rpc('get_supplier_product_counts', {
      supplier_uuid: supplierId
    });

    if (error) {
      console.error('Error fetching product counts:', error);
      return [];
    }

    return (data || []).map((row: { category: string; count: number }) => ({
      categoryId: row.category,
      count: Number(row.count)
    }));
  } catch (error) {
    console.error('Error in getAllCategoryProductCounts:', error);
    return [];
  }
};

// OPTIMIZED: Get specific category count from cached results
export const calculateCategoryProductCount = async (
  supplierId: string, 
  categoryId: string,
  supabase: any
): Promise<number> => {
  try {
    // Normalize category mapping to handle both old and new formats
    const normalizedCategory = categoryId.toLowerCase();
    const categoryMapping: { [key: string]: string } = {
      'buffet': 'buffet',
      'salgados': 'buffet', // Map legacy "salgados" to buffet
      'doces': 'doces',
      'decoracao': 'decoracao',
      'decoração': 'decoracao', // Handle accented version
      'descartaveis': 'descartaveis',
      'descartáveis': 'descartaveis', // Handle accented version
      'bolo': 'bolo',
      'bolos': 'bolo' // Handle plural version
    };
    
    const mappedCategory = categoryMapping[normalizedCategory] || normalizedCategory;
    
    // Get all counts in single call and find the specific one
    const allCounts = await getAllCategoryProductCounts(supplierId, supabase);
    const categoryCount = allCounts.find(item => item.categoryId === mappedCategory);
    
    return categoryCount?.count || 0;
  } catch (error) {
    console.error(`Error calculating product count for category ${categoryId}:`, error);
    return 0;
  }
};