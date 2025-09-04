import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, MapPinIcon, UsersIcon, DollarSignIcon, Loader2, ClockIcon, UserIcon, PhoneIcon, MenuIcon, CheckCircle, ArrowRight, Truck, ExternalLink } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSupplierAuth } from "@/hooks/useSupplierAuth";
import EventStatusBadge from "@/components/events/EventStatusBadge";
import { useToast } from "@/hooks/use-toast";
import CardapioDetailsModal from './CardapioDetailsModal';
import { EventChatBox } from './EventChatBox';
import { useConversations } from '@/hooks/useConversations';
interface EventDataWithDelivery {
  id: string;
  event_code: string | null;
  party_name: string;
  type_of_event: string;
  event_date: string;
  guest_count: number;
  address_location: string;
  address_number: string;
  address_complement: string;
  party_details: string;
  selected_suppliers: any;
  status: string;
  delivery_supplier?: any[];
  party_time: string;
  party_time_supplier: string;
  client_name: string;
  client_phone: string;
  user_id: string;
}
interface EventData {
  id: string;
  event_code: string | null;
  party_name: string;
  type_of_event: string;
  event_date: string;
  guest_count: number;
  address_location: string;
  address_number: string;
  address_complement: string;
  party_details: string;
  selected_suppliers: any;
  status: string;
  delivery_supplier?: any[];
  party_time: string;
  party_time_supplier: string;
  client_name: string;
  client_phone: string;
}
interface EventsOverviewProps {
  maxEvents?: number;
  highlightedEventId?: string | null;
  onChatClick?: (conversationId: string) => void;
}
export const EventsOverview = ({
  maxEvents = 6,
  highlightedEventId,
  onChatClick
}: EventsOverviewProps) => {
  const [events, setEvents] = useState<EventData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [supplierId, setSupplierId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [supplierServiceType, setSupplierServiceType] = useState<string | null>(null);
  const [supplierName, setSupplierName] = useState<string>('');
  const [openChatEventId, setOpenChatEventId] = useState<string | null>(null);
  
  // Modal state for cardapio details
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'gourmet' | 'bolo';
    data: any;
    eventInfo: any;
  }>({
    isOpen: false,
    type: 'gourmet',
    data: null,
    eventInfo: null
  });
  const {
    user
  } = useSupplierAuth();
  const {
    toast
  } = useToast();

  // Initialize conversations hook
  const { conversations } = useConversations();

  // Handler for toggling chat box
  const handleToggleChat = (eventId: string) => {
    setOpenChatEventId(openChatEventId === eventId ? null : eventId);
  };

  // Handler for navigating to full chat in Customer Service tab
  const handleNavigateToFullChat = (conversationId?: string) => {
    // Use the onChatClick prop instead of direct navigation to avoid page reload
    if (onChatClick && conversationId) {
      onChatClick(conversationId);
    }
  };

  // Helper function to get supplier status from delivery_supplier JSON
  const getSupplierStatus = (event: EventData, supplierId: string) => {
    if (!event.delivery_supplier) return event.status || 'programado';
    try {
      const deliveryData = event.delivery_supplier;
      if (Array.isArray(deliveryData)) {
        const supplierDelivery = deliveryData.find(item => item.supplier_id === supplierId);
        return supplierDelivery?.status || event.status || 'programado';
      }
    } catch (error) {
      console.error('Erro ao extrair status do delivery_supplier:', error);
    }
    return event.status || 'programado';
  };

  // Helper function to get supplier start_time from delivery_supplier JSON with robust fallbacks
  const getSupplierStartTime = (event: EventData, supplierId: string) => {
    console.log('=== getSupplierStartTime DEBUG ===');
    console.log('Event:', event.id, 'Supplier:', supplierId);
    
    if (!event.delivery_supplier) {
      console.log('No delivery_supplier, using party_time:', event.party_time);
      return event.party_time || 'Horário não informado';
    }
    
    try {
      const deliveryData = event.delivery_supplier;
      if (Array.isArray(deliveryData)) {
        const supplierDelivery = deliveryData.find(item => String(item.supplier_id) === String(supplierId));
        console.log('Found supplier delivery:', supplierDelivery);
        console.log('Start time found:', supplierDelivery?.start_time);
        
        const startTime = supplierDelivery?.start_time || event.party_time || 'Horário não informado';
        console.log('Final start time:', startTime);
        console.log('=== FIM getSupplierStartTime DEBUG ===');
        return startTime;
      }
    } catch (error) {
      console.error('Erro ao extrair start_time do delivery_supplier:', error);
    }
    
    console.log('Fallback to party_time:', event.party_time);
    console.log('=== FIM getSupplierStartTime DEBUG ===');
    return event.party_time || 'Horário não informado';
  };
  useEffect(() => {
    const fetchSupplierEvents = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);

        // First get the supplier ID and service type
        const {
          data: supplierData,
          error: supplierError
        } = await supabase.from('suppliers').select('id, service_type, name').eq('user_id', user.id).eq('is_approved', true).single();
        
        if (supplierError || !supplierData) {
          throw new Error('Fornecedor não encontrado');
        }
        
        const currentSupplierId = supplierData.id;
        const serviceType = supplierData.service_type;
        const supplierName = supplierData.name;
        
        setSupplierId(currentSupplierId);
        setSupplierServiceType(serviceType);
        setSupplierName(supplierName);

        // Use the fixed get_supplier_events_with_metrics function
        const { data: eventsData, error: eventsError } = await supabase
          .rpc('get_supplier_events_with_metrics', {
            supplier_uuid: currentSupplierId,
            supplier_name: supplierName
          });

        if (eventsError) {
          throw eventsError;
        }

        if (!eventsData || eventsData.length === 0) {
          setEvents([]);
          return;
        }

        // Transform the data to match our interface
        let processedEvents = eventsData.map(event => ({
          id: event.event_id,
          event_code: event.event_code,
          party_name: event.party_name,
          type_of_event: 'Festa',
          event_date: event.event_date,
          guest_count: event.guest_count,
          address_location: 'Endereço do evento',
          address_number: '',
          address_complement: '',
          party_details: '',
          selected_suppliers: event.selected_suppliers,
          status: event.status,
          delivery_supplier: Array.isArray(event.delivery_supplier) ? event.delivery_supplier : [],
          party_time: '18:00',
          party_time_supplier: '18:00',
          client_name: event.client_full_name || 'Cliente não identificado',
          client_phone: 'Telefone não informado',
          user_id: ''
        }));

        // Apply status filter based on supplier-specific status from delivery_supplier
        if (statusFilter !== 'todos') {
          processedEvents = processedEvents.filter(event => {
            const supplierStatus = getSupplierStatus(event, currentSupplierId);
            return supplierStatus === statusFilter;
          });
        }

        // Only show future events for certain statuses
        if (['programado', 'prorrogado', 'reprogramado', 'em preparacao', 'a caminho', 'aguardando pagamento'].includes(statusFilter) || statusFilter === 'todos') {
          const today = new Date().toISOString().split('T')[0];
          processedEvents = processedEvents.filter(event => event.event_date >= today);
        }

        // Sort by date
        processedEvents.sort((a, b) => {
          const dateA = new Date(a.event_date);
          const dateB = new Date(b.event_date);
          const isAscending = statusFilter === 'todos' || ['programado', 'prorrogado', 'reprogramado', 'em preparacao', 'a caminho', 'aguardando pagamento'].includes(statusFilter);
          return isAscending ? dateA.getTime() - dateB.getTime() : dateB.getTime() - dateA.getTime();
        });

        setEvents(processedEvents.slice(0, maxEvents));

        // Auto scroll to highlighted event
        if (highlightedEventId) {
          setTimeout(() => {
            const eventElement = document.getElementById(`event-${highlightedEventId}`);
            if (eventElement) {
              eventElement.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
              });
            }
          }, 100);
        }
      } catch (err) {
        console.error('Erro ao buscar eventos:', err);
        setError('Erro ao carregar eventos');
      } finally {
        setIsLoading(false);
      }
    };
    fetchSupplierEvents();
  }, [user, maxEvents, statusFilter, supplierId, supplierServiceType]);
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };
  const formatTime = (time: string) => {
    if (!time || time === 'Horário não informado') {
      return 'Horário não informado';
    }
    return time;
  };
  const formatCurrency = (value: number) => {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case "programado":
        return "bg-blue-100 text-blue-800";
      case "prorrogado":
        return "bg-orange-100 text-orange-800";
      case "reprogramado":
        return "bg-purple-100 text-purple-800";
      case "em preparacao":
        return "bg-amber-100 text-amber-800";
      case "a caminho":
        return "bg-indigo-100 text-indigo-800";
      case "aguardando pagamento":
        return "bg-yellow-100 text-yellow-800";
      case "entregue":
        return "bg-green-100 text-green-800";
      case "finalizado":
        return "bg-emerald-100 text-emerald-800";
      case "cancelado":
        return "bg-red-100 text-red-800";
      case "atrasado":
        return "bg-red-50 text-red-700";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };
  const getSupplierPrice = (selectedSuppliers: any, supplierId: string) => {
    try {
      if (!selectedSuppliers || !supplierId) return 0;
      const categories = ['salgados', 'doces', 'decoracao', 'descartaveis'];
      let totalPrice = 0;
      categories.forEach(category => {
        const categoryData = selectedSuppliers[category];
        if (Array.isArray(categoryData)) {
          // New optimized structure
          categoryData.forEach(supplier => {
            // Suporte para supplier_id (novo) e id (compatibilidade)
            const supplierIdToCheck = supplier.supplier_id || supplier.id;
            if (supplierIdToCheck === supplierId && supplier.items) {
              supplier.items.forEach(item => {
                if (item.totalPrice) {
                  totalPrice += Number(item.totalPrice);
                }
              });
            }
          });
        } else if (categoryData && Array.isArray(categoryData.items || categoryData)) {
          // Legacy structure
          const items = categoryData.items || categoryData;
          items.forEach(item => {
            if ((item.supplier_id === supplierId || item.supplier?.id === supplierId) && item.totalPrice) {
              totalPrice += Number(item.totalPrice);
            }
          });
        }
      });
      return totalPrice;
    } catch (error) {
      console.error('Erro ao calcular preço do fornecedor:', error);
      return 0;
    }
  };
  const getSupplierMenuName = (selectedSuppliers: any, supplierId: string) => {
    try {
      if (!selectedSuppliers || !supplierId) return 'Cardápio não encontrado';
      const categories = ['salgados', 'doces', 'decoracao', 'descartaveis'];
      for (const category of categories) {
        const categoryData = selectedSuppliers[category];
        if (Array.isArray(categoryData)) {
          // New optimized structure
          const supplier = categoryData.find(s => (s.supplier_id || s.id) === supplierId);
          if (supplier && supplier.items && supplier.items.length > 0) {
            return supplier.items[0].name || supplier.name || 'Menu personalizado';
          }
        } else if (categoryData && Array.isArray(categoryData.items || categoryData)) {
          // Legacy structure
          const items = categoryData.items || categoryData;
          const item = items.find(item => item.supplier_id === supplierId || item.supplier?.id === supplierId);
          if (item) {
            return item.name || 'Menu personalizado';
          }
        }
      }
      return 'Cardápio personalizado';
    } catch (error) {
      console.error('Erro ao buscar nome do cardápio:', error);
      return 'Cardápio não encontrado';
    }
  };
  const getStatusText = (status: string) => {
    switch (status) {
      case "programado":
        return "Programado";
      case "prorrogado":
        return "Prorrogado";
      case "reprogramado":
        return "Reprogramado";
      case "em preparacao":
        return "Em Preparação";
      case "a caminho":
        return "A Caminho";
      case "aguardando pagamento":
        return "Aguardando Pagamento";
      case "entregue":
        return "Entregue";
      case "finalizado":
        return "Finalizado";
      case "cancelado":
        return "Cancelado";
      case "atrasado":
        return "Atrasado";
      default:
        return status;
    }
  };
  const sendCalendarInvite = async (eventId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('send-calendar-invite', {
        body: { 
          eventId,
          supplierId: supplierId 
        }
      });

      if (error) throw error;

      if (data?.success) {
        toast({
          title: "Convite enviado",
          description: "Convite do Google Calendar enviado com sucesso!"
        });
      }
    } catch (error) {
      console.error('Erro ao enviar convite do calendário:', error);
      toast({
        title: "Aviso",
        description: "Evento atualizado, mas não foi possível enviar o convite do calendário",
        variant: "default"
      });
    }
  };

  const updateEventStatus = async (eventId: string, newStatus: string) => {
    if (!user) return;
    setUpdatingStatus(eventId);
    try {
      // Get current event data
      const {
        data: eventData,
        error: fetchError
      } = (await supabase.from('events').select('delivery_supplier').eq('id', eventId).single()) as {
        data: {
          delivery_supplier?: any[];
        } | null;
        error: any;
      };
      if (fetchError) throw fetchError;

      // Get previous supplier status for comparison
      const previousSupplierStatus = getSupplierStatus(events.find(e => e.id === eventId), supplierId);

      // Update the supplier-specific status in delivery_supplier JSON
      let updatedDeliverySupplier = eventData?.delivery_supplier || [];
      if (Array.isArray(updatedDeliverySupplier)) {
        const supplierIndex = updatedDeliverySupplier.findIndex(item => item.supplier_id === supplierId);
        if (supplierIndex >= 0) {
          updatedDeliverySupplier[supplierIndex].status = newStatus;
        } else {
          // If supplier not found in delivery_supplier, add it
          updatedDeliverySupplier.push({
            supplier_id: supplierId,
            status: newStatus
          });
        }
      } else {
        // If delivery_supplier is not an array, initialize it
        updatedDeliverySupplier = [{
          supplier_id: supplierId,
          status: newStatus
        }];
      }
      const {
        error
      } = await supabase.from('events').update({
        delivery_supplier: updatedDeliverySupplier,
        updated_at: new Date().toISOString(),
        updated_by: user.id
      }).eq('id', eventId);
      if (error) throw error;

      // Update local state to reflect the new supplier-specific status
      setEvents(prev => prev.map(event => event.id === eventId ? {
        ...event,
        status: newStatus,
        delivery_supplier: updatedDeliverySupplier
      } : event));

      // Send Google Calendar invite if status changed to "programado"
      if (newStatus === 'programado' && previousSupplierStatus !== 'programado') {
        await sendCalendarInvite(eventId);
      }

      toast({
        title: "Status atualizado",
        description: `Status do evento alterado para ${getStatusText(newStatus)}`
      });
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o status do evento",
        variant: "destructive"
      });
    } finally {
      setUpdatingStatus(null);
    }
  };
  const getStatusActions = (event: EventData) => {
    const isUpdating = updatingStatus === event.id;
    
    // Get supplier-specific status from delivery_supplier
    const supplierStatus = getSupplierStatus(event, supplierId);
    
    // Allow actions based on supplier-specific status and general event status
    // Only restrict if general event status is in final states
    const finalEventStatuses = ['cancelado', 'finalizado'];
    if (finalEventStatuses.includes(event.status)) return null;
    
    switch (supplierStatus) {
      case 'programado':
      case 'prorrogado':
      case 'reprogramado':
        return <Button 
          size="sm" 
          onClick={() => updateEventStatus(event.id, 'em preparacao')} 
          disabled={isUpdating} 
          className="w-full"
        >
          {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ArrowRight className="h-4 w-4 mr-2" />}
          Marcar como Em Preparação
        </Button>;
        
      case 'em preparacao':
        return <Button 
          size="sm" 
          onClick={() => updateEventStatus(event.id, 'a caminho')} 
          disabled={isUpdating} 
          className="w-full"
        >
          {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Truck className="h-4 w-4 mr-2" />}
          Marcar como A Caminho
        </Button>;
        
      case 'a caminho':
        return <div className="space-y-2">
          <Button 
            size="sm" 
            onClick={() => updateEventStatus(event.id, 'entregue')} 
            disabled={isUpdating} 
            className="w-full bg-green-600 hover:bg-green-700"
          >
            {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
            Marcar como Entregue
          </Button>
          <Button 
            size="sm" 
            variant="destructive" 
            onClick={() => updateEventStatus(event.id, 'cancelado')} 
            disabled={isUpdating} 
            className="w-full"
          >
            {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Marcar como Cancelado
          </Button>
        </div>;
        
      case 'entregue':
      case 'cancelado':
      case 'finalizado':
        return null; // No actions available for final states
        
      default:
        return null;
    }
  };

  // Function to detect supplier display type based on service_type
  const getSupplierDisplayType = (serviceType: string) => {
    if (!serviceType) return 'other';
    
    const lowerServiceType = serviceType.toLowerCase();
    
    if (lowerServiceType.includes('buffet') || lowerServiceType.includes('salgados')) return 'buffet';
    if (lowerServiceType.includes('doces')) return 'doces';
    if (lowerServiceType.includes('decoração') || lowerServiceType.includes('descartáveis')) return 'decoracao_descartaveis';
    
    return 'other';
  };

  // Function to check if it's Ameup Doces supplier
  const isAmeupsDoces = (supplierName: string) => {
    return supplierName && supplierName.toLowerCase().includes('ameup');
  };

  // Unified function for Ameup Doces to handle both Gourmet and Bolo
  const getAmeupsUnifiedData = (event: EventData, supplierId: string) => {
    try {
      console.log('=== DEBUG getAmeupsUnifiedData ===');
      console.log('Event ID:', event.id);
      console.log('Supplier ID procurado:', supplierId);
      
      // Usar a função utilitária para obter dados de entrega
      const deliveryData = getSupplierDeliveryData(event, supplierId);
      
      // Acessar selected_suppliers.doces
      const selectedSuppliers = event.selected_suppliers?.doces;
      console.log('Selected suppliers doces:', selectedSuppliers);
      
      let gourmetItems = [];
      let boloData = null;
      let gourmetTotalPrice = 0;
      let boloTotalPrice = 0;
      
      if (Array.isArray(selectedSuppliers)) {
        selectedSuppliers.forEach((supplier: any, index: number) => {
          console.log(`Item ${index}:`, supplier);
          console.log(`Supplier ID check: ${String(supplier.supplier_id)} === ${String(supplierId)}`);
          
          if (String(supplier.supplier_id) === String(supplierId)) {
            console.log('✅ Supplier match found!');
            
            // Verificar se é bolo - usar múltiplos critérios
            const isBolo = supplier.type === 'bolo' || 
                          (supplier.size && ['P', 'M', 'G', 'GG'].includes(supplier.size)) ||
                          supplier.name?.toLowerCase().includes('bolo');
            
            console.log('É bolo?', isBolo, {
              type: supplier.type,
              size: supplier.size,
              name: supplier.name,
              category: supplier.category
            });
            
            if (isBolo) {
              console.log('📦 Adicionando como BOLO');
              boloData = {
                size: supplier.size || 'Não informado',
                description: supplier.description || supplier.fullDescription || 'Descrição não informada'
              };
              boloTotalPrice += Number(supplier.totalPrice) || 0;
            } else {
              console.log('🍭 Adicionando como DOCE GOURMET');
              // É doce gourmet
              gourmetItems.push({
                name: supplier.name || 'Item',
                quantity: supplier.quantity || 1
              });
              gourmetTotalPrice += Number(supplier.totalPrice) || 0;
            }
          }
        });
      }
      
      console.log('Resultado final getAmeupsUnifiedData:', {
        gourmetItems,
        boloData,
        gourmetTotalPrice,
        boloTotalPrice,
        startTime: deliveryData.startTime
      });
      
      return {
        status: deliveryData.status,
        startTime: deliveryData.startTime,
        deliveryAddress: deliveryData.deliveryAddress,
        gourmetItems: gourmetItems,
        boloData: boloData,
        gourmetTotalPrice: gourmetTotalPrice,
        boloTotalPrice: boloTotalPrice,
        totalPrice: gourmetTotalPrice + boloTotalPrice
      };
    } catch (error) {
      console.error('Erro ao obter dados unificados do Ameup:', error);
      return {
        status: 'programado',
        startTime: 'Horário não informado',
        deliveryAddress: null,
        gourmetItems: [],
        boloData: null,
        gourmetTotalPrice: 0,
        boloTotalPrice: 0,
        totalPrice: 0
      };
    }
  };

  // useMemo para calcular dados dos eventos de forma otimizada
  const processedEvents = useMemo(() => {
    if (!supplierId || !events.length) return [];
    
    console.log('=== PROCESSING EVENTS IN MEMO ===');
    console.log('Supplier ID:', supplierId);
    console.log('Events count:', events.length);
    
    return events.map(event => {
      // Extrair start_time com fallback robusto
      const directStartTime = getSupplierStartTime(event, supplierId);
      
      console.log('Event', event.id, 'processed start_time:', directStartTime);
      
      return {
        ...event,
        processedStartTime: directStartTime
      };
    });
  }, [events, supplierId]);

  // Utility function to get supplier delivery data consistently
  const getSupplierDeliveryData = (event: EventData, supplierId: string) => {
    try {
      // Garantir que delivery_supplier é tratado como array
      const deliverySuppliers = Array.isArray(event.delivery_supplier) ? event.delivery_supplier : [];
      
      // Buscar o supplier específico (garantir conversão para string)
      const deliverySupplier = deliverySuppliers.find((item: any) => {
        return String(item.supplier_id) === String(supplierId);
      });
      
      return {
        status: deliverySupplier?.status || event.status || 'programado',
        startTime: deliverySupplier?.start_time || event.party_time || 'Horário não informado',
        deliveryAddress: deliverySupplier?.delivery_address || null,
        rawData: deliverySupplier
      };
    } catch (error) {
      console.error('Erro ao obter dados de entrega do fornecedor:', error);
      return {
        status: event.status || 'programado',
        startTime: event.party_time || 'Horário não informado',
        deliveryAddress: null,
        rawData: null
      };
    }
  };

  // Specific functions for Buffet suppliers (Salgados)
  const getBuffetSupplierData = (event: EventData, supplierId: string) => {
    try {
      console.log('=== DEBUG getBuffetSupplierData ===');
      console.log('Event ID:', event.id);
      console.log('Supplier ID procurado:', supplierId);
      
      // Usar a função utilitária para obter dados de entrega
      const deliveryData = getSupplierDeliveryData(event, supplierId);
      
      // Calcular total price de salgados
      const selectedSuppliers = event.selected_suppliers?.salgados;
      let totalPrice = 0;
      let menuItems = [];
      
      if (Array.isArray(selectedSuppliers)) {
        const salgadosData = selectedSuppliers.find((s: any) => String(s.id) === String(supplierId));
        if (salgadosData?.items) {
          totalPrice = salgadosData.items.reduce((total: number, item: any) => total + (Number(item.totalPrice) || 0), 0);
          menuItems = salgadosData.items || [];
        }
      }
      
      // Tentar obter menu_items do delivery_supplier também
      if (deliveryData.rawData?.menu_items) {
        menuItems = deliveryData.rawData.menu_items;
      }
      
      const result = {
        status: deliveryData.status,
        startTime: deliveryData.startTime,
        menuItems: menuItems,
        deliveryAddress: deliveryData.deliveryAddress,
        totalPrice: totalPrice
      };
      
      console.log('Resultado getBuffetSupplierData:', result);
      console.log('=== FIM DEBUG getBuffetSupplierData ===');
      
      return result;
    } catch (error) {
      console.error('Erro ao obter dados de buffet:', error);
      return {
        status: 'programado',
        startTime: 'Horário não informado',
        menuItems: [],
        deliveryAddress: null,
        totalPrice: 0
      };
    }
  };

  // Specific functions for Doces Gourmet suppliers
  const getGourmetSupplierData = (event: EventData, supplierId: string) => {
    try {
      // Usar a função utilitária para obter dados de entrega
      const deliveryData = getSupplierDeliveryData(event, supplierId);
      
      // Acessar selected_suppliers.doces
      const selectedSuppliers = event.selected_suppliers?.doces;
      let gourmetItems = [];
      let totalPrice = 0;
      
      if (Array.isArray(selectedSuppliers)) {
        // Buscar todos os itens gourmet do fornecedor
        selectedSuppliers.forEach((supplier: any) => {
          if (String(supplier.supplier_id) === String(supplierId)) {
            // Verificar se é gourmet (não tem size ou type !== 'bolo')
            const isGourmet = !supplier.size && supplier.type !== 'bolo';
            if (isGourmet) {
              gourmetItems.push({
                name: supplier.name || 'Item',
                quantity: supplier.quantity || 1
              });
              totalPrice += Number(supplier.totalPrice) || 0;
            }
          }
        });
      }
      
      return {
        status: deliveryData.status,
        startTime: deliveryData.startTime,
        deliveryAddress: deliveryData.deliveryAddress,
        gourmetItems: gourmetItems,
        totalPrice: totalPrice
      };
    } catch (error) {
      console.error('Erro ao obter dados de doces gourmet:', error);
      return {
        status: 'programado',
        startTime: 'Horário não informado',
        deliveryAddress: null,
        gourmetItems: [],
        totalPrice: 0
      };
    }
  };

  // Specific functions for Doces Bolo suppliers
  const getBoloSupplierData = (event: EventData, supplierId: string) => {
    try {
      // Usar a função utilitária para obter dados de entrega
      const deliveryData = getSupplierDeliveryData(event, supplierId);
      
      // Acessar selected_suppliers.doces
      const selectedSuppliers = event.selected_suppliers?.doces;
      let boloData = null;
      let totalPrice = 0;
      
      if (Array.isArray(selectedSuppliers)) {
        // Buscar dados do bolo do fornecedor
        const boloSupplier = selectedSuppliers.find((supplier: any) => {
          if (String(supplier.supplier_id) === String(supplierId)) {
            // Verificar se é bolo (tem size ou type === 'bolo')
            return supplier.size || supplier.type === 'bolo';
          }
          return false;
        });
        
        if (boloSupplier) {
          boloData = {
            size: boloSupplier.size || 'Não informado',
            description: boloSupplier.description || 'Descrição não informada'
          };
          totalPrice = Number(boloSupplier.totalPrice) || 0;
        }
      }
      
      return {
        status: deliveryData.status,
        startTime: deliveryData.startTime,
        deliveryAddress: deliveryData.deliveryAddress,
        boloData: boloData,
        totalPrice: totalPrice
      };
    } catch (error) {
      console.error('Erro ao obter dados de bolo:', error);
      return {
        status: 'programado',
        startTime: 'Horário não informado',
        deliveryAddress: null,
        boloData: null,
        totalPrice: 0
      };
    }
  };

  // Specific functions for Decoração e Descartáveis suppliers
  const getDecoracaoDescartaveisData = (event: EventData, supplierId: string) => {
    try {
      // Usar a função utilitária para obter dados de entrega
      const deliveryData = getSupplierDeliveryData(event, supplierId);
      
      // Buscar itens de decoração e descartáveis
      const decoracaoItems = [];
      const descartaveisItems = [];
      let totalPrice = 0;
      
      // Primeiro verificar se existe a categoria unificada decoracao_descartaveis
      const unifiedSuppliers = event.selected_suppliers?.decoracao_descartaveis;
      if (Array.isArray(unifiedSuppliers)) {
        unifiedSuppliers.forEach((supplier: any) => {
          if (String(supplier.supplier_id) === String(supplierId)) {
            if (supplier.category === 'decoracao') {
              decoracaoItems.push({
                name: supplier.name || 'Item',
                sub_product: supplier.sub_product || '',
                color: supplier.color || '',
                product_code: supplier.product_code || '',
                quantity: supplier.quantity || 1
              });
            } else if (supplier.category === 'descartaveis') {
              descartaveisItems.push({
                product_name: supplier.product_name || 'Item',
                sub_product: supplier.sub_product || '',
                color: supplier.color || '',
                product_code: supplier.product_code || '',
                quantity: supplier.quantity || 1
              });
            }
            totalPrice += Number(supplier.totalPrice) || 0;
          }
        });
      } else {
        // Fallback: buscar nas categorias separadas (para compatibilidade com dados antigos)
        
        // Acessar selected_suppliers.decoracao
        const decoracaoSuppliers = event.selected_suppliers?.decoracao;
        if (Array.isArray(decoracaoSuppliers)) {
          decoracaoSuppliers.forEach((supplier: any) => {
            if (String(supplier.supplier_id) === String(supplierId)) {
              decoracaoItems.push({
                name: supplier.name || 'Item',
                sub_product: supplier.sub_product || '',
                color: supplier.color || '',
                product_code: supplier.product_code || '',
                quantity: supplier.quantity || 1
              });
              totalPrice += Number(supplier.totalPrice) || 0;
            }
          });
        }
        
        // Acessar selected_suppliers.descartaveis
        const descartaveisSuppliers = event.selected_suppliers?.descartaveis;
        if (Array.isArray(descartaveisSuppliers)) {
          descartaveisSuppliers.forEach((supplier: any) => {
            if (String(supplier.supplier_id) === String(supplierId)) {
              descartaveisItems.push({
                product_name: supplier.product_name || 'Item',
                sub_product: supplier.sub_product || '',
                color: supplier.color || '',
                product_code: supplier.product_code || '',
                quantity: supplier.quantity || 1
              });
              totalPrice += Number(supplier.totalPrice) || 0;
            }
          });
        }
      }
      
      return {
        status: deliveryData.status,
        startTime: deliveryData.startTime,
        deliveryAddress: deliveryData.deliveryAddress,
        decoracaoItems: decoracaoItems,
        descartaveisItems: descartaveisItems,
        totalPrice: totalPrice
      };
    } catch (error) {
      console.error('Erro ao obter dados de decoração e descartáveis:', error);
      return {
        status: 'programado',
        startTime: 'Horário não informado',
        deliveryAddress: null,
        decoracaoItems: [],
        descartaveisItems: [],
        totalPrice: 0
      };
    }
  };

  // Format address helper function
  const formatAddress = (deliveryAddress: any) => {
    if (!deliveryAddress) return 'Endereço não informado';
    
    const addressParts = [];
    
    if (deliveryAddress.address_location) {
      addressParts.push(deliveryAddress.address_location);
    }
    
    if (deliveryAddress.address_number) {
      addressParts.push(`nº ${deliveryAddress.address_number}`);
    }
    
    if (deliveryAddress.address_complement) {
      addressParts.push(deliveryAddress.address_complement);
    }
    
    if (deliveryAddress.address_code) {
      addressParts.push(`CEP: ${deliveryAddress.address_code}`);
    }
    
    return addressParts.length > 0 ? addressParts.join(', ') : 'Endereço não informado';
  };

  // Format buffet menu items
  const formatBuffetMenuItems = (menuItems: any[]) => {
    if (!Array.isArray(menuItems) || menuItems.length === 0) {
      return 'Itens não especificados';
    }
    return menuItems.map((item: any) => item.name || 'Item').join(', ');
  };

  // Format gourmet items list
  const formatGourmetItems = (gourmetItems: any[]) => {
    if (!Array.isArray(gourmetItems) || gourmetItems.length === 0) {
      return 'Itens não especificados';
    }
    return gourmetItems.map((item: any) => `${item.name} - ${item.quantity}x`).join(', ');
  };

  // Format cake description (full for modal, summary for card)
  const formatCakeDescription = (description: string, isSummary: boolean = true) => {
    if (!description) return 'Descrição não informada';
    
    const parts = description.split('|').map(part => part.trim());
    
    if (!isSummary) {
      return parts.join(' | ');
    }
    
    const summary = parts.slice(0, 2).join(' | ');
    
    if (summary.length > 50) {
      return summary.substring(0, 47) + '...';
    }
    
    if (parts.length > 2) {
      return summary + ' | ...';
    }
    
    return summary;
  };

  // Format decoração items
  const formatDecoracaoItems = (decoracaoItems: any[]) => {
    if (!Array.isArray(decoracaoItems) || decoracaoItems.length === 0) {
      return 'Itens não especificados';
    }
    return decoracaoItems.map((item: any) => {
      const parts = [
        item.name,
        item.sub_product,
        item.color,
        item.product_code,
        `${item.quantity}x`
      ].filter(Boolean);
      return parts.join(' - ');
    }).join(', ');
  };

  // Format descartáveis items
  const formatDescartaveisItems = (descartaveisItems: any[]) => {
    if (!Array.isArray(descartaveisItems) || descartaveisItems.length === 0) {
      return 'Itens não especificados';
    }
    return descartaveisItems.map((item: any) => {
      const parts = [
        item.product_name,
        item.sub_product,
        item.color,
        item.product_code,
        `${item.quantity}x`
      ].filter(Boolean);
      return parts.join(' - ');
    }).join(', ');
  };

  // Specific functions for Buffet suppliers (Salgados) - DEPRECATED, use getBuffetSupplierData
  const getSalgadosSupplierData = (event: EventData, supplierId: string) => {
    try {
      console.log('=== DEBUG getSalgadosSupplierData ===');
      console.log('Event ID:', event.id);
      console.log('Supplier ID procurado:', supplierId);
      
      // Usar a função utilitária para obter dados de entrega
      const deliveryData = getSupplierDeliveryData(event, supplierId);
      
      const selectedSuppliers = event.selected_suppliers?.salgados;
      const salgadosData = Array.isArray(selectedSuppliers) ? selectedSuppliers.find((s: any) => String(s.id) === String(supplierId)) : null;
      
      console.log('Selected suppliers salgados:', selectedSuppliers);
      console.log('Salgados data encontrado:', salgadosData);
      
      const result = {
        status: deliveryData.status,
        startTime: deliveryData.startTime,
        menuItems: deliveryData.rawData?.menu_items || salgadosData?.items || [],
        deliveryAddress: deliveryData.deliveryAddress,
        totalPrice: salgadosData?.items?.reduce((total: number, item: any) => total + (Number(item.totalPrice) || 0), 0) || 0
      };
      
      console.log('Resultado final getSalgadosSupplierData:', result);
      console.log('=== FIM DEBUG ===');
      
      return result;
    } catch (error) {
      console.error('Erro ao obter dados específicos de salgados:', error);
      return {
        status: 'programado',
        startTime: 'Horário não informado',
        menuItems: [],
        deliveryAddress: null,
        totalPrice: 0
      };
    }
  };
  
  const formatSalgadosAddress = (deliveryAddress: any) => {
    if (!deliveryAddress) return 'Endereço não informado';
    
    const addressParts = [];
    
    if (deliveryAddress.address_location) {
      addressParts.push(deliveryAddress.address_location);
    }
    
    if (deliveryAddress.address_number) {
      addressParts.push(`nº ${deliveryAddress.address_number}`);
    }
    
    if (deliveryAddress.address_complement) {
      addressParts.push(deliveryAddress.address_complement);
    }
    
    if (deliveryAddress.address_code) {
      addressParts.push(`CEP: ${deliveryAddress.address_code}`);
    }
    
    return addressParts.length > 0 ? addressParts.join(', ') : 'Endereço não informado';
  };
  const getSalgadosMenuItems = (menuItems: any[]) => {
    if (!Array.isArray(menuItems) || menuItems.length === 0) {
      return 'Itens não especificados';
    }
    return menuItems.map((item: any) => item.name || 'Item').join(', ');
  };
  if (isLoading) {
    return <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Eventos Próximos</h2>
        </div>
        <div className="flex justify-center items-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Carregando eventos...</span>
        </div>
      </div>;
  }
  if (error) {
    return <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Eventos Próximos</h2>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-red-500">{error}</p>
          </CardContent>
        </Card>
      </div>;
  }
  // Guard clause: só renderizar se todos os dados necessários estiverem prontos
  if (!supplierId || !supplierServiceType) {
    return <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Eventos</h2>
      </div>
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Carregando dados do fornecedor...</p>
        </CardContent>
      </Card>
    </div>;
  }

  return <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Eventos</h2>
        <Badge variant="secondary" className="bg-blue-50 text-blue-700">
          {events.length} eventos
        </Badge>
      </div>

      {/* Filtro de Status */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium">Filtrar por status:</label>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os Status</SelectItem>
            <SelectItem value="programado">Programado</SelectItem>
            <SelectItem value="prorrogado">Prorrogado</SelectItem>
            <SelectItem value="reprogramado">Reprogramado</SelectItem>
            <SelectItem value="em preparacao">Em Preparação</SelectItem>
            <SelectItem value="a caminho">A Caminho</SelectItem>
            <SelectItem value="aguardando pagamento">Aguardando Pagamento</SelectItem>
            <SelectItem value="entregue">Entregue</SelectItem>
            <SelectItem value="finalizado">Finalizado</SelectItem>
            <SelectItem value="cancelado">Cancelado</SelectItem>
            <SelectItem value="atrasado">Atrasado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {processedEvents.map((event: any) => {
        const isHighlighted = highlightedEventId === event.id;
        const supplierDisplayType = getSupplierDisplayType(supplierServiceType || '');
        
        console.log('=== RENDER EVENT DEBUG ===');
        console.log('Event ID:', event.id);
        console.log('Event Code:', event.event_code);
        console.log('Supplier ID from state:', supplierId);
        console.log('Supplier Service Type:', supplierServiceType);
        console.log('Supplier Display Type:', supplierDisplayType);
        console.log('Event delivery_supplier raw:', event.delivery_supplier);

         // Check if this is a Buffet supplier (Salgados)
         if (supplierDisplayType === 'buffet') {
           const buffetData = getBuffetSupplierData(event, supplierId);
           
           // Usar horário processado do useMemo como fonte principal
           const startTimeForRender = event.processedStartTime || buffetData.startTime || 'Horário não informado';
           
           console.log('=== FINAL RENDER DEBUG ===');
           console.log('Event:', event.event_code);
           console.log('Processed start time:', event.processedStartTime);
           console.log('Buffet data start time:', buffetData.startTime);
           console.log('Final time for render:', startTimeForRender);
           console.log('=== FIM FINAL RENDER DEBUG ===');
           
           return <Card key={`buffet-${event.id}-${supplierId}`} id={`event-${event.id}`} className={`hover:shadow-lg transition-all cursor-pointer ${isHighlighted ? 'ring-2 ring-blue-500 bg-blue-50 border-blue-300' : ''}`}>
                 <CardHeader className="pb-3">
                   <div className="flex items-start justify-between">
                     <div className="flex-1">
                       {event.event_code && <p className="text-xs text-muted-foreground font-mono mb-1">
                           #{event.event_code}
                         </p>}
                       <CardTitle className="text-lg line-clamp-1">
                         {event.party_name || 'Evento sem nome'}
                       </CardTitle>
                       <p className="text-sm text-gray-600 mt-1">{event.type_of_event}</p>
                     </div>
                     <EventStatusBadge status={buffetData.status} />
                   </div>
                 </CardHeader>
                 
                 <CardContent className="space-y-3">
                   {/* Data do evento */}
                   <div className="flex items-center">
                     <CalendarIcon className="h-4 w-4 mr-2 text-blue-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Data do Evento:</span>
                       <span className="text-sm text-gray-600 ml-2">{formatDate(event.event_date)}</span>
                     </div>
                   </div>

                    {/* Horário de início do fornecedor */}
                    <div className="flex items-center">
                      <ClockIcon className="h-4 w-4 mr-2 text-orange-500" />
                      <div>
                        <span className="text-sm font-semibold text-gray-700">Início:</span>
                        <span className="text-sm text-gray-600 ml-2">{startTimeForRender}</span>
                      </div>
                    </div>
                   
                   {/* Número de convidados */}
                   <div className="flex items-center">
                     <UsersIcon className="h-4 w-4 mr-2 text-green-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Público:</span>
                       <span className="text-sm text-gray-600 ml-2">{event.guest_count} convidados</span>
                     </div>
                   </div>

                   {/* Nome do cardápio */}
                   <div className="flex items-start">
                     <MenuIcon className="h-4 w-4 mr-2 text-indigo-500 mt-0.5" />
                     <div className="flex-1">
                       <span className="text-sm font-semibold text-gray-700">Cardápio:</span>
                       <p className="text-sm text-gray-500 mt-1 line-clamp-3">
                         {formatBuffetMenuItems(buffetData.menuItems)}
                       </p>
                     </div>
                   </div>
                   
                   {/* Valor total contratado */}
                   <div className="flex items-center">
                     <DollarSignIcon className="h-4 w-4 mr-2 text-yellow-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Valor Total:</span>
                       <span className="text-sm font-medium text-green-600 ml-2">
                         {formatCurrency(buffetData.totalPrice)}
                       </span>
                     </div>
                   </div>

                   {/* Informações do cliente */}
                   <div className="mt-4 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                     <div className="space-y-1">
                       <div className="flex items-center">
                         <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
                         <div>
                           <span className="text-sm font-semibold text-gray-700">Cliente:</span>
                           <span className="text-sm text-gray-600 ml-2">{event.client_name}</span>
                         </div>
                       </div>
                       <div className="flex items-center">
                         <PhoneIcon className="h-4 w-4 mr-2 text-blue-600" />
                         <span className="text-sm text-gray-600">{event.client_phone}</span>
                       </div>
                     </div>
                   </div>

                    {/* Chat Box */}
                    <EventChatBox
                      event={{
                        id: event.id,
                        user_id: event.user_id,
                        client_name: event.client_name
                      }}
                      supplierId={supplierId}
                      isOpen={openChatEventId === event.id}
                      onToggle={() => handleToggleChat(event.id)}
                      onNavigateToFullChat={() => {
                        const conversation = conversations.find(
                          conv => conv.event_id === event.id && conv.supplier_id === supplierId
                        );
                        handleNavigateToFullChat(conversation?.id);
                      }}
                    />

                   {/* Botões de ação para mudança de status */}
                   {getStatusActions(event) && <div className="mt-4 pt-3 border-t border-gray-200">
                       {getStatusActions(event)}
                     </div>}
                 </CardContent>
               </Card>;
         }

         // Check if this is Ameup Doces supplier - Special unified display
         if (supplierDisplayType === 'doces' && isAmeupsDoces(supplierName || '')) {
           const ameupsData = getAmeupsUnifiedData(event, supplierId);
           
           // Only show card if there are items (gourmet or bolo)
           if (ameupsData.gourmetItems.length > 0 || ameupsData.boloData) {
             return <Card key={event.id} id={`event-${event.id}`} className={`hover:shadow-lg transition-all cursor-pointer ${isHighlighted ? 'ring-2 ring-blue-500 bg-blue-50 border-blue-300' : ''}`}>
               <CardHeader className="pb-3">
                 <div className="flex items-start justify-between">
                   <div className="flex-1">
                     {event.event_code && <p className="text-xs text-muted-foreground font-mono mb-1">
                         #{event.event_code}
                       </p>}
                     <CardTitle className="text-lg line-clamp-1">
                       {event.party_name || 'Evento sem nome'}
                     </CardTitle>
                     <p className="text-sm text-gray-600 mt-1">{event.type_of_event}</p>
                   </div>
                   <EventStatusBadge status={ameupsData.status} />
                 </div>
               </CardHeader>
               
               <CardContent className="space-y-3">
                 {/* Data do evento */}
                 <div className="flex items-center">
                   <CalendarIcon className="h-4 w-4 mr-2 text-blue-500" />
                   <div>
                     <span className="text-sm font-semibold text-gray-700">Data do Evento:</span>
                     <span className="text-sm text-gray-600 ml-2">{formatDate(event.event_date)}</span>
                   </div>
                 </div>

                 {/* Horário de início */}
                 <div className="flex items-center">
                   <ClockIcon className="h-4 w-4 mr-2 text-orange-500" />
                   <div>
                     <span className="text-sm font-semibold text-gray-700">Início:</span>
                     <span className="text-sm text-gray-600 ml-2">{ameupsData.startTime}</span>
                   </div>
                 </div>
                 
                 {/* Número de convidados */}
                 <div className="flex items-center">
                   <UsersIcon className="h-4 w-4 mr-2 text-green-500" />
                   <div>
                     <span className="text-sm font-semibold text-gray-700">Público:</span>
                     <span className="text-sm text-gray-600 ml-2">{event.guest_count} convidados</span>
                   </div>
                 </div>

                 {/* Seção Doces Gourmet */}
                 {ameupsData.gourmetItems.length > 0 && (
                   <div className="flex items-start">
                     <MenuIcon className="h-4 w-4 mr-2 text-pink-500 mt-0.5" />
                     <div className="flex-1">
                       <span className="text-sm font-semibold text-gray-700">🍭 Doces Gourmet:</span>
                       <div className="text-sm text-gray-500 mt-1 space-y-1">
                         {ameupsData.gourmetItems.map((item: any, index: number) => (
                           <div key={index} className="text-sm">
                             {item.name} - {item.quantity}x
                           </div>
                         ))}
                       </div>
                     </div>
                   </div>
                 )}

                 {/* Seção Bolo */}
                 {ameupsData.boloData && (
                   <div className="flex items-start">
                     <MenuIcon className="h-4 w-4 mr-2 text-amber-500 mt-0.5" />
                     <div className="flex-1">
                       <span className="text-sm font-semibold text-gray-700">🎂 Bolo:</span>
                       <div className="text-sm text-gray-500 mt-1 space-y-1">
                         <div>
                           <span className="font-medium">Tamanho:</span> {ameupsData.boloData.size}
                         </div>
                         <div>
                           <span className="font-medium">Descrição:</span> {ameupsData.boloData.description}
                         </div>
                       </div>
                     </div>
                   </div>
                 )}
                
                 {/* Endereço de entrega */}
                 <div className="flex items-start">
                   <MapPinIcon className="h-4 w-4 mr-2 text-red-500 mt-0.5" />
                   <div className="flex-1">
                     <span className="text-sm font-semibold text-gray-700">📍 Endereço:</span>
                     <p className="text-sm text-gray-500 mt-1 line-clamp-2 break-words">
                       {formatAddress(ameupsData.deliveryAddress)}
                     </p>
                   </div>
                 </div>
                
                 {/* Valores por categoria */}
                 {ameupsData.gourmetItems.length > 0 && (
                   <div className="flex items-center">
                     <DollarSignIcon className="h-4 w-4 mr-2 text-yellow-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">💰 Total Doces Gourmet:</span>
                       <span className="text-sm font-medium text-green-600 ml-2">
                         {formatCurrency(ameupsData.gourmetTotalPrice)}
                       </span>
                     </div>
                   </div>
                 )}

                 {ameupsData.boloData && (
                   <div className="flex items-center">
                     <DollarSignIcon className="h-4 w-4 mr-2 text-yellow-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">💰 Total Bolo:</span>
                       <span className="text-sm font-medium text-green-600 ml-2">
                         {formatCurrency(ameupsData.boloTotalPrice)}
                       </span>
                     </div>
                   </div>
                 )}

                 {/* Informações do cliente */}
                 <div className="mt-4 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                   <div className="space-y-1">
                     <div className="flex items-center">
                       <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
                       <div>
                         <span className="text-sm font-semibold text-gray-700">Cliente:</span>
                         <span className="text-sm text-gray-600 ml-2">{event.client_name}</span>
                       </div>
                     </div>
                     <div className="flex items-center">
                       <PhoneIcon className="h-4 w-4 mr-2 text-blue-600" />
                       <span className="text-sm text-gray-600">{event.client_phone}</span>
                     </div>
                   </div>
                 </div>

                 {/* Botões de ação para mudança de status */}
                 {getStatusActions(event) && <div className="mt-4 pt-3 border-t border-gray-200">
                     {getStatusActions(event)}
                   </div>}
               </CardContent>
             </Card>;
           }
         }

         // Check if this is a Doces supplier - Gourmet (non-Ameup)
         if (supplierDisplayType === 'doces' && !isAmeupsDoces(supplierName || '')) {
           const gourmetData = getGourmetSupplierData(event, supplierId);
           const boloData = getBoloSupplierData(event, supplierId);
           
           // Check if has gourmet items
           if (gourmetData.gourmetItems.length > 0) {
              return <Card key={event.id} id={`event-${event.id}`} className={`hover:shadow-lg transition-all cursor-pointer ${isHighlighted ? 'ring-2 ring-blue-500 bg-blue-50 border-blue-300' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {event.event_code && <p className="text-xs text-muted-foreground font-mono mb-1">
                          #{event.event_code}
                        </p>}
                      <CardTitle className="text-lg line-clamp-1">
                        {event.party_name || 'Evento sem nome'}
                      </CardTitle>
                      <p className="text-sm text-gray-600 mt-1">{event.type_of_event}</p>
                    </div>
                    <EventStatusBadge status={gourmetData.status} />
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  {/* Data do evento */}
                  <div className="flex items-center">
                    <CalendarIcon className="h-4 w-4 mr-2 text-blue-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Data do Evento:</span>
                      <span className="text-sm text-gray-600 ml-2">{formatDate(event.event_date)}</span>
                    </div>
                  </div>

                  {/* Horário de início */}
                  <div className="flex items-center">
                    <ClockIcon className="h-4 w-4 mr-2 text-orange-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Início:</span>
                      <span className="text-sm text-gray-600 ml-2">{gourmetData.startTime}</span>
                    </div>
                  </div>
                  
                  {/* Número de convidados */}
                  <div className="flex items-center">
                    <UsersIcon className="h-4 w-4 mr-2 text-green-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Público:</span>
                      <span className="text-sm text-gray-600 ml-2">{event.guest_count} convidados</span>
                    </div>
                  </div>

                    {/* Itens de doces gourmet */}
                    <div className="flex items-start">
                      <MenuIcon className="h-4 w-4 mr-2 text-indigo-500 mt-0.5" />
                      <div className="flex-1">
                        <span className="text-sm font-semibold text-gray-700">Itens:</span>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                          {formatGourmetItems(gourmetData.gourmetItems)}
                        </p>
                      </div>
                    </div>
                  
                   {/* Endereço de entrega */}
                   <div className="flex items-start">
                     <MapPinIcon className="h-4 w-4 mr-2 text-red-500 mt-0.5" />
                     <div className="flex-1">
                       <span className="text-sm font-semibold text-gray-700">Endereço:</span>
                       <p className="text-sm text-gray-500 mt-1 line-clamp-2 break-words">
                         {formatAddress(gourmetData.deliveryAddress)}
                       </p>
                     </div>
                   </div>
                  
                  {/* Valor total */}
                  <div className="flex items-center">
                    <DollarSignIcon className="h-4 w-4 mr-2 text-yellow-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Valor Total:</span>
                      <span className="text-sm font-medium text-green-600 ml-2">
                        {formatCurrency(gourmetData.totalPrice)}
                      </span>
                    </div>
                  </div>

                   {/* Informações do cliente */}
                   <div className="mt-4 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                     <div className="space-y-1">
                       <div className="flex items-center">
                         <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
                         <div>
                           <span className="text-sm font-semibold text-gray-700">Cliente:</span>
                           <span className="text-sm text-gray-600 ml-2">{event.client_name}</span>
                         </div>
                       </div>
                       <div className="flex items-center">
                         <PhoneIcon className="h-4 w-4 mr-2 text-blue-600" />
                         <span className="text-sm text-gray-600">{event.client_phone}</span>
                       </div>
                     </div>
                   </div>

                    {/* Chat Box */}
                    <EventChatBox
                      event={{
                        id: event.id,
                        user_id: event.user_id,
                        client_name: event.client_name
                      }}
                      supplierId={supplierId}
                      isOpen={openChatEventId === event.id}
                      onToggle={() => handleToggleChat(event.id)}
                      onNavigateToFullChat={() => {
                        const conversation = conversations.find(
                          conv => conv.event_id === event.id && conv.supplier_id === supplierId
                        );
                        handleNavigateToFullChat(conversation?.id);
                      }}
                    />

                   {/* Botões de ação para mudança de status */}
                   {getStatusActions(event) && <div className="mt-4 pt-3 border-t border-gray-200">
                       {getStatusActions(event)}
                     </div>}
                </CardContent>
              </Card>;
            }
            
            // Check if has bolo items
            if (boloData.boloData) {
              return <Card key={event.id} id={`event-${event.id}`} className={`hover:shadow-lg transition-all cursor-pointer ${isHighlighted ? 'ring-2 ring-blue-500 bg-blue-50 border-blue-300' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {event.event_code && <p className="text-xs text-muted-foreground font-mono mb-1">
                          #{event.event_code}
                        </p>}
                      <CardTitle className="text-lg line-clamp-1">
                        {event.party_name || 'Evento sem nome'}
                      </CardTitle>
                      <p className="text-sm text-gray-600 mt-1">{event.type_of_event}</p>
                    </div>
                    <EventStatusBadge status={boloData.status} />
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  {/* Data do evento */}
                  <div className="flex items-center">
                    <CalendarIcon className="h-4 w-4 mr-2 text-blue-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Data do Evento:</span>
                      <span className="text-sm text-gray-600 ml-2">{formatDate(event.event_date)}</span>
                    </div>
                  </div>

                  {/* Horário de início */}
                  <div className="flex items-center">
                    <ClockIcon className="h-4 w-4 mr-2 text-orange-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Início:</span>
                      <span className="text-sm text-gray-600 ml-2">{boloData.startTime}</span>
                    </div>
                  </div>
                  
                  {/* Número de convidados */}
                  <div className="flex items-center">
                    <UsersIcon className="h-4 w-4 mr-2 text-green-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Público:</span>
                      <span className="text-sm text-gray-600 ml-2">{event.guest_count} convidados</span>
                    </div>
                  </div>

                   {/* Tamanho do bolo */}
                   <div className="flex items-center">
                     <MenuIcon className="h-4 w-4 mr-2 text-indigo-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Tamanho:</span>
                       <span className="text-base text-gray-600 ml-2">{boloData.boloData?.size || 'Não informado'}</span>
                     </div>
                   </div>

                    {/* Descrição do bolo */}
                    <div className="flex items-start">
                      <MenuIcon className="h-4 w-4 mr-2 text-indigo-500 mt-0.5" />
                      <div className="flex-1">
                        <span className="text-sm font-semibold text-gray-700">Descrição:</span>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                          {formatCakeDescription(boloData.boloData?.description, true)}
                        </p>
                      </div>
                    </div>
                  
                   {/* Endereço de entrega */}
                   <div className="flex items-start">
                     <MapPinIcon className="h-4 w-4 mr-2 text-red-500 mt-0.5" />
                     <div className="flex-1">
                       <span className="text-sm font-semibold text-gray-700">Endereço:</span>
                       <p className="text-sm text-gray-500 mt-1 line-clamp-2 break-words">
                         {formatAddress(boloData.deliveryAddress)}
                       </p>
                     </div>
                   </div>
                  
                  {/* Valor total */}
                  <div className="flex items-center">
                    <DollarSignIcon className="h-4 w-4 mr-2 text-yellow-500" />
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Valor Total:</span>
                      <span className="text-sm font-medium text-green-600 ml-2">
                        {formatCurrency(boloData.totalPrice)}
                      </span>
                    </div>
                  </div>

                   {/* Informações do cliente */}
                   <div className="mt-4 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                     <div className="space-y-1">
                       <div className="flex items-center">
                         <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
                         <div>
                           <span className="text-sm font-semibold text-gray-700">Cliente:</span>
                           <span className="text-sm text-gray-600 ml-2">{event.client_name}</span>
                         </div>
                       </div>
                       <div className="flex items-center">
                         <PhoneIcon className="h-4 w-4 mr-2 text-blue-600" />
                         <span className="text-sm text-gray-600">{event.client_phone}</span>
                       </div>
                     </div>
                   </div>

                    {/* Chat Box */}
                    <EventChatBox
                      event={{
                        id: event.id,
                        user_id: event.user_id,
                        client_name: event.client_name
                      }}
                      supplierId={supplierId}
                      isOpen={openChatEventId === event.id}
                      onToggle={() => handleToggleChat(event.id)}
                      onNavigateToFullChat={() => {
                        const conversation = conversations.find(
                          conv => conv.event_id === event.id && conv.supplier_id === supplierId
                        );
                        handleNavigateToFullChat(conversation?.id);
                      }}
                    />

                   {/* Botões de ação para mudança de status */}
                   {getStatusActions(event) && <div className="mt-4 pt-3 border-t border-gray-200">
                       {getStatusActions(event)}
                     </div>}
                </CardContent>
              </Card>;
            }
         }

         // Check if this is a Decoração e Descartáveis supplier
         if (supplierDisplayType === 'decoracao_descartaveis') {
           const decoracaoDescartaveisData = getDecoracaoDescartaveisData(event, supplierId);
           return <Card key={event.id} id={`event-${event.id}`} className={`hover:shadow-lg transition-all cursor-pointer ${isHighlighted ? 'ring-2 ring-blue-500 bg-blue-50 border-blue-300' : ''}`}>
                 <CardHeader className="pb-3">
                   <div className="flex items-start justify-between">
                     <div className="flex-1">
                       {event.event_code && <p className="text-xs text-muted-foreground font-mono mb-1">
                           #{event.event_code}
                         </p>}
                       <CardTitle className="text-lg line-clamp-1">
                         {event.party_name || 'Evento sem nome'}
                       </CardTitle>
                       <p className="text-sm text-gray-600 mt-1">{event.type_of_event}</p>
                     </div>
                     <EventStatusBadge status={decoracaoDescartaveisData.status} />
                   </div>
                 </CardHeader>
                 
                 <CardContent className="space-y-3">
                   {/* Data do evento */}
                   <div className="flex items-center">
                     <CalendarIcon className="h-4 w-4 mr-2 text-blue-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Data do Evento:</span>
                       <span className="text-sm text-gray-600 ml-2">{formatDate(event.event_date)}</span>
                     </div>
                   </div>

                   {/* Horário de início */}
                   <div className="flex items-center">
                     <ClockIcon className="h-4 w-4 mr-2 text-orange-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Início:</span>
                       <span className="text-sm text-gray-600 ml-2">{decoracaoDescartaveisData.startTime}</span>
                     </div>
                   </div>
                   
                   {/* Número de convidados */}
                   <div className="flex items-center">
                     <UsersIcon className="h-4 w-4 mr-2 text-green-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Público:</span>
                       <span className="text-sm text-gray-600 ml-2">{event.guest_count} convidados</span>
                     </div>
                   </div>

                    {/* Itens de Decoração */}
                    {decoracaoDescartaveisData.decoracaoItems.length > 0 && (
                      <div className="flex items-start">
                        <MenuIcon className="h-4 w-4 mr-2 text-indigo-500 mt-0.5" />
                        <div className="flex-1">
                          <span className="text-sm font-semibold text-gray-700">Decoração:</span>
                          <div className="text-sm text-gray-500 mt-1 space-y-1">
                            {decoracaoDescartaveisData.decoracaoItems.map((item: any, index: number) => {
                              const parts = [
                                item.name,
                                item.sub_product,
                                item.color,
                                item.product_code,
                                `${item.quantity}x`
                              ].filter(Boolean);
                              return (
                                <div key={index} className="text-sm">
                                  {parts.join(' - ')}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Itens de Descartáveis */}
                    {decoracaoDescartaveisData.descartaveisItems.length > 0 && (
                      <div className="flex items-start">
                        <MenuIcon className="h-4 w-4 mr-2 text-purple-500 mt-0.5" />
                        <div className="flex-1">
                          <span className="text-sm font-semibold text-gray-700">Descartáveis:</span>
                          <div className="text-sm text-gray-500 mt-1 space-y-1">
                            {decoracaoDescartaveisData.descartaveisItems.map((item: any, index: number) => {
                              const parts = [
                                item.product_name,
                                item.sub_product,
                                item.color,
                                item.product_code,
                                `${item.quantity}x`
                              ].filter(Boolean);
                              return (
                                <div key={index} className="text-sm">
                                  {parts.join(' - ')}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                   
                   {/* Endereço de entrega */}
                   <div className="flex items-start">
                     <MapPinIcon className="h-4 w-4 mr-2 text-red-500 mt-0.5" />
                     <div className="flex-1">
                       <span className="text-sm font-semibold text-gray-700">Endereço:</span>
                       <p className="text-sm text-gray-500 mt-1 line-clamp-2 break-words">
                         {formatAddress(decoracaoDescartaveisData.deliveryAddress)}
                       </p>
                     </div>
                   </div>
                   
                   {/* Valor total */}
                   <div className="flex items-center">
                     <DollarSignIcon className="h-4 w-4 mr-2 text-yellow-500" />
                     <div>
                       <span className="text-sm font-semibold text-gray-700">Valor Total:</span>
                       <span className="text-sm font-medium text-green-600 ml-2">
                         {formatCurrency(decoracaoDescartaveisData.totalPrice)}
                       </span>
                     </div>
                   </div>

                    {/* Informações do cliente */}
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                      <div className="space-y-1">
                        <div className="flex items-center">
                          <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
                          <div>
                            <span className="text-sm font-semibold text-gray-700">Cliente:</span>
                            <span className="text-sm text-gray-600 ml-2">{event.client_name}</span>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <PhoneIcon className="h-4 w-4 mr-2 text-blue-600" />
                          <span className="text-sm text-gray-600">{event.client_phone}</span>
                        </div>
                      </div>
                    </div>

                     {/* Chat Box */}
                     <EventChatBox
                       event={{
                         id: event.id,
                         user_id: event.user_id,
                         client_name: event.client_name
                       }}
                       supplierId={supplierId}
                       isOpen={openChatEventId === event.id}
                       onToggle={() => handleToggleChat(event.id)}
                       onNavigateToFullChat={() => {
                         const conversation = conversations.find(
                           conv => conv.event_id === event.id && conv.supplier_id === supplierId
                         );
                         handleNavigateToFullChat(conversation?.id);
                       }}
                     />

                    {/* Botões de ação para mudança de status */}
                    {getStatusActions(event) && <div className="mt-4 pt-3 border-t border-gray-200">
                        {getStatusActions(event)}
                      </div>}
                 </CardContent>
               </Card>;
         }


        // Default rendering for other supplier types
        const fullAddress = [event.address_location, event.address_number, event.address_complement].filter(Boolean).join(' - ');
        const supplierPrice = getSupplierPrice(event.selected_suppliers, supplierId);
        return <Card key={event.id} id={`event-${event.id}`} className={`hover:shadow-lg transition-all cursor-pointer ${isHighlighted ? 'ring-2 ring-blue-500 bg-blue-50 border-blue-300' : ''}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {event.event_code && <p className="text-xs text-muted-foreground font-mono mb-1">
                        #{event.event_code}
                      </p>}
                    <CardTitle className="text-lg line-clamp-1">
                      {event.party_name || 'Evento sem nome'}
                    </CardTitle>
                    <p className="text-sm text-gray-600 mt-1">{event.type_of_event}</p>
                  </div>
                  <EventStatusBadge status={getSupplierStatus(event, supplierId)} />
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                {/* Data do evento */}
                <div className="flex items-center">
                  <CalendarIcon className="h-4 w-4 mr-2 text-blue-500" />
                  <div>
                    <span className="text-sm font-semibold text-gray-700">Data do Evento:</span>
                    <span className="text-sm text-gray-600 ml-2">{formatDate(event.event_date)}</span>
                  </div>
                </div>

                {/* Horário de início */}
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 mr-2 text-orange-500" />
                  <div>
                    <span className="text-sm font-semibold text-gray-700">Início:</span>
                    <span className="text-sm text-gray-600 ml-2">{formatTime(event.party_time_supplier)}</span>
                  </div>
                </div>
                
                {/* Número de convidados */}
                <div className="flex items-center">
                  <UsersIcon className="h-4 w-4 mr-2 text-green-500" />
                  <div>
                    <span className="text-sm font-semibold text-gray-700">Público:</span>
                    <span className="text-sm text-gray-600 ml-2">{event.guest_count} convidados</span>
                  </div>
                </div>

                {/* Nome do cardápio */}
                <div className="flex items-center">
                  <MenuIcon className="h-4 w-4 mr-2 text-indigo-500" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-gray-700">Cardápio:</span>
                    <span className="text-base text-gray-600 ml-2 line-clamp-1">{getSupplierMenuName(event.selected_suppliers, supplierId)}</span>
                  </div>
                </div>
                
                {/* Endereço */}
                <div className="flex items-center">
                  <MapPinIcon className="h-4 w-4 mr-2 text-red-500" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-gray-700">Endereço:</span>
                    <span className="text-base text-gray-600 ml-2 line-clamp-1">{fullAddress}</span>
                  </div>
                </div>
                
                {/* Preço */}
                <div className="flex items-center">
                  <DollarSignIcon className="h-4 w-4 mr-2 text-yellow-500" />
                  <div>
                    <span className="text-sm font-semibold text-gray-700">Valor Total:</span>
                    <span className="text-sm font-medium text-green-600 ml-2">
                      {formatCurrency(supplierPrice)}
                    </span>
                  </div>
                </div>

                 {/* Informações do cliente */}
                 <div className="mt-4 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                   <div className="space-y-1">
                     <div className="flex items-center">
                       <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
                       <div>
                         <span className="text-sm font-semibold text-gray-700">Cliente:</span>
                         <span className="text-sm text-gray-600 ml-2">{event.client_name}</span>
                       </div>
                     </div>
                     <div className="flex items-center">
                       <PhoneIcon className="h-4 w-4 mr-2 text-blue-600" />
                       <span className="text-sm text-gray-600">{event.client_phone}</span>
                     </div>
                   </div>
                 </div>

                  {/* Chat Box */}
                  <EventChatBox
                    event={{
                      id: event.id,
                      user_id: event.user_id,
                      client_name: event.client_name
                    }}
                    supplierId={supplierId}
                    isOpen={openChatEventId === event.id}
                    onToggle={() => handleToggleChat(event.id)}
                    onNavigateToFullChat={() => {
                      const conversation = conversations.find(
                        conv => conv.event_id === event.id && conv.supplier_id === supplierId
                      );
                      handleNavigateToFullChat(conversation?.id);
                    }}
                  />
                 
                 {/* Detalhes da festa */}
                 {event.party_details && <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                     <p className="text-xs text-gray-600 line-clamp-2">
                       {event.party_details}
                     </p>
                   </div>}

                 {/* Botões de ação para mudança de status */}
                 {getStatusActions(event) && <div className="mt-4 pt-3 border-t border-gray-200">
                     {getStatusActions(event)}
                   </div>}
              </CardContent>
            </Card>;
      })}
      </div>
      
      {events.length === 0 && <Card>
          <CardContent className="py-12 text-center">
            <CalendarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum evento encontrado
            </h3>
            <p className="text-gray-500">
              Você não possui eventos programados no momento.
            </p>
          </CardContent>
        </Card>}
        
      {/* Modal for cardapio details */}
      <CardapioDetailsModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ isOpen: false, type: 'gourmet', data: null, eventInfo: null })}
        type={modalState.type}
        data={modalState.data}
        eventInfo={modalState.eventInfo}
      />
    </div>;
};

export default EventsOverview;