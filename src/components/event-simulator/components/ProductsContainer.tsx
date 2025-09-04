import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ProductsContainerProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Container unificado para todas as categorias de produtos
 * Resolve problemas de scroll sobrepostos e inconsistências
 */
export const ProductsContainer: React.FC<ProductsContainerProps> = ({ 
  children, 
  className = "" 
}) => {
  return (
    <div className={`w-full ${className}`}>
      <div className="p-6 space-y-6">
        {children}
      </div>
    </div>
  );
};

export default ProductsContainer;