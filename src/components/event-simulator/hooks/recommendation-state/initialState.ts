
import { SupplierRecommendationsState } from "./types";
import { EventData } from "../../types";

// Initialize the state for supplier recommendations
export const getInitialState = (eventData: EventData): SupplierRecommendationsState => ({
  currentCategoryIndex: 0,
  selectedSuppliers: {},
  isLoading: false,
  remainingBudget: Number(eventData.budget),
  totalSpent: 0,
  displayOverBudgetWarning: false,
  totalCost: 0,
  showFinalSummary: false,
  isOverBudget: false
});
