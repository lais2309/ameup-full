
import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SupplierReview } from "@/components/event-simulator/types/reviewTypes";
import { OngoingEventsChat } from "./OngoingEventsChat";
import { CompletedEventsReviews } from "./CompletedEventsReviews";

interface CustomerServiceTabProps {
  reviews: SupplierReview[];
  selectedConversationId?: string | null;
}

export const CustomerServiceTab = ({ reviews, selectedConversationId }: CustomerServiceTabProps) => {
  return (
    <div className="space-y-4">
      <p className="text-lg">Gerencie conversas com clientes e responda avaliações.</p>
      
      <Tabs defaultValue="ongoing" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="ongoing">Eventos em Andamento</TabsTrigger>
          <TabsTrigger value="reviews">Avaliações Finalizadas</TabsTrigger>
        </TabsList>
        
        <TabsContent value="ongoing" className="mt-6">
          <OngoingEventsChat selectedConversationId={selectedConversationId} />
        </TabsContent>
        
        <TabsContent value="reviews" className="mt-6">
          <CompletedEventsReviews reviews={reviews} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CustomerServiceTab;
