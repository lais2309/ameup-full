import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSupplierAuth } from './useSupplierAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SupplierInfo {
  id: string;
  name: string;
  logo_url: string;
  description: string;
  contact_email: string;
  contact_phone: string;
  service_type: string;
}

interface EventDataWithDelivery {
  id: string;
  event_code: string | null;
  event_date: string;
  guest_count: number;
  selected_suppliers: any;
  party_name: string;
  created_at: string;
  total_value: number;
  payment_method: string;
  status: string;
  delivery_supplier?: any[];
  profiles?: {
    full_name: string;
  };
}

interface EventData {
  id: string;
  event_code: string | null;
  event_date: string;
  guest_count: number;
  selected_suppliers: any;
  party_name: string;
  created_at: string;
  total_value: number;
  payment_method: string;
  status: string;
  user_full_name?: string;
}

interface SupplierMetrics {
  totalPedidos: number;
  receitaTotal: number;
  valorMedio: number;
  proximosEventos: EventData[];
  pedidosRecentes: EventData[];
}

export const useSupplierData = () => {
  const { user, isSupplier, isApproved, isLoading: authLoading } = useSupplierAuth();
  const [supplierInfo, setSupplierInfo] = useState<SupplierInfo | null>(null);
  const [supplierEvents, setSupplierEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Move callback outside useEffect to fix TypeScript error
  const getSupplierStatus = useCallback((event: EventDataWithDelivery, supplierId: string) => {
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
  }, []);

  useEffect(() => {
    if (authLoading || !user || !isSupplier || !isApproved) {
      setIsLoading(false);
      return;
    }

    const fetchSupplierData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Buscar informações do fornecedor
        const { data: supplier, error: supplierError } = await supabase
          .from('suppliers')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_approved', true)
          .single();

        if (supplierError) {
          console.error('Erro ao buscar fornecedor:', supplierError);
          setError('Fornecedor não encontrado');
          return;
        }

        setSupplierInfo({
          id: supplier.id,
          name: supplier.name,
          logo_url: supplier.logo_url || '',
          description: supplier.description || '',
          contact_email: supplier.contact_email || '',
          contact_phone: supplier.contact_phone || '',
          service_type: supplier.service_type || 'buffet'
        });

        // OPTIMIZED: Use database function to get supplier events with metrics
        console.log('Chamando get_supplier_events_with_metrics com:', { 
          supplier_uuid: supplier.id, 
          supplier_name: supplier.name 
        });
        
        const { data: events, error: eventsError } = await supabase.rpc('get_supplier_events_with_metrics', {
          supplier_uuid: supplier.id,
          supplier_name: supplier.name
        }) as { data: any[] | null; error: any };

        if (eventsError) {
          console.error('Erro ao buscar eventos. Detalhes completos:', {
            error: eventsError,
            supplier_id: supplier.id,
            supplier_name: supplier.name,
            error_code: eventsError.code,
            error_message: eventsError.message,
            error_details: eventsError.details
          });
          setError('Erro ao carregar eventos');
          return;
        }

        // Events are already filtered by the database function
        const events_data = events || [];
        console.log(`Eventos encontrados para ${supplier.name}:`, events_data.length);
        
        // Store events in state for memoized calculations
        setSupplierEvents(events_data);

      } catch (error) {
        console.error('Erro ao carregar dados do fornecedor:', error);
        setError('Erro inesperado ao carregar dados');
        toast.error('Erro ao carregar dados do fornecedor');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSupplierData();
  }, [user, isSupplier, isApproved, authLoading, getSupplierStatus]);

  // Calculate metrics using useMemo at component level (not inside useEffect)
  const metrics = useMemo(() => {
    if (!supplierInfo || supplierEvents.length === 0) {
      return {
        totalPedidos: 0,
        receitaTotal: 0,
        valorMedio: 0,
        proximosEventos: [],
        pedidosRecentes: []
      };
    }

    const receitaTotal = supplierEvents.reduce((total: number, event: any) => {
      return total + (Number(event.calculated_revenue) || 0);
    }, 0);
    
    const totalPedidos = supplierEvents.length;
    const valorMedio = totalPedidos > 0 ? receitaTotal / totalPedidos : 0;

    // Filtrar próximos eventos (próximos 16 dias) ordenados por data
    const now = new Date();
    const next16Days = new Date(now.getTime() + 16 * 24 * 60 * 60 * 1000);
    const proximosEventos = supplierEvents
      .filter(event => {
        const eventDate = new Date(event.event_date);
        return eventDate > now && eventDate <= next16Days;
      })
      .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
      .map(event => ({
        id: event.event_id,
        event_code: event.event_code,
        event_date: event.event_date,
        guest_count: event.guest_count,
        selected_suppliers: event.selected_suppliers,
        party_name: event.party_name || 'Evento',
        created_at: event.created_at,
        total_value: Number(event.calculated_revenue) || 0,
        payment_method: event.payment_method || '',
        status: getSupplierStatus(event, supplierInfo.id),
        user_full_name: event.client_full_name || 'Cliente não informado'
      }));

    // Filtrar pedidos recentes (últimos 7 dias)
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const pedidosRecentes = supplierEvents
      .filter(event => {
        const createdDate = new Date(event.created_at);
        return createdDate >= last7Days;
      })
      .map(event => ({
        id: event.event_id,
        event_code: event.event_code,
        event_date: event.event_date,
        guest_count: event.guest_count,
        selected_suppliers: event.selected_suppliers,
        party_name: event.party_name || 'Evento',
        created_at: event.created_at,
        total_value: Number(event.calculated_revenue) || 0,
        payment_method: event.payment_method || '',
        status: getSupplierStatus(event, supplierInfo.id),
        user_full_name: event.client_full_name || 'Cliente não informado'
      }));

    return {
      totalPedidos,
      receitaTotal,
      valorMedio,
      proximosEventos,
      pedidosRecentes
    };
  }, [supplierEvents, supplierInfo, getSupplierStatus]);

  // Memoize return object to prevent unnecessary re-renders
  const returnValue = useMemo(() => ({
    supplierInfo,
    metrics,
    isLoading: authLoading || isLoading,
    error,
    isAuthenticated: !!user && isSupplier && isApproved
  }), [supplierInfo, metrics, authLoading, isLoading, error, user, isSupplier, isApproved]);

  return returnValue;
};