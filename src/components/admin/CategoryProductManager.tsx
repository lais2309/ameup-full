import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import BuffetProductManager from './product-forms/BuffetProductManager';
import DisposableProductManager from './product-forms/DisposableProductManager';
import DecorationProductManager from './product-forms/DecorationProductManager';
import CandyProductManager from './product-forms/CandyProductManager';
import CakeProductManager from './product-forms/CakeProductManager';

interface Supplier {
  id: string;
  name: string;
  service_type: string;
  contact_email: string;
}

interface CategoryProductManagerProps {
  supplier: Supplier;
  currentCategory?: string;
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

const CategoryProductManager = ({ supplier, currentCategory, isOpen, onClose, onRefresh }: CategoryProductManagerProps) => {
  const renderProductManager = () => {
    // Use currentCategory if provided, otherwise fall back to first service_type
    const categoryToManage = currentCategory && currentCategory !== 'all' 
      ? currentCategory 
      : supplier.service_type.split(',')[0].trim();
      
    switch (categoryToManage) {
      case 'buffet':
        return (
          <BuffetProductManager 
            supplierId={supplier.id} 
            supplierName={supplier.name}
            onRefresh={onRefresh}
          />
        );
      case 'descartaveis':
        return (
          <DisposableProductManager 
            supplierId={supplier.id} 
            supplierName={supplier.name}
            onRefresh={onRefresh}
          />
        );
      case 'decoracao':
        return (
          <DecorationProductManager 
            supplierId={supplier.id} 
            supplierName={supplier.name}
            onRefresh={onRefresh}
          />
        );
      case 'doces':
        return (
          <CandyProductManager 
            supplierId={supplier.id} 
            supplierName={supplier.name}
            onRefresh={onRefresh}
          />
        );
      case 'bolo':
        return (
          <CakeProductManager 
            supplierId={supplier.id} 
            supplierName={supplier.name}
            onRefresh={onRefresh}
          />
        );
      default:
        return (
          <div className="text-center text-muted-foreground py-8">
            Tipo de produto não reconhecido: {categoryToManage}
          </div>
        );
    }
  };

  const getCategoryTitle = () => {
    const categoryToManage = currentCategory && currentCategory !== 'all' 
      ? currentCategory 
      : supplier.service_type.split(',')[0].trim();
      
    switch (categoryToManage) {
      case 'buffet': return 'Produtos de Buffet';
      case 'descartaveis': return 'Produtos Descartáveis';
      case 'decoracao': return 'Produtos de Decoração';
      case 'doces': return 'Produtos de Doces';
      case 'bolo': return 'Produtos de Bolos';
      default: return 'Produtos';
    }
  };

  const getCategoryDescription = () => {
    const categoryToManage = currentCategory && currentCategory !== 'all' 
      ? currentCategory 
      : supplier.service_type.split(',')[0].trim();
      
    switch (categoryToManage) {
      case 'buffet': return 'Gerencie menus de buffet com precificação por faixa de pessoas';
      case 'descartaveis': return 'Gerencie itens descartáveis por unidade, cor, material e tamanho';
      case 'decoracao': return 'Gerencie itens de decoração por tipo, cor, material e dimensões';
      case 'doces': return 'Gerencie produtos de confeitaria e doces personalizados';
      case 'bolo': return 'Gerencie sabores, recheios, decorações e tamanhos de bolos';
      default: return 'Gerencie os produtos deste fornecedor';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {getCategoryTitle()} - {supplier.name}
          </DialogTitle>
          <DialogDescription>
            {getCategoryDescription()}
          </DialogDescription>
        </DialogHeader>
        
        <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
          {renderProductManager()}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CategoryProductManager;