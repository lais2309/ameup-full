
import React, { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, Utensils, Package, Users, X, ChevronLeft, ChevronRight, Zap, Flame, Car } from "lucide-react";
import { SupplierOption } from "../types/supplierTypes";
import { formatCurrency } from "../utils/formatters";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ImageCarousel } from "@/components/ui/image-carousel";
import { ImageGalleryModal } from "@/components/ui/image-gallery-modal";

interface SupplierDetailModalProps {
  supplier: SupplierOption;
  guestCount: number;
  isOpen: boolean;
  onClose: () => void;
  onSelectSupplier: (supplier: SupplierOption) => void;
  isSelected: boolean;
}

export const SupplierDetailModal: React.FC<SupplierDetailModalProps> = ({
  supplier,
  guestCount,
  isOpen,
  onClose,
  onSelectSupplier,
  isSelected
}) => {
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const fallbackImage = "https://placehold.co/800x600/EEEEEE/999999?text=Imagem+Indispon%C3%ADvel";

  // Process images from supplier data (comma-separated URLs)
  const supplierImages = (() => {
    if (supplier.imageUrl && supplier.imageUrl !== "/placeholder.svg") {
      // Split comma-separated URLs and filter empty strings
      const imageUrls = supplier.imageUrl.split(',').map(url => url.trim()).filter(url => url);
      return imageUrls.length > 0 ? imageUrls : [fallbackImage];
    }
    return [fallbackImage];
  })();

  // Extract real data from supplier
  const supplierDetails = {
    deliveryTime: supplier.products?.[0]?.tempo_evento 
      ? `${supplier.products[0].tempo_evento} horas` 
      : "4 horas",
    includedItems: supplier.products?.[0]?.additional_item 
      ? supplier.products[0].additional_item.split(',').map(item => item.trim()).filter(item => item)
      : [
          "Churrasqueira portátil",
          "Carvão e acendedor", 
          "Utensílios para churrasco",
          "Pratos e talheres",
          "Guardanapos"
        ],
    menuDescription: supplier.description || "Cardápio completo com opções variadas",
    necessaryItems: supplier.products?.[0]?.necessary_items 
      ? supplier.products[0].necessary_items.split(',').map(item => ({
          name: item.trim(),
          icon: item.toLowerCase().includes('tomada') || item.toLowerCase().includes('energia') ? Zap 
              : item.toLowerCase().includes('churrasqueira') || item.toLowerCase().includes('grill') ? Flame
              : Car
        })).filter(item => item.name)
      : [
          { name: "Tomada 110V/220V", icon: Zap },
          { name: "Churrasqueira", icon: Flame },
          { name: "Estacionamento", icon: Car }
        ]
  };

  const handleImageClick = (imageUrl: string, imageIndex: number) => {
    setSelectedImageIndex(imageIndex);
    setIsGalleryOpen(true);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0 gap-0 overflow-hidden">
          {/* Header with close button */}
          <div className="absolute top-4 right-4 z-10">
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="bg-white/80 hover:bg-white/90 rounded-full shadow-lg"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex flex-col h-[85vh]">
            {/* Header with close button - Fixed at top */}
            <div className="p-6 bg-white border-b flex-shrink-0">
              <h1 className="text-2xl font-bold heading-2 mb-1">
                {supplier.name}
              </h1>
              <p className="text-primary text-lg mb-2">
                {supplier.supplier?.name || "Churrasco Completo Premium"}
              </p>
              <h3 className="text-lg font-semibold mb-4">Galeria de Fotos</h3>
            </div>

            {/* Scrollable content area */}
            <ScrollArea className="flex-1">
              <div>
              {/* Part 1 - Image Gallery */}
              <div className="p-6 bg-white">
                {/* Image Carousel - Centralized */}
                <div className="relative mb-6 flex justify-center">
                  <div className="aspect-[4/3] h-96 rounded-lg overflow-hidden bg-gray-100 mx-auto max-w-2xl w-full">
                    <ImageCarousel
                      images={supplierImages}
                      alt={supplier.name}
                      className="w-full h-full rounded-lg"
                      onImageClick={handleImageClick}
                    />
                  </div>
                </div>

                {/* Two boxes side by side - Duration and Included Items */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {/* Duration Box */}
                  <Card className="p-4 bg-orange-50 border border-orange-200">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="bg-orange-100 p-2 rounded-full">
                        <Clock className="h-4 w-4 text-orange-600" />
                      </div>
                      <h4 className="font-medium text-gray-800">Duração do Serviço</h4>
                    </div>
                    <p className="text-2xl font-bold text-orange-600 font-sans">{supplierDetails.deliveryTime}</p>
                  </Card>

                  {/* Included Items Box */}
                  <Card className="p-4 bg-white border border-gray-200">
                    <div className="flex items-start gap-3 mb-3">
                      <h4 className="font-medium text-gray-800">Itens Inclusos</h4>
                    </div>
                    <ul className="space-y-2">
                      {supplierDetails.includedItems.map((item, index) => (
                        <li key={index} className="flex items-center gap-2 text-sm text-gray-700 font-normal">
                          <span className="text-orange-500 text-base">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </div>
              </div>

              {/* Part 2 - Menu Details (Itens do cardápio) */}
              <div className="p-6 border-t bg-white">
                <h3 className="text-lg font-semibold mb-4">Cardápio:</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-700 whitespace-pre-line">{supplierDetails.menuDescription}</p>
                </div>
              </div>

              {/* Part 3 - Necessary Requirements (Exigências Necessárias) */}
              <div className="p-6 border-t bg-white">
                <h3 className="text-lg font-semibold mb-4">Exigências Necessárias:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {supplierDetails.necessaryItems.map((item, index) => {
                    const IconComponent = item.icon;
                    return (
                      <Card key={index} className="p-4 border border-gray-200 bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div className="bg-orange-100 p-2 rounded-full">
                            <IconComponent className="h-4 w-4 text-orange-600" />
                          </div>
                          <span className="font-medium text-gray-800">{item.name}</span>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
              </div>
            </ScrollArea>

            {/* Footer - Fixed at bottom */}
            <div className="p-6 border-t bg-gray-50 flex-shrink-0">
              <Button
                className="w-full bg-black hover:bg-gray-800 text-white"
                onClick={() => onSelectSupplier(supplier)}
              >
                {isSelected ? 'Selecionado' : 'Selecionar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Gallery Modal */}
      <ImageGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        images={supplierImages}
        initialIndex={selectedImageIndex}
        alt={supplier.name}
      />
    </>
  );
};
