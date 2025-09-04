
import { SupplierRecommendationsState } from "./types";
import { SupplierOption } from "../../types/supplierTypes";
import { EventData } from "../../types";
import { getInitialState } from "./initialState";
import { getCategoryRecommendationsSync } from "../../utils/recommendationUtils";

// Handle selecting a supplier
export const handleSelectSupplier = (
  state: SupplierRecommendationsState,
  supplier: SupplierOption,
  currentCategory: any,
  recommendations: any[]
): SupplierRecommendationsState => {
  // Add selected supplier to our list
  // Update the selected suppliers record
  const newSelectedSuppliers = { ...state.selectedSuppliers };
  let newTotalCost = state.totalCost || 0;
  
  // Find the category for this supplier
  const categoryKey = supplier.category || currentCategory.categoryId;
  
  // If there was a previous selection for this category, remove its cost
  if (newSelectedSuppliers[categoryKey] && newSelectedSuppliers[categoryKey]?.totalPrice) {
    newTotalCost -= newSelectedSuppliers[categoryKey]?.totalPrice || 0;
  }
  
  // Add the new selection with proper category
  newSelectedSuppliers[categoryKey] = supplier;
  
  // Add the new selection's cost
  newTotalCost += supplier.totalPrice || 0;
  const isOverBudgetValue = newTotalCost > Number(state.remainingBudget);
  
  // Check if we've processed all categories
  const isLastCategory = (state.currentCategoryIndex || 0) >= recommendations.length - 1;
  
  // Update state
  return {
    ...state,
    selectedSuppliers: newSelectedSuppliers,
    totalCost: newTotalCost,
    displayOverBudgetWarning: isOverBudgetValue,
    currentCategoryIndex: isLastCategory ? state.currentCategoryIndex : (state.currentCategoryIndex || 0) + 1,
    showFinalSummary: isLastCategory
  };
};

// Cancel a specific selection
export const cancelSelection = (
  state: SupplierRecommendationsState, 
  index: number, 
  selectedSuppliersArray: { categoryId: string; supplier: SupplierOption }[]
): SupplierRecommendationsState => {
  if (index < 0 || index >= selectedSuppliersArray.length) return state;
  
  const categoryToCancel = selectedSuppliersArray[index].categoryId;
  
  if (state.selectedSuppliers[categoryToCancel]) {
    const newSelectedSuppliers = { ...state.selectedSuppliers };
    const removedCost = newSelectedSuppliers[categoryToCancel]?.totalPrice || 0;
    newSelectedSuppliers[categoryToCancel] = null;
    
    // Recalculate total cost
    const newTotalCost = (state.totalCost || 0) - removedCost;
    const isOverBudgetValue = newTotalCost > Number(state.remainingBudget);
    
    return {
      ...state,
      selectedSuppliers: newSelectedSuppliers,
      totalCost: newTotalCost,
      displayOverBudgetWarning: isOverBudgetValue
    };
  }
  
  return state;
};

// Navigate to a specific category
export const navigateToCategory = (
  state: SupplierRecommendationsState, 
  index: number, 
  recommendations: any[]
): SupplierRecommendationsState => {
  if (index < 0 || index >= recommendations.length) return state;
  
  return {
    ...state,
    currentCategoryIndex: index,
    showFinalSummary: false
  };
};

// Adjust a selection (remove it and navigate to its category)
export const adjustSelection = (
  state: SupplierRecommendationsState, 
  categoryIndex: number, 
  selectedSuppliersArray: { categoryId: string; supplier: SupplierOption }[], 
  recommendations: any[]
): SupplierRecommendationsState => {
  const categoryToAdjust = selectedSuppliersArray[categoryIndex]?.categoryId;
  
  if (!categoryToAdjust) return state;
  
  // Find the index in recommendations that matches this category
  const recommendationIndex = recommendations.findIndex(
    rec => rec.categoryId === categoryToAdjust
  );
  
  if (recommendationIndex === -1) return state;
  
  // Remove the selection from this category
  const newSelectedSuppliers = { ...state.selectedSuppliers };
  
  if (newSelectedSuppliers[categoryToAdjust]) {
    const removedCost = newSelectedSuppliers[categoryToAdjust]?.totalPrice || 0;
    newSelectedSuppliers[categoryToAdjust] = null;
    
    // Recalculate total cost
    const newTotalCost = (state.totalCost || 0) - removedCost;
    const isOverBudgetValue = newTotalCost > Number(state.remainingBudget);
    
    return {
      ...state,
      selectedSuppliers: newSelectedSuppliers,
      totalCost: newTotalCost,
      currentCategoryIndex: recommendationIndex,
      showFinalSummary: false,
      displayOverBudgetWarning: isOverBudgetValue
    };
  }
  
  return state;
};

// Reset recommendations
export const resetRecommendations = (
  eventData: EventData,
  setIsOverBudget: (value: boolean) => void
): {
  state: SupplierRecommendationsState;
  recommendations: any[];
} => {
  const newState = getInitialState(eventData);
  const newRecommendations = getCategoryRecommendationsSync(eventData, setIsOverBudget);
  
  return {
    state: newState,
    recommendations: newRecommendations
  };
};
