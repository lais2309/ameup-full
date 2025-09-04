import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SupplierProductManager from "@/components/admin/SupplierProductManager";
import BuffetProductManager from "@/components/admin/product-forms/BuffetProductManager";
import CandyProductManager from "@/components/admin/product-forms/CandyProductManager";
import DecorationProductManager from "@/components/admin/product-forms/DecorationProductManager";
import DisposableProductManager from "@/components/admin/product-forms/DisposableProductManager";
import { useSupplierData } from "@/hooks/useSupplierData";

interface MenuManagementTabProps {
  supplierId: string;
  supplierEmail: string;
  serviceType: string;
}

export const MenuManagementTab = ({ 
  supplierId, 
  supplierEmail, 
  serviceType 
}: MenuManagementTabProps) => {
  const [activeProductTab, setActiveProductTab] = useState("produtos");
  const { supplierInfo } = useSupplierData();

  // Determinar quais abas mostrar baseado no service_type
  const getAvailableProductTabs = () => {
    const tabs = [];
    const serviceTypes = serviceType?.toLowerCase().split(',').map(s => s.trim()) || [];

    // Função vazia para onRefresh dos product managers
    const handleRefresh = () => {
      // Placeholder - pode ser implementado para recarregar dados específicos
    };

    // Sempre mostrar produtos do fornecedor
    tabs.push({
      id: "produtos",
      label: "Meus Produtos",
      component: <SupplierProductManager supplierId={supplierId} supplierName={supplierInfo?.name || ""} />
    });

    // Adicionar outras abas baseado no tipo de serviço
    if (serviceTypes.includes('buffet')) {
      tabs.push({
        id: "buffet",
        label: "Buffet",
        component: <BuffetProductManager supplierId={supplierId} supplierName={supplierInfo?.name || ""} onRefresh={handleRefresh} />
      });
    }

    if (serviceTypes.includes('doces') || serviceTypes.includes('candy')) {
      tabs.push({
        id: "doces",
        label: "Doces",
        component: <CandyProductManager supplierId={supplierId} supplierName={supplierInfo?.name || ""} onRefresh={handleRefresh} />
      });
    }

    if (serviceTypes.includes('decoracao') || serviceTypes.includes('decoration')) {
      tabs.push({
        id: "decoracao",
        label: "Decoração",
        component: <DecorationProductManager supplierId={supplierId} supplierName={supplierInfo?.name || ""} onRefresh={handleRefresh} />
      });
    }

    if (serviceTypes.includes('descartaveis') || serviceTypes.includes('disposable')) {
      tabs.push({
        id: "descartaveis",
        label: "Descartáveis",
        component: <DisposableProductManager supplierId={supplierId} supplierName={supplierInfo?.name || ""} onRefresh={handleRefresh} />
      });
    }

    return tabs;
  };

  const availableTabs = getAvailableProductTabs();

  // Se não há activeProductTab válido, usar o primeiro disponível
  if (!availableTabs.find(tab => tab.id === activeProductTab)) {
    setActiveProductTab(availableTabs[0]?.id || "produtos");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Gestão do Cardápio</h3>
          <p className="text-sm text-muted-foreground">
            Gerencie todos os seus produtos e itens disponíveis
          </p>
        </div>
      </div>

      {availableTabs.length > 1 ? (
        <Tabs value={activeProductTab} onValueChange={setActiveProductTab} className="space-y-4">
          <TabsList className="grid h-auto w-full" style={{gridTemplateColumns: `repeat(${availableTabs.length}, 1fr)`}}>
            {availableTabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="py-2 px-4">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          
          {availableTabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id}>
              <Card>
                <CardHeader>
                  <CardTitle>{tab.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  {tab.component}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        // Se houver apenas uma aba, mostrar diretamente
        <Card>
          <CardHeader>
            <CardTitle>{availableTabs[0]?.label || "Produtos"}</CardTitle>
          </CardHeader>
          <CardContent>
            {availableTabs[0]?.component}
          </CardContent>
        </Card>
      )}
    </div>
  );
};