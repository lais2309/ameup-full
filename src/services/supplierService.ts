
import { SupplierData, SupplierOrder, SupplierDelivery, SupplierReview, FinancialData, SupplierProduct } from "@/components/event-simulator/types/supplierTypes";

export const getSupplierData = async (email: string): Promise<SupplierData> => {
  console.log("Fetching supplier data for:", email);
  
  return {
    supplierName: "Fornecedor",
    description: "",
    products: [],
    category: "Buffet",
    orders: [],
    deliveries: [],
    reviews: [],
    financialData: {
      id: "",
      month: "",
      soldItems: 0,
      revenue: 0,
      totalRevenue: 0,
      monthlyRevenue: 0,
      averageOrderValue: 0,
      profit: 0,
      expenses: 0,
      growth: 0,
      pendingPayments: 0,
      receivedPayments: 0,
      processingPayments: 0,
      totalOrdersValue: 0,
      pendingOrdersValue: 0,
      commission: 0,
      receivable: 0,
      transfers: []
    },
    menuItems: [],
    storeHours: [
      { dayOfWeek: "monday", day: "Segunda", open: "08:00", close: "18:00", isOpen: true },
      { dayOfWeek: "tuesday", day: "Terça", open: "08:00", close: "18:00", isOpen: true },
      { dayOfWeek: "wednesday", day: "Quarta", open: "08:00", close: "18:00", isOpen: true },
      { dayOfWeek: "thursday", day: "Quinta", open: "08:00", close: "18:00", isOpen: true },
      { dayOfWeek: "friday", day: "Sexta", open: "08:00", close: "20:00", isOpen: true },
      { dayOfWeek: "saturday", day: "Sábado", open: "09:00", close: "17:00", isOpen: true },
      { dayOfWeek: "sunday", day: "Domingo", open: "10:00", close: "15:00", isOpen: false }
    ],
    orderLimit: 5,
    storeStatus: "open",
    profileImage: "",
    availableDates: [],
    partyDuration: 6
  };
};

export const updateSupplierAvailability = async (email: string, availability: any): Promise<boolean> => {
  console.log("Updating availability for supplier:", email, availability);
  return true;
};

export const createOrdersFromEvent = async (event: any): Promise<boolean> => {
  console.log("Creating orders from event:", event);
  return true;
};
