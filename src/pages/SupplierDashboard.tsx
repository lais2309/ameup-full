
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MenuTab } from "@/components/supplier-dashboard/MenuTab";

import { DeliveryTab } from "@/components/supplier-dashboard/DeliveryTab";
import { CustomerServiceTab } from "@/components/supplier-dashboard/CustomerServiceTab";
import { AdministrationTabWithSubTabs } from "@/components/supplier-dashboard/AdministrationTabWithSubTabs";
import { IndicatorsTab } from "@/components/supplier-dashboard/IndicatorsTab";
import { FinancialTab } from "@/components/supplier-dashboard/FinancialTab";
import { EventsOverview } from "@/components/supplier-dashboard/EventsOverview";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { WelcomeBanner } from "@/components/supplier-dashboard/WelcomeBanner";
import { useSupplierData } from "@/hooks/useSupplierData";
import { useAuth } from "@/context/AuthContext";
import { useMessageNotifications } from "@/hooks/useMessageNotifications";
import AnimatedMessageBadge from "@/components/ui/animated-message-badge";

// Create a reusable TabSection component to reduce duplication
const TabSection = ({ title, children, isLoading = false }) => (
  <Card>
    <CardContent className="pt-6">
      <h2 className="text-2xl font-bold mb-4">{title}</h2>
      {isLoading ? (
        <div className="flex justify-center items-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Carregando...</span>
        </div>
      ) : (
        <div className="grid gap-4">{children}</div>
      )}
    </CardContent>
  </Card>
);

const SupplierDashboard = () => {
  const [activeTab, setActiveTab] = useState("welcome");
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Handle URL parameters for navigation
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    const conversationFromUrl = searchParams.get('conversation');
    
    if (tabFromUrl && ['welcome', 'eventos', 'atendimento', 'administracao', 'indicadores', 'financeiro'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
    
    if (conversationFromUrl) {
      setSelectedConversationId(conversationFromUrl);
    }
  }, [searchParams.get('tab'), searchParams.get('conversation')]); // Only depend on specific params
  const { signOut } = useAuth();
  const { supplierInfo, metrics, isLoading, error, isAuthenticated } = useSupplierData();

  // Get unread message count for the badge
  const { unreadCount, hasUnreadMessages } = useMessageNotifications(undefined, supplierInfo?.id);

  const handleEventClick = (eventId: string) => {
    setHighlightedEventId(eventId);
    setActiveTab("eventos");
  };

  const handleChatClick = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setActiveTab("atendimento");
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate("/login");
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      navigate("/login");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-lg">Carregando dados do fornecedor...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="text-red-500 text-xl">Acesso não autorizado</div>
          <p className="text-gray-600">
            {error || "Você precisa ser um fornecedor aprovado para acessar esta página"}
          </p>
          <Button onClick={() => navigate("/login")}>Voltar ao Login</Button>
        </div>
      </div>
    );
  }

  if (!supplierInfo) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="text-red-500 text-xl">Erro ao carregar dados do fornecedor</div>
          <Button onClick={() => navigate("/login")}>Voltar ao Login</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 md:py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 md:gap-0">
            <div className="flex items-center space-x-2">
              <img 
                src="/lovable-uploads/25c75a65-4e9a-4eef-ae72-a5d662ccdb02.png" 
                alt="AmeUP Logo" 
                className="h-6 md:h-8"
              />
              <span className="text-lg md:text-xl font-semibold">Portal do Fornecedor</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-xs md:text-sm text-gray-600 hidden sm:block">Olá, {supplierInfo.name}</span>
              <Button 
                variant="link" 
                size="sm" 
                className="text-red-600 hover:text-red-800 text-xs md:text-sm"
                onClick={handleLogout}
              >
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>
      
      {/* Main content */}
      <main className="flex-grow container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid grid-cols-2 md:grid-cols-6 h-auto w-full gap-1 md:gap-0">
            <TabsTrigger value="welcome" className="py-3 text-xs md:text-sm">Início</TabsTrigger>
            <TabsTrigger value="eventos" className="py-3 text-xs md:text-sm">Eventos</TabsTrigger>
            <TabsTrigger value="atendimento" className="py-3 text-xs md:text-sm relative">
              Atendimento
              {hasUnreadMessages && (
                <AnimatedMessageBadge 
                  count={unreadCount} 
                  show={hasUnreadMessages} 
                  size="sm"
                  className="absolute -top-1 -right-1"
                />
              )}
            </TabsTrigger>
            <TabsTrigger value="administracao" className="py-3 text-xs md:text-sm">Administração</TabsTrigger>
            <TabsTrigger value="indicadores" className="py-3 text-xs md:text-sm">Indicadores</TabsTrigger>
            <TabsTrigger value="financeiro" className="py-3 text-xs md:text-sm">Financeiro</TabsTrigger>
          </TabsList>
          
          <TabsContent value="welcome">
            <WelcomeBanner 
              supplierName={supplierInfo.name}
              profileImage={supplierInfo.logo_url}
              supplierEmail={supplierInfo.contact_email}
              supplierId={supplierInfo.id}
              metrics={metrics}
              onEventClick={handleEventClick}
              onChatClick={handleChatClick}
            />
          </TabsContent>
          
          <TabsContent value="eventos">
            <EventsOverview 
              maxEvents={6} 
              highlightedEventId={highlightedEventId} 
              onChatClick={handleChatClick}
            />
          </TabsContent>
          
          <TabsContent value="atendimento">
            <CustomerServiceTab 
              reviews={[]} 
              selectedConversationId={selectedConversationId}
            />
          </TabsContent>
          
          <TabsContent value="administracao">
            <AdministrationTabWithSubTabs 
              initialStoreHours={[
                { dayOfWeek: '0', day: 'Domingo', open: '08:00', close: '18:00', isOpen: true },
                { dayOfWeek: '1', day: 'Segunda-feira', open: '08:00', close: '18:00', isOpen: true },
                { dayOfWeek: '2', day: 'Terça-feira', open: '08:00', close: '18:00', isOpen: true },
                { dayOfWeek: '3', day: 'Quarta-feira', open: '08:00', close: '18:00', isOpen: true },
                { dayOfWeek: '4', day: 'Quinta-feira', open: '08:00', close: '18:00', isOpen: true },
                { dayOfWeek: '5', day: 'Sexta-feira', open: '08:00', close: '18:00', isOpen: true },
                { dayOfWeek: '6', day: 'Sábado', open: '08:00', close: '18:00', isOpen: true }
              ]}
              initialOrderLimit={10}
              initialStoreStatus="open"
              initialAvailableDates={[]}
              initialPartyDuration={4}
              supplierEmail={supplierInfo.contact_email}
              supplierId={supplierInfo.id}
              supplierServiceType={supplierInfo.service_type || 'buffet'}
            />
          </TabsContent>
          
          <TabsContent value="indicadores">
            <IndicatorsTab />
          </TabsContent>
          
          <TabsContent value="financeiro">
            <FinancialTab financialData={{
              id: "financial-1",
              month: "2024-01",
              soldItems: 25,
              revenue: 20500,
              totalRevenue: 20500,
              monthlyRevenue: 20500,
              averageOrderValue: 4100,
              profit: 17425,
              expenses: 3075,
              growth: 12.6,
              pendingPayments: 12700,
              receivedPayments: 7800,
              processingPayments: 0,
              totalOrdersValue: 20500,
              pendingOrdersValue: 12700,
              commission: 3075,
              receivable: 17425,
              transfers: []
            }} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default SupplierDashboard;
