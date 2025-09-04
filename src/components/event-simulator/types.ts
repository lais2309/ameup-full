export interface EventData {
  eventType: string;
  guests: string | number;
  location: {
    city: string;
    state: string;
    cep?: string;
    street?: string;
    neighborhood?: string;
    streetNumber?: string;
    complement?: string;
    noNumber?: boolean;
  };
  selectedCategories: string[];
  budget: string;
  date: string;
  preferences?: {
    dietaryRestrictions?: string[];
    cuisine?: string[];
    userRole?: string;
    foodOption?: string;
    desiredSupplier?: string;
    additionalDetails?: string;
  };
  eventName?: string;
  eventAddress?: string;
  eventTime?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  password?: string;
  additionalInfo?: string;
  selectedSuppliers?: { [key: string]: any };
  calculatedTotal?: number;
  cep?: string; // Add cep property at the root level
}

export interface AIResponse {
  suggestion: string;
  error?: string;
}

export interface ConversationItem {
  user_message: string;
  ai_response: string | null;
}

export interface CategoryRecommendation {
  categoryId: string;
  supplierOptions: any[];
}

export interface FinalSelection {
  categoryId: string;
  supplier: any;
}

// Re-export type from supplierTypes.ts
export type { SupplierOption } from "./types/supplierTypes";
