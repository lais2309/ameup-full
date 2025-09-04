
export interface SupplierReview {
  id: string;
  client_name: string;
  rating: number;
  comment: string;
  date: string;
  event_type: string;
  // Compatibility fields
  clientName?: string;
  eventName?: string;
  orderId?: string;
  replied?: boolean;
}

export interface FinancialData {
  id: string;
  month: string;
  soldItems: number;
  revenue: number;
  totalRevenue: number;
  monthlyRevenue: number;
  averageOrderValue: number;
  profit: number;
  expenses: number;
  growth: number;
  pendingPayments: number;
  receivedPayments: number;
  processingPayments: number;
  totalOrdersValue: number;
  pendingOrdersValue: number;
  commission: number;
  receivable: number;
  transfers: any[];
}
