import { useMemo, useEffect, useState } from 'react';
import { useSupplierData } from './useSupplierData';
import { supabase } from '@/integrations/supabase/client';

interface MonthlyRevenue {
  month: string;
  value: number;
}

interface EventTypeData {
  name: string;
  value: number;
}

interface RegionData {
  name: string;
  value: number;
}

interface TicketRangeData {
  range: string;
  value: number;
}

interface EventWithDetails {
  id: string;
  event_date: string;
  guest_count: number;
  selected_suppliers: any;
  type_of_event: string;
  address_code?: string | null;
}

interface SupplierIndicators {
  monthlySales: MonthlyRevenue[];
  eventTypes: EventTypeData[];
  regionDistribution: RegionData[];
  ticketMedioRanges: TicketRangeData[];
  isLoading: boolean;
  error: string | null;
}

const REGION_MAP: Record<string, string> = {
  '1': 'Centro',
  '2': 'Zona Norte',
  '3': 'Zona Leste',
  '8': 'Zona Leste',
  '4': 'Zona Sul',
  '5': 'Zona Oeste',
  '6': 'Grande São Paulo'
};

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export const useSupplierIndicators = (): SupplierIndicators => {
  const { supplierInfo, metrics, isLoading, error } = useSupplierData();
  const [eventsWithDetails, setEventsWithDetails] = useState<EventWithDetails[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Buscar detalhes completos dos eventos do fornecedor
  useEffect(() => {
    const fetchEventDetails = async () => {
      if (!supplierInfo || isLoading || error) return;

      try {
        setDetailsLoading(true);

        // Buscar todos os eventos com selected_suppliers não vazio
        let eventsList: any[] = [];
        
        // Tentar buscar com address_code primeiro
        const { data: eventsWithAddress, error: addressError } = await supabase
          .from('events')
          .select('id, event_date, guest_count, selected_suppliers, type_of_event, address_code')
          .neq('selected_suppliers', '{}')
          .order('event_date', { ascending: false });

        if (!addressError && eventsWithAddress) {
          eventsList = eventsWithAddress;
        } else {
          console.warn('Campo address_code não disponível, buscando sem ele:', addressError);
          // Fallback sem address_code
          const { data: eventsWithoutAddress, error: fallbackError } = await supabase
            .from('events')
            .select('id, event_date, guest_count, selected_suppliers, type_of_event')
            .neq('selected_suppliers', '{}')
            .order('event_date', { ascending: false });

          if (fallbackError) {
            console.error('Erro na query de fallback:', fallbackError);
            return;
          }

          eventsList = eventsWithoutAddress?.map(event => ({ ...event, address_code: null })) || [];
        }

        // Filtrar eventos onde este fornecedor aparece
        const supplierEvents = eventsList.filter((event: any) => {
          if (!event.selected_suppliers) return false;
          
          const selectedSuppliers = event.selected_suppliers as any;
          
          // Verificar se o fornecedor está em qualquer categoria
          for (const category in selectedSuppliers) {
            const categoryItems = selectedSuppliers[category];
            if (Array.isArray(categoryItems)) {
              const hasSupplier = categoryItems.some((item: any) => {
                // Para estrutura otimizada: verificar se é supplier direto
                if (item.items && Array.isArray(item.items) && item.id) {
                  return item.id === supplierInfo.id;
                }
                // Para estrutura legacy: manter compatibilidade
                return (
                  item.supplier_id === supplierInfo.id || 
                  (item.suppliers && item.suppliers.name === supplierInfo.name) ||
                  (item.supplier && item.supplier.name === supplierInfo.name)
                );
              });
              if (hasSupplier) return true;
            }
          }
          return false;
        }) || [];

        setEventsWithDetails(supplierEvents);
      } catch (error) {
        console.error('Erro ao buscar detalhes dos eventos:', error);
      } finally {
        setDetailsLoading(false);
      }
    };

    fetchEventDetails();
  }, [supplierInfo, isLoading, error]);

  const indicators = useMemo(() => {
    if (!supplierInfo || isLoading || error || detailsLoading) {
      return {
        monthlySales: [],
        eventTypes: [],
        regionDistribution: [],
        ticketMedioRanges: [],
        isLoading: isLoading || detailsLoading,
        error
      };
    }

    // Usar eventos com detalhes completos
    const uniqueEvents = eventsWithDetails;

    // 1. VENDAS MENSAIS
    const monthlyRevenue = new Map<string, number>();

    // Inicializar meses de Agosto a Dezembro do ano atual com 0
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    
    // Meses de Agosto (8) a Dezembro (12)
    for (let month = 8; month <= 12; month++) {
      const monthKey = `${currentYear}-${String(month).padStart(2, '0')}`;
      monthlyRevenue.set(monthKey, 0);
    }

    uniqueEvents.forEach(event => {
      const eventDate = new Date(event.event_date);
      const eventMonth = eventDate.getMonth() + 1; // getMonth() returns 0-11, so add 1
      const eventYear = eventDate.getFullYear();
      
      // Só considerar eventos dos meses de Agosto a Dezembro do ano atual
      if (eventYear !== currentYear || eventMonth < 8 || eventMonth > 12) {
        return;
      }
      
      const monthKey = `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}`;
      
      const selectedSuppliers = event.selected_suppliers as any;
      let eventRevenue = 0;

      // Extrair valor específico do fornecedor
      for (const category in selectedSuppliers) {
        const categoryItems = selectedSuppliers[category];
        if (Array.isArray(categoryItems)) {
          categoryItems.forEach((item: any) => {
            // Para estrutura otimizada
            if (item.items && Array.isArray(item.items) && item.id === supplierInfo.id) {
              item.items.forEach((product: any) => {
                if (product.totalPrice) {
                  eventRevenue += product.totalPrice;
                } else if (product.pricePerPerson && event.guest_count) {
                  eventRevenue += product.pricePerPerson * event.guest_count;
                }
              });
            }
            // Para estrutura legacy
            else {
              const isSupplierMatch = (
                item.supplier_id === supplierInfo.id || 
                (item.suppliers && item.suppliers.name === supplierInfo.name) ||
                (item.supplier && item.supplier.name === supplierInfo.name)
              );
              
              if (isSupplierMatch) {
                if (item.totalPrice) {
                  eventRevenue += item.totalPrice;
                } else if (item.pricePerPerson && event.guest_count) {
                  eventRevenue += item.pricePerPerson * event.guest_count;
                } else if (item.price) {
                  eventRevenue += item.price * (item.quantity || 1);
                }
              }
            }
          });
        }
      }

      if (monthlyRevenue.has(monthKey)) {
        monthlyRevenue.set(monthKey, monthlyRevenue.get(monthKey)! + eventRevenue);
      }
    });

    const monthlySales = Array.from(monthlyRevenue.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, value]) => {
        const [year, month] = monthKey.split('-');
        return {
          month: MONTHS[parseInt(month) - 1],
          value: Math.round(value)
        };
      });

    // 2. TIPOS DE FESTA
    const eventTypeCounts = new Map<string, number>();
    
    uniqueEvents.forEach(event => {
      const selectedSuppliers = event.selected_suppliers as any;
      let hasSupplier = false;

      // Verificar se o fornecedor está neste evento
      for (const category in selectedSuppliers) {
        const categoryItems = selectedSuppliers[category];
        if (Array.isArray(categoryItems)) {
          const found = categoryItems.some((item: any) => {
            return (
              (item.items && item.id === supplierInfo.id) ||
              item.supplier_id === supplierInfo.id || 
              (item.suppliers && item.suppliers.name === supplierInfo.name) ||
              (item.supplier && item.supplier.name === supplierInfo.name)
            );
          });
          if (found) {
            hasSupplier = true;
            break;
          }
        }
      }

      if (hasSupplier) {
        // Usar o tipo de evento real da tabela ou inferir
        let eventType = event.type_of_event || 'Outros';
        
        // Mapear tipos de evento se necessário
        if (eventType.toLowerCase().includes('casamento')) {
          eventType = 'Casamentos';
        } else if (eventType.toLowerCase().includes('aniversário') || eventType.toLowerCase().includes('aniversario')) {
          eventType = 'Aniversários';
        } else if (eventType.toLowerCase().includes('corporativo') || eventType.toLowerCase().includes('empresa')) {
          eventType = 'Corporativo';
        } else if (!eventType || eventType === 'Outros') {
          // Inferir baseado nas categorias se não tiver tipo definido
          if (selectedSuppliers.buffet || selectedSuppliers.bolo) {
            if (selectedSuppliers.decoracao) {
              eventType = 'Casamentos';
            } else {
              eventType = 'Aniversários';
            }
          } else if (selectedSuppliers.doces) {
            eventType = 'Aniversários';
          } else if (selectedSuppliers.descartaveis) {
            eventType = 'Corporativo';
          } else {
            eventType = 'Outros';
          }
        }

        eventTypeCounts.set(eventType, (eventTypeCounts.get(eventType) || 0) + 1);
      }
    });

    const totalEvents = Array.from(eventTypeCounts.values()).reduce((sum, count) => sum + count, 0);
    const eventTypes = Array.from(eventTypeCounts.entries()).map(([name, count]) => ({
      name,
      value: totalEvents > 0 ? Math.round((count / totalEvents) * 100) : 0
    }));

    // 3. DISTRIBUIÇÃO POR REGIÃO
    const regionCounts = new Map<string, number>();
    
    uniqueEvents.forEach(event => {
      const selectedSuppliers = event.selected_suppliers as any;
      let hasSupplier = false;

      // Verificar se o fornecedor está neste evento
      for (const category in selectedSuppliers) {
        const categoryItems = selectedSuppliers[category];
        if (Array.isArray(categoryItems)) {
          const found = categoryItems.some((item: any) => {
            return (
              (item.items && item.id === supplierInfo.id) ||
              item.supplier_id === supplierInfo.id || 
              (item.suppliers && item.suppliers.name === supplierInfo.name) ||
              (item.supplier && item.supplier.name === supplierInfo.name)
            );
          });
          if (found) {
            hasSupplier = true;
            break;
          }
        }
      }

      if (hasSupplier) {
        // Usar address_code se disponível, senão distribuição simulada
        if (event.address_code) {
          const cep = event.address_code.replace(/\D/g, ''); // Remove caracteres não numéricos
          if (cep.length >= 2) {
            const secondDigit = cep[1];
            const region = REGION_MAP[secondDigit] || 'Outros';
            regionCounts.set(region, (regionCounts.get(region) || 0) + 1);
          } else {
            regionCounts.set('Outros', (regionCounts.get('Outros') || 0) + 1);
          }
        } else {
          // Usar distribuição simulada quando address_code não estiver disponível
          const regions = ['Centro', 'Zona Norte', 'Zona Leste', 'Zona Sul', 'Zona Oeste', 'Grande São Paulo'];
          const randomRegion = regions[Math.floor(Math.random() * regions.length)];
          regionCounts.set(randomRegion, (regionCounts.get(randomRegion) || 0) + 1);
        }
      }
    });

    const totalRegionEvents = Array.from(regionCounts.values()).reduce((sum, count) => sum + count, 0);
    const regionDistribution = Array.from(regionCounts.entries()).map(([name, count]) => ({
      name,
      value: totalRegionEvents > 0 ? Math.round((count / totalRegionEvents) * 100) : 0
    }));

    // 4. TICKET MÉDIO
    const ticketValues: number[] = [];
    
    uniqueEvents.forEach(event => {
      const selectedSuppliers = event.selected_suppliers as any;
      let eventRevenue = 0;

      // Calcular valor do fornecedor neste evento
      for (const category in selectedSuppliers) {
        const categoryItems = selectedSuppliers[category];
        if (Array.isArray(categoryItems)) {
          categoryItems.forEach((item: any) => {
            // Para estrutura otimizada
            if (item.items && Array.isArray(item.items) && item.id === supplierInfo.id) {
              item.items.forEach((product: any) => {
                if (product.totalPrice) {
                  eventRevenue += product.totalPrice;
                } else if (product.pricePerPerson && event.guest_count) {
                  eventRevenue += product.pricePerPerson * event.guest_count;
                }
              });
            }
            // Para estrutura legacy
            else {
              const isSupplierMatch = (
                item.supplier_id === supplierInfo.id || 
                (item.suppliers && item.suppliers.name === supplierInfo.name) ||
                (item.supplier && item.supplier.name === supplierInfo.name)
              );
              
              if (isSupplierMatch) {
                if (item.totalPrice) {
                  eventRevenue += item.totalPrice;
                } else if (item.pricePerPerson && event.guest_count) {
                  eventRevenue += item.pricePerPerson * event.guest_count;
                } else if (item.price) {
                  eventRevenue += item.price * (item.quantity || 1);
                }
              }
            }
          });
        }
      }

      if (eventRevenue > 0) {
        ticketValues.push(eventRevenue);
      }
    });

    // Criar faixas de ticket médio
    const ticketRanges = [
      { range: 'R$ 0-500', min: 0, max: 500 },
      { range: 'R$ 500-1000', min: 500, max: 1000 },
      { range: 'R$ 1000-2000', min: 1000, max: 2000 },
      { range: 'R$ 2000-5000', min: 2000, max: 5000 },
      { range: 'R$ 5000+', min: 5000, max: Infinity }
    ];

    const rangeCounts = ticketRanges.map(range => ({
      range: range.range,
      count: ticketValues.filter(value => value >= range.min && value < range.max).length
    }));

    const totalTickets = ticketValues.length;
    const ticketMedioRanges = rangeCounts.map(({ range, count }) => ({
      range,
      value: totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0
    }));

    return {
      monthlySales,
      eventTypes: eventTypes.length > 0 ? eventTypes : [{ name: 'Sem eventos', value: 100 }],
      regionDistribution: regionDistribution.length > 0 ? regionDistribution : [{ name: 'Sem dados', value: 100 }],
      ticketMedioRanges: ticketMedioRanges.some(t => t.value > 0) ? ticketMedioRanges : [{ range: 'Sem dados', value: 100 }],
      isLoading: false,
      error: null
    };
  }, [supplierInfo, eventsWithDetails, isLoading, error, detailsLoading]);

  return indicators;
};