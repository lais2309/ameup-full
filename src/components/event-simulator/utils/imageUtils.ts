
/**
 * Utility functions for handling supplier images
 */

/**
 * Extracts the first image URL from a comma-separated string of URLs
 */
export const getFirstImageUrl = (imageUrl: string | null | undefined): string | null => {
  if (!imageUrl) return null;
  
  // Split by comma and get the first URL, then trim whitespace
  const firstUrl = imageUrl.split(',')[0]?.trim();
  
  // Return null if empty string after trimming
  return firstUrl || null;
};

/**
 * Extracts all image URLs from a comma-separated string of URLs
 */
export const getAllImageUrls = (imageUrl: string | null | undefined): string[] => {
  if (!imageUrl) return [];
  
  // Split by comma, trim whitespace, and filter out empty strings
  return imageUrl.split(',').map(url => url.trim()).filter(url => url);
};

/**
 * Gets the best available image URL for a supplier option
 */
export const getSupplierImageUrl = (supplier: any, fallbackImage: string): string => {
  // Check if supplier is null or undefined
  if (!supplier) {
    return fallbackImage;
  }
  
  // Direct logo_url access
  if (supplier.logo_url && supplier.logo_url !== "/placeholder.svg") {
    return supplier.logo_url;
  }
  
  // Try to get first image from comma-separated imageUrl
  const firstImage = getFirstImageUrl(supplier.imageUrl);
  if (firstImage && firstImage !== "/placeholder.svg") {
    return firstImage;
  }
  
  // Fallback to nested supplier logo
  if (supplier.supplier?.logo_url && supplier.supplier.logo_url !== "/placeholder.svg") {
    return supplier.supplier.logo_url;
  }
  
  // Final fallback
  return fallbackImage;
};
