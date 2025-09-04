
import { SupplierOption } from "../../types/supplierTypes";
import { FinalSelection } from "../../types";

// State for the supplier recommendation system
export interface SupplierRecommendationsState {
  currentCategoryIndex: number;
  selectedSuppliers: {
    [key: string]: SupplierOption | null;
  };
  isLoading: boolean;
  remainingBudget: number;
  totalSpent: number;
  displayOverBudgetWarning: boolean;
  totalCost: number;
  showFinalSummary: boolean;
  isOverBudget: boolean;
}

// Return type for the useSupplierRecommendations hook
export interface SupplierRecommendationsResult {
  currentCategory: any;
  recommendations: any[];
  selectedSuppliers: FinalSelection[];
  totalCost: number;
  displayOverBudgetWarning: boolean;
  showFinalSummary: boolean;
  isOverBudget: boolean;
  currentCategoryIndex: number;
  handleSelectSupplier: (supplier: SupplierOption) => void;
  resetRecommendations: () => void;
  adjustSelection: (categoryIndex: number) => void;
  cancelSelection: (index: number) => void;
  navigateToCategory: (index: number) => void;
}
