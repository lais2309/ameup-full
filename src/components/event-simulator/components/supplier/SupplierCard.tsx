import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Check, X } from "lucide-react";
import { SupplierOption } from "../../types";
import { formatCurrency } from "../../utils/formatters";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ImageCarousel } from "@/components/ui/image-carousel";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

interface SupplierCardProps {
  option: SupplierOption;
  onSelectSupplier: (supplier: SupplierOption) => void;
  onRemoveSupplier?: (categoryId: string) => void;
  guestCount: number;
  isSelected?: boolean;
}

const SupplierCard: React.FC<SupplierCardProps> = React.memo(({
  option,
  onSelectSupplier,
  onRemoveSupplier,
  guestCount,
  isSelected = false
}) => {
  const [openMenuDialog, setOpenMenuDialog] = useState<boolean>(false);
  const [imageError, setImageError] = useState<boolean>(false);

  // Add safety check - if option is not provided, return null
  if (!option) {
    console.error("SupplierCard: option prop is undefined");
    return null;
  }

  // Obter informações do fornecedor do objeto supplier
  const supplier = option.supplier;
  
  // Fallback image URLs - usando placeholders confiáveis
  const fallbackImage = "https://placehold.co/800x500/EEEEEE/999999?text=Imagem+Indispon%C3%ADvel";
  
  // Processar múltiplas imagens do cardápio separadas por vírgula
  const menuImages = useMemo(() => {
    // Debug log
    console.log("SupplierCard debug:", {
      optionImageUrl: option.imageUrl,
      supplierLogo: supplier?.logo_url,
      supplierName: supplier?.name,
      optionName: option.name
    });
    
    // Primeiro, tentar usar as imagens do produto (suppliers_product.image_url)
    if (option.imageUrl && option.imageUrl.includes(',')) {
      // Se contém vírgulas, separar as URLs
      return option.imageUrl
        .split(',')
        .map(url => url.trim())
        .filter(url => url.length > 0);
    } else if (option.imageUrl) {
      // Se tem uma URL simples
      return [option.imageUrl];
    }
    
    // Fallback para logo do fornecedor
    if (supplier?.logo_url) {
      return [supplier.logo_url];
    }
    
    // Último fallback
    return [fallbackImage];
  }, [option.imageUrl, supplier?.logo_url, supplier?.name, option.name, fallbackImage]);
  const supplierName = supplier?.name || 'Fornecedor';
  const supplierLogo = supplier?.logo_url || '';
  
  // O nome do cardápio/produto está em option.name
  const menuName = option.name;

  // Gerar iniciais do fornecedor para fallback do avatar
  const supplierInitials = supplierName
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);

  // Define card styles based on selection status
  const cardBorderClass = isSelected 
    ? "border-2 border-green-500 shadow-lg shadow-green-100" 
    : "border border-gray-200";

  return (
    <Card className={`h-full flex flex-col overflow-hidden transition-all duration-300 hover:shadow-lg rounded-xl ${cardBorderClass}`}>
      <CardHeader className="pb-2 relative p-3 sm:p-6">
        {isSelected && (
          <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1">
            <Check className="h-4 w-4" />
          </div>
        )}
        
        <div className="flex items-start gap-2 sm:gap-3 mb-2 sm:mb-3">
          <Avatar className="h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0">
            <AvatarImage src={supplierLogo} alt={supplierName} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs sm:text-sm">
              {supplierInitials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base sm:text-xl mb-1 line-clamp-1">
              {supplierName}
            </CardTitle>
            <p className="text-xs sm:text-sm text-muted-foreground mb-0 line-clamp-1">
              {menuName}
            </p>
          </div>
        </div>
        
        <div className="aspect-[3/2] rounded-lg overflow-hidden bg-muted shadow-inner">
          <img 
            src={supplierLogo || option.imageUrl || fallbackImage} 
            alt={supplierName} 
            className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
            onError={(e) => {
              // If image fails to load, set a fallback image
              e.currentTarget.src = fallbackImage;
            }}
          />
        </div>
      </CardHeader>
      
      <CardContent className="flex-grow p-3 sm:p-6 pt-2">
        <div className="space-y-2">
          <p className="text-xs sm:text-sm text-muted-foreground whitespace-pre-line line-clamp-3 sm:line-clamp-4">
            {option.description}
          </p>
        </div>
      </CardContent>
      
      <CardFooter className="flex-col items-start space-y-3 sm:space-y-4 pt-3 sm:pt-4 p-3 sm:p-6 border-t bg-gray-50">
        <div className="w-full">
          <div className="flex justify-between items-center">
            <span className="text-xs sm:text-sm text-muted-foreground font-normal">Por pessoa:</span>
            <span className="font-medium font-sans text-sm sm:text-base">{formatCurrency(option.pricePerPerson.toString())}</span>
          </div>
          <div className="flex justify-between items-center mt-1">
            <span className="text-xs sm:text-sm text-muted-foreground font-normal">Total ({guestCount}p):</span>
            <span className="font-semibold text-base sm:text-lg text-primary font-sans">{formatCurrency(option.totalPrice.toString())}</span>
          </div>
        </div>
        
        {/* Ver cardápio button - moved here and styled in black */}
        <Button 
          className="w-full bg-black hover:bg-gray-800 text-white h-8 sm:h-10 text-xs sm:text-sm" 
          onClick={() => setOpenMenuDialog(true)}
        >
          Ver cardápio <ArrowRight className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
        </Button>
        
        {isSelected ? (
          <div className="w-full space-y-2">
            <Button 
              className="w-full bg-green-500 hover:bg-green-600 text-white transition-all duration-300 h-8 sm:h-10 text-xs sm:text-sm" 
              disabled
            >
              <Check className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              Selecionado
            </Button>
            <Button 
              variant="outline"
              className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 h-8 sm:h-10 text-xs sm:text-sm" 
              onClick={() => onRemoveSupplier?.(option.category)}
            >
              <X className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              Remover seleção
            </Button>
          </div>
        ) : (
          <Button 
            className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary transition-all duration-300 h-8 sm:h-10 text-xs sm:text-sm" 
            onClick={() => onSelectSupplier(option)}
          >
            Selecionar fornecedor
          </Button>
        )}
      </CardFooter>

      {/* Full Menu Dialog */}
      <Dialog open={openMenuDialog} onOpenChange={setOpenMenuDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{menuName}</DialogTitle>
            <DialogDescription>
              {supplierName}
            </DialogDescription>
          </DialogHeader>
          
          <div className="mt-4">
            <ImageCarousel
              images={menuImages}
              alt={`Cardápio de ${supplierName}`}
              height="h-32"
              className="object-cover"
            />
          </div>
          
          <div className="mt-4 rounded-md border p-4 whitespace-pre-line text-sm">
            {option.description}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
});

SupplierCard.displayName = 'SupplierCard';

export { SupplierCard };
