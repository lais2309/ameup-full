import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { StoreManagementTab } from "./StoreManagementTab";
import { MenuManagementTab } from "./MenuManagementTab";

interface StoreHours {
  dayOfWeek: string;
  day: string;
  open: string;
  close: string;
  isOpen: boolean;
}

interface AdministrationTabWithSubTabsProps {
  initialStoreHours: StoreHours[];
  initialOrderLimit: number;
  initialStoreStatus: 'open' | 'closed' | 'busy';
  initialAvailableDates: string[];
  initialPartyDuration: number;
  supplierEmail: string;
  supplierId: string;
  supplierServiceType: string;
}

export const AdministrationTabWithSubTabs = ({ 
  initialStoreHours, 
  initialOrderLimit, 
  initialStoreStatus, 
  initialAvailableDates, 
  initialPartyDuration,
  supplierEmail,
  supplierId,
  supplierServiceType
}: AdministrationTabWithSubTabsProps) => {
  const [activeSubTab, setActiveSubTab] = useState("gestao-loja");

  return (
    <Card>
      <CardContent className="pt-6">
        <h2 className="text-2xl font-bold mb-6">Administração</h2>
        
        <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="space-y-4">
          <TabsList className="grid grid-cols-2 h-auto w-full">
            <TabsTrigger value="gestao-loja" className="py-3">
              Gestão da Loja
            </TabsTrigger>
            <TabsTrigger value="cardapio" className="py-3">
              Cardápio
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="gestao-loja">
            <StoreManagementTab />
          </TabsContent>
          
          <TabsContent value="cardapio">
            <MenuManagementTab
              supplierId={supplierId}
              supplierEmail={supplierEmail}
              serviceType={supplierServiceType}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};