
import { SupplierOption } from "../types/supplierTypes";
import { EventData } from "../types";
import { 
  calculateSupplierPrice, 
  calculateTotalCost, 
  isOverBudget, 
  formatPrice 
} from "./supplier/priceUtils";
import { transformSupplierData } from "./supplier/transformer";
import { fetchSuppliersByCategory, getSupplierRecommendations } from "./supplier/supplierApi";

export const calculatePriceForSupplier = (
  supplier: SupplierOption,
  guestCount: number,
  eventData: EventData,
  platformTax?: number
): number => {
  return calculateSupplierPrice(supplier, guestCount, eventData, platformTax);
};

export const getMaxPricePerPersonForCategory = (
  budget: number,
  guestCount: number,
  categorySuppliers: SupplierOption[]
): number => {
  const maxBudgetPerCategory = budget * 0.4; // 40% do orçamento por categoria
  return maxBudgetPerCategory / guestCount;
};

export const getAffordableSuppliersForCategory = (
  categorySuppliers: string[],
  budget: number,
  guestCount: number,
  eventData: EventData
): SupplierOption[] => {
  // This function now returns mock suppliers for the given categories
  return categorySuppliers.map((categoryId, index) => ({
    id: `supplier-${categoryId}-${index}`,
    name: `Fornecedor ${categoryId}`,
    description: `Serviços de ${categoryId} de qualidade`,
    basePrice: Math.floor(Math.random() * 500) + 100,
    pricePerPerson: Math.floor(Math.random() * 50) + 10,
    totalPrice: 0, // Will be calculated
    price: Math.floor(Math.random() * 50) + 10,
    category: categoryId as any,
    imageUrl: "/placeholder.svg",
    rating: 4.5,
    logoUrl: "/placeholder.svg",
    isPopular: Math.random() > 0.5,
    products: []
  })).filter(supplier => {
    const totalPrice = calculateSupplierPrice(supplier, guestCount, eventData);
    return totalPrice <= budget;
  });
};

export const getRealSupplierOptions = async (
  categories: string[],
  eventData: EventData
): Promise<SupplierOption[]> => {
  try {
    console.log("🔍 [getRealSupplierOptions] Fetching for categories:", categories);
    
    // Use the getSupplierRecommendations function that handles category mapping
    const recommendationsByCategory = await getSupplierRecommendations(eventData, categories);
    
    const allSuppliers: SupplierOption[] = [];
    
    // Flatten the recommendations into a single array
    categories.forEach(category => {
      const suppliers = recommendationsByCategory[category] || [];
      console.log(`🔍 [getRealSupplierOptions] Category ${category}: ${suppliers.length} suppliers found`);
      allSuppliers.push(...suppliers);
    });
    
    console.log(`🔍 [getRealSupplierOptions] Total suppliers found: ${allSuppliers.length}`);
    return allSuppliers;
  } catch (error) {
    console.error("Error fetching real suppliers:", error);
    // Return mock data as fallback
    return getAffordableSuppliersForCategory(categories, Number(eventData.budget), Number(eventData.guests), eventData);
  }
};

export const calculateBudgetUtilization = (
  selectedSuppliers: { [key: string]: SupplierOption | null },
  guestCount: number,
  budget: number,
  eventData: EventData
): number => {
  const totalCost = calculateTotalCost(selectedSuppliers, guestCount, eventData);
  return (totalCost / budget) * 100;
};

export const sortSuppliersByPrice = (suppliers: SupplierOption[]): SupplierOption[] => {
  return [...suppliers].sort((a, b) => {
    const priceA = a.basePrice + (a.pricePerPerson || 0);
    const priceB = b.basePrice + (b.pricePerPerson || 0);
    return priceA - priceB;
  });
};

export const filterSuppliersByBudget = (
  suppliers: SupplierOption[],
  maxBudget: number,
  guestCount: number,
  eventData: EventData,
  platformTax?: number
): SupplierOption[] => {
  return suppliers.filter(supplier => {
    const totalPrice = calculateSupplierPrice(supplier, guestCount, eventData, platformTax);
    return totalPrice <= maxBudget;
  });
};

// Re-export common functions
export { 
  calculateSupplierPrice, 
  calculateTotalCost, 
  isOverBudget, 
  formatPrice 
};
