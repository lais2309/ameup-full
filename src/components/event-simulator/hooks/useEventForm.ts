import { useState } from "react";
import { EventData } from "../types";

export const useEventForm = () => {
  // Initialize form state with empty values
  const initialEventData: EventData = {
    eventType: "",
    guests: "0",
    location: {
      city: "",
      state: "",
      cep: "",
      street: "",
      neighborhood: "",
      streetNumber: "",
      complement: "",
      noNumber: false
    },
    selectedCategories: [],
    preferences: {
      dietaryRestrictions: [],
      cuisine: [],
      userRole: "",
      foodOption: "",
      desiredSupplier: "",
      additionalDetails: ""
    },
    budget: "",
    date: "",
    eventName: "",
    eventAddress: "",
    eventTime: "",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    password: ""
  };

  // Form state
  const [eventData, setEventData] = useState<EventData>(initialEventData);

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name === "neighborhood" || name === "city" || name === "state" || name === "cep" || 
        name === "street" || name === "streetNumber" || name === "complement") {
      setEventData(prev => ({
        ...prev,
        location: { ...prev.location, [name]: value }
      }));
    } else if (name === "noNumber") {
      // Handle noNumber as boolean
      setEventData(prev => ({
        ...prev,
        location: { ...prev.location, noNumber: value === "true" }
      }));
    } else if (name === "foodOption" || name === "userRole" || name === "desiredSupplier" || name === "additionalDetails") {
      setEventData(prev => ({
        ...prev,
        preferences: { ...prev.preferences, [name]: value }
      }));
    } else {
      setEventData(prev => ({ ...prev, [name]: value }));
    }
  };

  // Event type selection handler
  const handleSelectEventType = (eventType: string) => {
    setEventData(prev => ({ ...prev, eventType }));
  };

  // Category toggle handler
  const handleCategoryToggle = (categoryId: string) => {
    setEventData(prev => {
      const selectedCategories = [...prev.selectedCategories];
      if (selectedCategories.includes(categoryId)) {
        return {
          ...prev,
          selectedCategories: selectedCategories.filter(id => id !== categoryId)
        };
      } else {
        return {
          ...prev,
          selectedCategories: [...selectedCategories, categoryId]
        };
      }
    });
  };

  // Food option selection handler
  const handleFoodOptionSelect = (option: string) => {
    setEventData(prev => ({
      ...prev,
      preferences: { ...prev.preferences, foodOption: option }
    }));
  };

  // User role selection handler
  const handleUserRoleSelect = (role: string) => {
    setEventData(prev => ({
      ...prev,
      preferences: { ...prev.preferences, userRole: role }
    }));
  };

  // Budget value handler
  const setBudget = (value: number[]) => {
    setEventData(prev => ({
      ...prev,
      budget: value[0].toString()
    }));
  };

  // Reset form state
  const resetForm = () => {
    setEventData(initialEventData);
  };

  return {
    eventData,
    setEventData,
    handleInputChange,
    handleSelectEventType,
    handleCategoryToggle,
    handleFoodOptionSelect,
    handleUserRoleSelect,
    setBudget,
    resetForm
  };
};
