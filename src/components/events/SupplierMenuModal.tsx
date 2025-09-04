
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock } from "lucide-react";
import { EventSupplier } from "@/services/eventService";

interface SupplierMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: EventSupplier;
}

const SupplierMenuModal = ({ isOpen, onClose, supplier }: SupplierMenuModalProps) => {
  const menuItems = [
    "Picanha na Brasa",
    "Linguiça Artesanal", 
    "Caldinha Grelhada",
    "Pão de Alho",
    "Farofa Especial"
  ];

  const requirements = [
    "Churrasqueira portátil",
    "Carvão e acendedor", 
    "Utensílios para churrasco",
    "Pratos e talheres",
    "Guardanapos"
  ];

  // Categories that should not show duration
  const categoriesWithoutDuration = ['decoracao', 'descartaveis', 'doces'];
  const shouldShowDuration = !categoriesWithoutDuration.includes(supplier.supplier_service?.toLowerCase());

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <DialogTitle>Cardápio - {supplier.supplier_name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Supplier Info Header */}
          <div className="bg-gray-800 text-white p-4 rounded-lg">
            <div className="flex items-center gap-4 mb-4">
              <img 
                src='/lovable-uploads/4beb4b07-7eec-401d-bd98-e79ae229fa3a.png'
                alt={supplier.supplier_name}
                className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
              />
              <div>
                <h3 className="text-xl font-bold text-white">{supplier.supplier_name}</h3>
                <Badge variant="outline" className="text-gray-200 border-gray-200">
                  {supplier.supplier_service}
                </Badge>
                <p className="text-green-400 font-bold text-lg mt-1">
                  R$ {supplier.value?.toFixed(2).replace('.', ',')}
                </p>
              </div>
            </div>

            {shouldShowDuration && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-300" />
                  <span><strong>Duração do Serviço:</strong></span>
                </div>
                <div className="bg-gray-700 p-2 rounded text-center">
                  <span className="font-bold text-gray-200">4 horas</span>
                </div>
                <div></div>
              </div>
            )}
          </div>

          {/* Menu Section - Simplified Layout */}
          <div>
            <h4 className="font-semibold text-lg mb-4 flex items-center gap-2">
              📋 Itens do cardápio:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {menuItems.map((item, index) => (
                <div 
                  key={index} 
                  className="bg-white border border-gray-200 p-4 rounded-lg font-medium text-gray-800"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          {/* Requirements Section */}
          <div>
            <h4 className="font-semibold text-lg mb-4 flex items-center gap-2">
              ⚡ Exigências Necessárias:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {requirements.map((requirement, index) => (
                <div key={index} className="bg-orange-50 p-3 rounded-lg flex items-center gap-2">
                  <div className="w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-orange-600 text-xs font-bold">{index + 1}</span>
                  </div>
                  <span className="text-gray-700">{requirement}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SupplierMenuModal;
