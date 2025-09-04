
import React, { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, Star, Check, ArrowUpDown } from "lucide-react";
import { SupplierOption } from "../types/supplierTypes";
import { formatCurrency } from "../utils/formatters";
import { getSupplierImageUrl } from "../utils/imageUtils";
import { SupplierDetailModal } from "./SupplierDetailModal";
import { ImageGalleryModal } from "@/components/ui/image-gallery-modal";

interface SupplierGridViewProps {
  suppliers: SupplierOption[];
  guestCount: number;
  onSelectSupplier: (supplier: SupplierOption) => void;
  selectedSuppliers?: SupplierOption[];
}

export const SupplierGridView: React.FC<SupplierGridViewProps> = ({
  suppliers,
  guestCount,
  onSelectSupplier,
  selectedSuppliers = []
}) => {
  const [selectedSupplierDetail, setSelectedSupplierDetail] = useState<SupplierOption | null>(null);
  const [sortAlphabetically, setSortAlphabetically] = useState(true);
  const [galleryModal, setGalleryModal] = useState<{
    isOpen: boolean;
    supplier: SupplierOption | null;
    initialIndex: number;
  }>({
    isOpen: false,
    supplier: null,
    initialIndex: 0
  });

  // Sort suppliers alphabetically when requested
  const sortedSuppliers = useMemo(() => {
    if (!sortAlphabetically) {
      return suppliers;
    }
    return [...suppliers].sort((a, b) => {
      const nameA = a.supplier?.name || a.name || '';
      const nameB = b.supplier?.name || b.name || '';
      return nameA.localeCompare(nameB, 'pt-BR', { sensitivity: 'base' });
    });
  }, [suppliers, sortAlphabetically]);

  const isSelected = (supplier: SupplierOption) => {
    return selectedSuppliers.some(s => s.id === supplier.id);
  };

  const handleViewMenu = (supplier: SupplierOption) => {
    setSelectedSupplierDetail(supplier);
  };

  const handleSelectSupplier = (supplier: SupplierOption) => {
    onSelectSupplier(supplier);
  };

  const handleImageClick = (supplier: SupplierOption) => {
    const images = supplier.imageUrl 
      ? supplier.imageUrl.split(',').map(url => url.trim()).filter(url => url)
      : [getSupplierImageUrl(supplier, fallbackImage)];
    
    if (images.length > 0) {
      setGalleryModal({
        isOpen: true,
        supplier,
        initialIndex: 0
      });
    }
  };

  const fallbackImage = "https://placehold.co/400x300/EEEEEE/999999?text=Imagem+Indispon%C3%ADvel";

  return (
    <>
      {/* Sort Controls */}
      <div className="flex justify-between items-center mb-6">
        <p className="text-sm text-gray-600">
          {sortedSuppliers.length} fornecedor{sortedSuppliers.length !== 1 ? 'es' : ''} encontrado{sortedSuppliers.length !== 1 ? 's' : ''}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSortAlphabetically(!sortAlphabetically)}
          className="flex items-center gap-2"
        >
          <ArrowUpDown className="h-4 w-4" />
          {sortAlphabetically ? 'Ordem original' : 'Ordem alfabética'}
        </Button>
      </div>

      {/* Updated grid with 4 columns for desktop, responsive design */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {sortedSuppliers.map((supplier) => (
          <Card key={supplier.id} className="overflow-hidden hover:shadow-lg transition-all duration-300 group border border-gray-200 rounded-2xl">
            {/* Supplier Header */}
            <div className="p-3 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-100 flex-shrink-0">
                  <img
                    src={supplier.supplier?.logo_url || fallbackImage}
                    alt={supplier.supplier?.name || "Supplier"}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = fallbackImage;
                    }}
                  />
                </div>
                <p className="text-xs text-gray-600 font-medium line-clamp-1">
                  {supplier.supplier?.name || "Fornecedor"}
                </p>
              </div>
            </div>

            {/* Main Product Image - Reduced height */}
            <div className="px-3 pb-3">
              <div className="aspect-[3/2] overflow-hidden rounded-2xl bg-gray-100 cursor-pointer">
                <img
                  src={getSupplierImageUrl(supplier, fallbackImage)}
                  alt={supplier.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onClick={() => handleImageClick(supplier)}
                  onError={(e) => {
                    e.currentTarget.src = fallbackImage;
                  }}
                />
              </div>
            </div>

            <CardContent className="p-3 pt-0">
              <div className="space-y-3">
                {/* Menu Title */}
                <div>
                  <h3 className="font-semibold text-base heading-3 line-clamp-1">
                    {supplier.name}
                  </h3>
                </div>

                {/* Pricing Row */}
                <div className="flex justify-between items-center">
                  <div className="text-left">
                    <p className="text-xs text-gray-600 font-medium">Por pessoa:</p>
                    <p className="font-semibold text-sm text-gray-600 font-sans">
                      {formatCurrency(supplier.pricePerPerson.toString())}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-600 font-medium">Total:</p>
                    <p className="font-semibold text-sm font-sans text-primary">
                      {formatCurrency(supplier.totalPrice)}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs h-8 border-gray-300"
                    onClick={() => handleViewMenu(supplier)}
                  >
                    Ver Cardápio
                  </Button>
                  <Button
                    className={`flex-1 text-xs h-8 ${isSelected(supplier) 
                      ? 'bg-green-600 hover:bg-green-700 text-white' 
                      : 'bg-black hover:bg-gray-800 text-white'
                    }`}
                    size="sm"
                    onClick={() => handleSelectSupplier(supplier)}
                  >
                    {isSelected(supplier) ? (
                      <>
                        <Check className="h-3 w-3 mr-1" />
                        Selecionado
                      </>
                    ) : (
                      'Selecionar'
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Supplier Detail Modal */}
      {selectedSupplierDetail && (
        <SupplierDetailModal
          supplier={selectedSupplierDetail}
          guestCount={guestCount}
          isOpen={!!selectedSupplierDetail}
          onClose={() => setSelectedSupplierDetail(null)}
          onSelectSupplier={onSelectSupplier}
          isSelected={isSelected(selectedSupplierDetail)}
        />
      )}

      {/* Image Gallery Modal */}
      {galleryModal.isOpen && galleryModal.supplier && (
        <ImageGalleryModal
          isOpen={galleryModal.isOpen}
          onClose={() => setGalleryModal({ isOpen: false, supplier: null, initialIndex: 0 })}
          images={galleryModal.supplier.imageUrl 
            ? galleryModal.supplier.imageUrl.split(',').map(url => url.trim()).filter(url => url)
            : [getSupplierImageUrl(galleryModal.supplier, fallbackImage)]
          }
          initialIndex={galleryModal.initialIndex}
          alt={galleryModal.supplier.name}
        />
      )}
    </>
  );
};
