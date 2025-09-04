
import { SupplierOption } from "../../types/supplierTypes";
import { EventData } from "../../types";
import { calculateSupplierPrice, calculatePricePerPerson } from "./priceUtils";

export const transformSupplierData = (rawData: any): SupplierOption => {
  return {
    id: rawData.id,
    name: rawData.name,
    description: rawData.description,
    category: rawData.category,
    products: rawData.products,
    basePrice: rawData.basePrice || rawData.price || 0,
    pricePerPerson: rawData.pricePerPerson || 0,
    totalPrice: rawData.totalPrice || rawData.price || 0,
    price: rawData.price || rawData.basePrice || 0,
    imageUrl: rawData.imageUrl,
    rating: rawData.rating,
    logoUrl: rawData.logoUrl,
    isPopular: rawData.isPopular || false
  };
};

export const transformSupplierProduct = (product: any, eventData: EventData): SupplierOption => {
  const guestCount = Number(eventData.guests) || 0;
  
  const supplier: SupplierOption = {
    id: product.id,
    name: product.name,
    description: product.description,
    basePrice: 0,
    pricePerPerson: Number(product.price) || 0,
    totalPrice: 0,
    price: Number(product.price) || 0,
    category: product.category,
    imageUrl: product.image_url || "/placeholder.svg",
    rating: 4.5,
    logoUrl: "/placeholder.svg",
    isPopular: false,
    supplier: product.suppliers ? {
      id: product.suppliers.id,
      name: product.suppliers.name,
      logo_url: product.suppliers.logo_url,
      contact_email: product.suppliers.contact_email,
      contact_phone: product.suppliers.contact_phone,
      description: product.suppliers.description
    } : undefined,
    products: [{
      id: product.id,
      name: product.name,
      description: product.description,
      price: Number(product.price) || 0,
      category: product.category,
      imageUrl: product.image_url,
      available: product.available,
      additional_item: product.additional_item,
      price_additional_hour: product.price_additional_hour,
      necessary_items: product.necessary_items,
      special_pricing: product.special_pricing || false,
      special_price: product.special_price,
      supplier_email: product.suppliers?.contact_email || ''
    }]
  };
  
  supplier.pricePerPerson = calculatePricePerPerson(supplier, guestCount);
  supplier.totalPrice = calculateSupplierPrice(supplier, guestCount, eventData);
  
  return supplier;
};
