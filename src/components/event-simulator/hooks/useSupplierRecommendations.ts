
import { useState, useEffect } from "react";
import { EventData, FinalSelection } from "../types";
import { SupplierOption } from "../types/supplierTypes";
import { getCategoryRecommendationsSync } from "../utils/recommendationUtils";
import { SupplierRecommendationsState, SupplierRecommendationsResult } from "./recommendation-state/types";
import { getInitialState } from "./recommendation-state/initialState";
import * as actions from "./recommendation-state/actions";

export const useSupplierRecommendations = (eventData: EventData): SupplierRecommendationsResult => {
  // Set overbudget state
  const [isOverBudget, setIsOverBudget] = useState(false);
  
  // State for the supplier recommendations flow
  const [state, setState] = useState<SupplierRecommendationsState>(
    getInitialState(eventData)
  );
  
  // Store recommendations in a state to prevent re-computation on each render
  const [recommendations, setRecommendations] = useState(
    getCategoryRecommendationsSync(eventData, setIsOverBudget)
  );
  
  // Update isOverBudget in state when it changes
  useEffect(() => {
    if (isOverBudget !== state.isOverBudget) {
      setState(prev => ({ ...prev, isOverBudget }));
    }
  }, [isOverBudget, state.isOverBudget]);
  
  const currentCategory = recommendations[state.currentCategoryIndex || 0];
  
  // Action handlers
  const handleSelectSupplier = (supplier: SupplierOption) => {
    setState(prevState => 
      actions.handleSelectSupplier(prevState, supplier, currentCategory, recommendations)
    );
  };
  
  // Convert selectedSuppliers object to array for easier manipulation
  const selectedSuppliersArray: FinalSelection[] = Object.entries(state.selectedSuppliers)
    .filter(([_, supplier]) => supplier !== null)
    .map(([category, supplier]) => ({
      categoryId: category,
      supplier: supplier as SupplierOption
    }));
  
  // Add a function to cancel a specific selection
  const cancelSelection = (index: number) => {
    setState(prevState => actions.cancelSelection(prevState, index, selectedSuppliersArray));
  };
  
  // Add function to navigate to a specific category
  const navigateToCategory = (index: number) => {
    setState(prevState => actions.navigateToCategory(prevState, index, recommendations));
  };
  
  // Reset recommendations
  const resetRecommendations = () => {
    const { state: newState, recommendations: newRecommendations } = actions.resetRecommendations(eventData, setIsOverBudget);
    setState(newState);
    setRecommendations(newRecommendations);
  };
  
  // Adjust selection
  const adjustSelection = (categoryIndex: number) => {
    setState(prevState => actions.adjustSelection(prevState, categoryIndex, selectedSuppliersArray, recommendations));
  };
  
  // Combine state and actions
  return {
    currentCategory,
    recommendations,
    selectedSuppliers: selectedSuppliersArray,
    totalCost: state.totalCost || 0,
    displayOverBudgetWarning: state.displayOverBudgetWarning || false,
    showFinalSummary: state.showFinalSummary || false,
    isOverBudget: state.isOverBudget || false,
    currentCategoryIndex: state.currentCategoryIndex || 0,
    handleSelectSupplier,
    resetRecommendations,
    adjustSelection,
    cancelSelection,
    navigateToCategory
  };
};
