
import { calculateDeliveryDate, needsEarlyDelivery, formatDateForStorage } from './dateUtils';
import { supabase } from '@/integrations/supabase/client';
import { formatMonetaryValue } from './persistSimulation';

export interface PaymentInfo {
  account_id: string;
  date: string;
  status: string;
  percentage: number;
  observation: string;
  total_price: number;
  ameup_tax: number | null;
  total_split: number;
  ameup_value: number | null;
  date_custody?: string;
}

export interface DeliverySupplierData {
  supplier_id: string;
  supplier_name: string;
  supplier_logo?: string;
  category: string;
  start_time: string;
  end_time: string;
  delivery_address: string;
  status: string;
  date_delivery?: string;
  value?: number;
  payments?: PaymentInfo[];
}

/**
 * Extracts total price from supplier data based on category structure
 */
const extractTotalPrice = (supplierData: any, categoryKey: string): number => {
  // For salgados category: sum totalPrice from items array
  if (categoryKey === 'salgados' && supplierData.items && Array.isArray(supplierData.items)) {
    const total = supplierData.items.reduce((total: number, item: any) => {
      const itemPrice = formatMonetaryValue(item.totalPrice || item.price || 0);
      return total + itemPrice;
    }, 0);
    return formatMonetaryValue(total);
  }
  
  // For other categories (doces, decoracao, descartaveis): use direct totalPrice
  return formatMonetaryValue(supplierData.totalPrice || supplierData.price || 0);
};

/**
 * Gets supplier method (percentage) from supplier data
 */
const getSupplierMethod = async (supplierId: string): Promise<number> => {
  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('method_supplier')
      .eq('id', supplierId)
      .single();
    
    if (error || !data) {
      return 100; // Default to 100% if not found
    }
    
    return data.method_supplier || 100;
  } catch (error) {
    console.error('Error fetching supplier method:', error);
    return 100;
  }
};

/**
 * Calculates AmeUp tax using the database function
 */
const calculateAmeUpTaxValue = async (supplierId: string): Promise<number> => {
  try {
    const { data, error } = await supabase
      .rpc('ameup_tax', {
        installment_id: 1, // Default to PIX/cash payment
        card_brand: 'others', // Default card brand
        supplier_ids: [supplierId]
      });

    if (error) {
      console.error('Error calculating AmeUp tax:', error);
      return 0;
    }

    return data || 0;
  } catch (error) {
    console.error('Error calling ameup_tax function:', error);
    return 0;
  }
};

/**
 * Generates payment structure based on supplier method
 */
const generatePayments = (
  totalPrice: number,
  ameupTaxPercentage: number,
  supplierMethod: number,
  eventDate: string
): PaymentInfo[] => {
  const ameupValue = formatMonetaryValue((totalPrice * ameupTaxPercentage) / 100);
  const totalSplit = formatMonetaryValue(totalPrice - ameupValue);
  
  // Calculate date_custody (event_date + 6 days)
  const eventDateObj = new Date(eventDate);
  const dateCustody = new Date(eventDateObj);
  dateCustody.setDate(eventDateObj.getDate() + 6);
  
  // Always create single payment object as per new requirements
  return [{
    account_id: "ACCOUNT_123", // Will be updated with actual account_id from supplier
    date: new Date().toISOString().split('T')[0], // Current date
    status: "aguardando pagamento",
    percentage: supplierMethod,
    observation: supplierMethod === 100 ? "100%" : `${supplierMethod}%`,
    total_price: formatMonetaryValue(totalPrice),
    ameup_tax: ameupValue,
    total_split: totalSplit,
    ameup_value: ameupValue,
    date_custody: dateCustody.toISOString().split('T')[0]
  }];
};

/**
 * Generates delivery supplier data with AmeUp tax calculations and payment structures
 */
export const generateDeliverySupplierData = async (
  selectedSuppliers: any,
  eventDate: string,
  defaultAddress: string
): Promise<DeliverySupplierData[]> => {
  const deliveryData: DeliverySupplierData[] = [];

  // Process each category in selected suppliers
  for (const [categoryKey, categoryData] of Object.entries(selectedSuppliers)) {
    if (!Array.isArray(categoryData)) continue;

    for (const supplierData of categoryData) {
      // Handle both optimized and legacy supplier data structures
      const supplier = supplierData.supplier || supplierData.suppliers || supplierData;
      
      if (!supplier || !supplier.id) continue;

      // Extract total price based on category structure
      const totalPrice = extractTotalPrice(supplierData, categoryKey);
      
      if (totalPrice <= 0) continue; // Skip if no valid price

      // Get supplier method (payment percentage)
      const supplierMethod = await getSupplierMethod(supplier.id);

      // Calculate AmeUp tax
      const ameupTaxPercentage = await calculateAmeUpTaxValue(supplier.id);
      const ameupValue = (totalPrice * ameupTaxPercentage) / 100;
      const totalSplit = totalPrice - ameupValue;

      // Generate payments structure
      const payments = generatePayments(totalPrice, ameupTaxPercentage, supplierMethod, eventDate);

      // Determine delivery date based on category
      let deliveryDate: string;
      if (needsEarlyDelivery(categoryKey)) {
        deliveryDate = calculateDeliveryDate(eventDate);
      } else {
        deliveryDate = formatDateForStorage(new Date(eventDate));
      }

      const deliveryEntry: DeliverySupplierData = {
        supplier_id: supplier.id,
        supplier_name: supplier.name,
        supplier_logo: supplier.logo_url,
        category: categoryKey,
        start_time: supplierData.startTime || '10:00',
        end_time: supplierData.endTime || '18:00',
        delivery_address: defaultAddress,
        status: 'programado',
        date_delivery: deliveryDate,
        value: totalSplit, // Net amount supplier receives
        payments: payments
      };

      deliveryData.push(deliveryEntry);
    }
  }

  return deliveryData;
};
