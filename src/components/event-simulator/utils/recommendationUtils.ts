
import { useState, useEffect } from "react";
import { CategoryRecommendation, EventData } from "../types";
import { getAffordableSuppliersForCategory, getRealSupplierOptions } from "./supplierPriceUtils";

// Get all selected categories and map them to supplier categories
export const getCategoryRecommendations = async (
  eventData: EventData,
  setIsOverBudget: (value: boolean) => void
): Promise<CategoryRecommendation[]> => {
  const budgetAmount = Number(eventData.budget);
  const guestCount = Number(eventData.guests);
  
  console.log("Getting recommendations for categories:", eventData.selectedCategories);
  
  // Process all selected categories to ensure each one gets recommendations
  const recommendationsPromises = eventData.selectedCategories.map(async categoryId => {
    console.log(`Buscando fornecedores para a categoria ${categoryId}`);
    
    // First try to get real supplier options
    let supplierOptions = [];
    
    // Try to get real suppliers first
    supplierOptions = await getRealSupplierOptions([categoryId], eventData);
    console.log(`Found ${supplierOptions.length} real suppliers for ${categoryId}`);
    
    // If no real suppliers found, fall back to generated options
    if (supplierOptions.length === 0) {
      console.log(`No real suppliers found for ${categoryId}, generating options`);
      supplierOptions = getAffordableSuppliersForCategory(
        [categoryId],
        budgetAmount,
        guestCount,
        eventData
      );
    }
    
    // Check if any supplier option is over budget
    const totalOptions = getAffordableSuppliersForCategory([categoryId], Number.MAX_VALUE, guestCount, eventData);
        
    // If all options are over budget, set the flag
    if (totalOptions.length > 0 && supplierOptions.length === 0) {
      console.log(`All options for ${categoryId} are over budget`);
      setIsOverBudget(true);
    }
    
    return {
      categoryId,
      supplierOptions
    };
  });
  
  const recommendations = await Promise.all(recommendationsPromises);
  const filteredRecommendations = recommendations.filter(rec => rec.supplierOptions.length > 0);
  
  console.log("Final recommendations:", filteredRecommendations);
  
  // If we filtered out all recommendations but there were categories selected,
  // that means all categories are over budget
  if (filteredRecommendations.length === 0 && eventData.selectedCategories.length > 0) {
    console.log("All categories are over budget");
    setIsOverBudget(true);
  }
  
  return filteredRecommendations as CategoryRecommendation[];
};

// Create a hook for async category recommendations 
export const useAsyncCategoryRecommendations = (
  eventData: EventData,
  setIsOverBudget: (value: boolean) => void
) => {
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadRecommendations = async () => {
      try {
        setLoading(true);
        console.log("Loading recommendations with event data:", eventData);
        
        // Use the selected categories from eventData, or fallback to default if empty
        const selectedCategories = eventData.selectedCategories && eventData.selectedCategories.length > 0 
          ? eventData.selectedCategories 
          : ['salgados', 'doces', 'decoracao', 'descartaveis'];
        
        console.log("Selected categories for loading:", selectedCategories);
        
        const categoryRecommendations = await getCategoryRecommendations(
          { ...eventData, selectedCategories }, 
          setIsOverBudget
        );
        
        if (isMounted) {
          setRecommendations(categoryRecommendations);
          setLoading(false);
        }
      } catch (error) {
        console.error("Error loading recommendations:", error);
        if (isMounted) {
          setRecommendations([]);
          setLoading(false);
        }
      }
    };

    loadRecommendations();

    return () => {
      isMounted = false;
    };
  }, [eventData, setIsOverBudget]);

  return { recommendations, loading };
};

// Create a non-async wrapper for compatibility with existing code
export const getCategoryRecommendationsSync = (
  eventData: EventData,
  setIsOverBudget: (value: boolean) => void
): any[] => {
  try {
    // Log to help with debugging
    console.log("Getting sync recommendations with event data:", eventData);
    
    // Use the ACTUAL selected categories from eventData, not defaults
    const selectedCategories = eventData.selectedCategories && eventData.selectedCategories.length > 0 
      ? eventData.selectedCategories 
      : ['salgados', 'doces', 'decoracao', 'descartaveis'];
    
    console.log("Selected categories for sync:", selectedCategories);
    
    // Return empty recommendations that match the selected categories
    return selectedCategories.map(categoryId => ({
      categoryId,
      supplierOptions: []
    }));
  } catch (error) {
    console.error("Error getting category recommendations:", error);
    return [];
  }
};

// Helper function to asynchronously populate recommendations
const populateRecommendations = async (
  recommendations: any[],
  eventData: EventData,
  setIsOverBudget: (value: boolean) => void
) => {
  try {
    // Get supplier options for each category
    const allSupplierOptions = await getRealSupplierOptions(
      recommendations.map(rec => rec.categoryId),
      eventData
    );
    
    console.log("All supplier options:", allSupplierOptions);
    
    // Group supplier options by category
    const optionsByCategory: Record<string, any[]> = {};
    allSupplierOptions.forEach(option => {
      const category = option.category?.toString() || '';
      if (!optionsByCategory[category]) {
        optionsByCategory[category] = [];
      }
      optionsByCategory[category].push(option);
    });
    
    // Update each recommendation with its supplier options
    recommendations.forEach((recommendation, index) => {
      const categoryId = recommendation.categoryId;
      recommendation.supplierOptions = optionsByCategory[categoryId] || [];
      
      // For debugging
      console.log(`Category ${categoryId} has ${recommendation.supplierOptions.length} options`);
    });
    
    // Check if any recommendation is overbudget
    const budget = parseFloat(eventData.budget?.toString() || '0');
    const isAnyOverBudget = recommendations.some(rec => {
      return rec.supplierOptions.every((opt: any) => opt.totalPrice > budget);
    });
    
    setIsOverBudget(isAnyOverBudget);
  } catch (error) {
    console.error("Error populating recommendations:", error);
  }
};
