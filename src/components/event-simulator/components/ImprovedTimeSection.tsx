import { Clock, Timer } from "lucide-react";
import { Label } from "@/components/ui/label";
import SupplierTimingModule from "./SupplierTimingModule";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";

interface SupplierInfo {
  id: string;
  name: string;
  logo_url?: string;
  items?: any[];
  productTypes?: string[];
}

interface ImprovedTimeSectionProps {
  selectedSuppliers: any;
  supplierTimings: { [supplierId: string]: string };
  setSupplierTimings: (timings: { [supplierId: string]: string } | ((prev: { [supplierId: string]: string }) => { [supplierId: string]: string })) => void;
  errors: {
    supplierTimings?: { [supplierId: string]: boolean };
  };
  setErrors: (errors: any) => void;
}

const ImprovedTimeSection = ({
  selectedSuppliers,
  supplierTimings,
  setSupplierTimings,
  errors,
  setErrors
}: ImprovedTimeSectionProps) => {
  const [supplierData, setSupplierData] = useState<{[key: string]: any}>({});
  
  // Fetch supplier data from database
  useEffect(() => {
    const fetchSupplierData = async () => {
      const supplierIds = new Set<string>();
      
      // Collect all supplier IDs
      if (selectedSuppliers?.salgados && Array.isArray(selectedSuppliers.salgados)) {
        selectedSuppliers.salgados.forEach((supplier: any) => {
          if (supplier?.supplier_id || supplier?.id) {
            supplierIds.add(supplier.supplier_id || supplier.id);
          }
        });
      }
      
      if (selectedSuppliers?.doces && Array.isArray(selectedSuppliers.doces)) {
        selectedSuppliers.doces.forEach((item: any) => {
          if (item?.supplier_id) {
            supplierIds.add(item.supplier_id);
          }
        });
      }
      
      
      if (supplierIds.size > 0) {
        // Fetch supplier basic data and their products with time_arrival
        const [suppliersResponse, productsResponse] = await Promise.all([
          supabase
            .from('suppliers')
            .select('id, name, logo_url')
            .in('id', Array.from(supplierIds)),
          supabase
            .from('suppliers_product')
            .select('supplier_id, time_arrival')
            .in('supplier_id', Array.from(supplierIds))
            .eq('available', true)
            .eq('is_active', true)
        ]);
        
        if (suppliersResponse.data) {
          const supplierMap = suppliersResponse.data.reduce((acc, supplier) => {
            acc[supplier.id] = {
              ...supplier,
              time_arrival: null // Initialize with null
            };
            return acc;
          }, {});
          
          // Add time_arrival data - use the most common or first available
          if (productsResponse.data && !productsResponse.error) {
            const timeArrivalBySupplier = productsResponse.data.reduce((acc: {[key: string]: string}, product: any) => {
              if (product?.time_arrival && product?.supplier_id) {
                if (!acc[product.supplier_id]) {
                  acc[product.supplier_id] = product.time_arrival;
                }
              }
              return acc;
            }, {});
            
            // Update supplier data with time_arrival
            Object.keys(timeArrivalBySupplier).forEach(supplierId => {
              if (supplierMap[supplierId]) {
                supplierMap[supplierId].time_arrival = timeArrivalBySupplier[supplierId];
              }
            });
          }
          
          setSupplierData(supplierMap);
        }
      }
    };
    
    fetchSupplierData();
  }, [selectedSuppliers]);
  
  // Extract suppliers from salgados and doces categories
  const getRelevantSuppliers = (): SupplierInfo[] => {
    const suppliers: SupplierInfo[] = [];
    
    // Process salgados suppliers
    if (selectedSuppliers?.salgados && Array.isArray(selectedSuppliers.salgados)) {
      selectedSuppliers.salgados.forEach((supplier: any) => {
        const supplierId = supplier?.supplier_id || supplier?.id;
        if (supplierId) {
          const dbSupplier = supplierData[supplierId];
          suppliers.push({
            id: supplierId,
            name: dbSupplier?.name || supplier.name || 'Fornecedor de Salgados',
            logo_url: dbSupplier?.logo_url || supplier.logo_url,
            items: supplier.items || []
          });
        }
      });
    }
    
    // Process doces suppliers - group by supplier_id
    if (selectedSuppliers?.doces && Array.isArray(selectedSuppliers.doces)) {
      const groupedDoces: {[key: string]: any[]} = {};
      
      selectedSuppliers.doces.forEach((item: any) => {
        if (item?.supplier_id) {
          if (!groupedDoces[item.supplier_id]) {
            groupedDoces[item.supplier_id] = [];
          }
          groupedDoces[item.supplier_id].push(item);
        }
      });
      
      Object.entries(groupedDoces).forEach(([supplierId, items]) => {
        const dbSupplier = supplierData[supplierId];
        
        // Determine product types
        const hasBolos = items.some(item => 
          item.name?.toLowerCase().includes('bolo') || 
          item.category?.toLowerCase().includes('bolo')
        );
        const hasDoces = items.some(item => 
          !item.name?.toLowerCase().includes('bolo') || 
          item.category?.toLowerCase() === 'doces'
        );
        
        let productTypes = [];
        if (hasBolos && hasDoces) {
          productTypes = ['Bolo e Doces'];
        } else if (hasBolos) {
          productTypes = ['Bolo'];
        } else {
          productTypes = ['Doces'];
        }
        
        suppliers.push({
          id: supplierId,
          name: dbSupplier?.name || 'Fornecedor de Doces',
          logo_url: dbSupplier?.logo_url,
          items,
          productTypes
        });
      });
    }
    
    
    return suppliers;
  };

  const relevantSuppliers = getRelevantSuppliers();
  
  const handleSupplierTimeChange = (supplierId: string, time: string) => {
    setSupplierTimings(prev => ({
      ...prev,
      [supplierId]: time
    }));
    
    // Clear error for this supplier if time is set
    if (errors.supplierTimings?.[supplierId] && time) {
      setErrors((prev: any) => ({
        ...prev,
        supplierTimings: {
          ...prev.supplierTimings,
          [supplierId]: false
        }
      }));
    }
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-top-4 duration-500">
      {/* Header Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Timer className="h-5 w-5 text-orange-500" />
          <h3 className="text-lg font-semibold text-foreground">
            4. Defina o Horário para início dos Serviços
          </h3>
        </div>
      </div>
      
      {relevantSuppliers.length > 0 ? (
        <div className="space-y-5">          
          {/* Suppliers Timing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {relevantSuppliers.map((supplier, index) => {
              const dbSupplier = supplierData[supplier.id];
              return (
                <div key={supplier.id} className="relative">
                  <SupplierTimingModule
                    supplier={{
                      ...supplier,
                      name: supplier.productTypes ? 
                        `${supplier.name} - ${supplier.productTypes.join(', ')}` : 
                        supplier.name
                    }}
                    value={supplierTimings[supplier.id] || ''}
                    onChange={(time) => handleSupplierTimeChange(supplier.id, time)}
                    hasError={errors.supplierTimings?.[supplier.id]}
                    errorMessage={errors.supplierTimings?.[supplier.id] ? "Horário é obrigatório para este fornecedor" : undefined}
                    timeArrival={dbSupplier?.time_arrival}
                  />
                </div>
              );
            })}
          </div>
          
          {/* Clean delivery info */}
          {relevantSuppliers.length > 0 && (
            <div className="bg-muted/50 border rounded-lg p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-orange-500">Informações sobre Entrega:</strong> Todos os itens serão entregues no endereço da festa no horário definido.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-muted/30 rounded-xl p-8 text-center border-2 border-dashed border-muted-foreground/20">
          <div className="space-y-3">
            <div className="p-3 bg-muted/50 rounded-full w-fit mx-auto">
              <Clock className="h-8 w-8 text-muted-foreground/60" />
            </div>
            <div className="space-y-1">
              <h3 className="font-medium text-muted-foreground">Aguardando Seleção</h3>
              <p className="text-sm text-muted-foreground/70">
                Selecione fornecedores de salgados, doces ou bolos para definir horários
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImprovedTimeSection;