import { Event } from "@/services/eventService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, MapPin, Users, MessageSquare, Calendar, CalendarClock, Edit } from "lucide-react";
import { getCategoryName } from "@/components/event-simulator/utils/formatters";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import EditAddressModal from "./EditAddressModal";
import EditHoursModal from "./EditHoursModal";
import EditGuestsModal from "./EditGuestsModal";
import ChangeQuantityModal from "./ChangeQuantityModal";
import { ChatModal } from "./ChatModal";
import { useMessageNotifications } from "@/hooks/useMessageNotifications";
import AnimatedMessageBadge from "@/components/ui/animated-message-badge";
import { formatDateForDisplay, calculateDeliveryDate, needsEarlyDelivery, isWithinFiveDays } from "@/utils/dateUtils";

interface EventScheduleSectionProps {
  event: Event;
  onChatClick?: (supplier: any) => void;
}

interface SupplierDelivery {
  supplier_id: string;
  supplier_name: string;
  supplier_logo?: string;
  category: string;
  start_time: string;
  end_time: string;
  menu_items?: any[];
  delivery_address: string;
  status: 'programado' | 'a_caminho' | 'entregue' | 'aguardando_pagamento' | 'cancelado' | 'finalizado' | 'reprogramado' | 'em_preparacao';
  order_number?: string;
  date_delivery?: string; // Data de entrega específica
}

const EventScheduleSection = ({
  event,
  onChatClick
}: EventScheduleSectionProps) => {
  const [currentEvent, setCurrentEvent] = useState(event);
  const [chatModal, setChatModal] = useState<{
    isOpen: boolean;
    supplierId: string;
    supplierName: string;
    supplierLogo?: string;
  }>({
    isOpen: false,
    supplierId: '',
    supplierName: '',
    supplierLogo: ''
  });
  const [editAddressModal, setEditAddressModal] = useState<{
    isOpen: boolean;
    supplierId: string;
    category: string;
    currentAddress: string;
  }>({
    isOpen: false,
    supplierId: '',
    category: '',
    currentAddress: ''
  });
  const [editHoursModal, setEditHoursModal] = useState<{
    isOpen: boolean;
    supplierId: string;
    currentHours: number;
  }>({
    isOpen: false,
    supplierId: '',
    currentHours: 0
  });
  const [editGuestsModal, setEditGuestsModal] = useState<{
    isOpen: boolean;
  }>({
    isOpen: false
  });
  const [changeQuantityModal, setChangeQuantityModal] = useState<{
    isOpen: boolean;
    changeType: 'guests' | 'hours';
    supplierId: string;
    supplierName: string;
    currentValue: number;
  }>({
    isOpen: false,
    changeType: 'guests',
    supplierId: '',
    supplierName: '',
    currentValue: 0
  });
  const [supplierProducts, setSupplierProducts] = useState<{
    [key: string]: any;
  }>({});

  // Parse delivery_supplier data
  const suppliers: SupplierDelivery[] = currentEvent.delivery_supplier ? Array.isArray(currentEvent.delivery_supplier) ? currentEvent.delivery_supplier as SupplierDelivery[] : [] : [];

  // Fetch supplier products data
  useEffect(() => {
    const fetchSupplierProducts = async () => {
      if (suppliers.length === 0) return;
      const supplierIds = suppliers.map(s => s.supplier_id);
      const {
        data
      } = await supabase.from('suppliers_product').select('*').in('supplier_id', supplierIds);
      if (data) {
        const productsMap = data.reduce((acc, product) => {
          acc[product.supplier_id] = product;
          return acc;
        }, {});
        setSupplierProducts(productsMap);
      }
    };
    fetchSupplierProducts();
  }, [suppliers]);

  const formatTime = (time: string) => {
    if (!time) return '--:--';
    // Se já está no formato HH:MM, retorna como está
    if (time.includes(':') && time.length <= 5) return time;

    // Caso contrário, tenta formatar
    try {
      const date = new Date(time);
      return date.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return time;
    }
  };

  const formatAddress = (address: any, event: Event) => {
    // Se o endereço é uma string, retorna ela
    if (typeof address === 'string') {
      return address;
    }

    // Se o endereço é um objeto, extrai os campos
    if (typeof address === 'object' && address !== null) {
      const parts = [address.address_location || address.street, address.address_number || address.number, address.address_complement || address.complement, address.address_city || address.city, address.address_state || address.state].filter(Boolean);
      if (parts.length > 0) {
        return parts.join(', ');
      }
    }

    // Fallback para o endereço do evento
    return [event.address_location, event.address_number, event.address_complement, event.address_city, event.address_state].filter(Boolean).join(', ') || 'Endereço não informado';
  };

  const calculateContractedHours = (startTime: string, endTime: string) => {
    if (!startTime || !endTime) return 'N/A';
    try {
      // Se são apenas horários (HH:MM)
      if (startTime.includes(':') && endTime.includes(':') && startTime.length <= 5 && endTime.length <= 5) {
        const [startHour, startMin] = startTime.split(':').map(Number);
        const [endHour, endMin] = endTime.split(':').map(Number);
        const startMinutes = startHour * 60 + startMin;
        const endMinutes = endHour * 60 + endMin;
        const diffMinutes = endMinutes - startMinutes;
        const hours = Math.floor(diffMinutes / 60);
        const minutes = diffMinutes % 60;
        if (minutes === 0) return `${hours}h`;
        return `${hours}h ${minutes}min`;
      }

      // Caso sejam datas completas
      const start = new Date(startTime);
      const end = new Date(endTime);
      const diffHours = Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60);
      if (diffHours < 1) {
        const minutes = Math.round(diffHours * 60);
        return `${minutes}min`;
      }
      const hours = Math.floor(diffHours);
      const minutes = Math.round((diffHours - hours) * 60);
      if (minutes === 0) return `${hours}h`;
      return `${hours}h ${minutes}min`;
    } catch {
      return 'N/A';
    }
  };

  const formatDate = (dateString: string) => {
    return formatDateForDisplay(dateString);
  };

  // Get the correct delivery date for a supplier
  const getSupplierDeliveryDate = (supplier: SupplierDelivery): string => {
    // If supplier has a specific delivery date, use it
    if (supplier.date_delivery) {
      return formatDate(supplier.date_delivery);
    }
    
    // For decoration and disposable suppliers, calculate 2 business days before event
    if (needsEarlyDelivery(supplier.category)) {
      const deliveryDate = calculateDeliveryDate(currentEvent.event_date);
      return formatDate(deliveryDate);
    }
    
    // For other categories, use event date
    return formatDate(currentEvent.event_date);
  };

  const normalizeStatus = (status: string) => {
    return status.toLowerCase().replace(/\s+/g, '_');
  };

  const getStatusBadge = (status: string) => {
    const normalizedStatus = normalizeStatus(status);
    const statusConfig = {
      'programado': {
        variant: 'default',
        className: 'bg-green-100 text-green-700 border-green-300',
        label: 'Programado'
      },
      'a_caminho': {
        variant: 'secondary',
        className: 'bg-yellow-100 text-yellow-700 border-yellow-300',
        label: 'A caminho'
      },
      'entregue': {
        variant: 'default',
        className: 'bg-blue-100 text-blue-700 border-blue-300',
        label: 'Entregue'
      },
      'aguardando_pagamento': {
        variant: 'destructive',
        className: 'bg-red-100 text-red-700 border-red-300',
        label: 'Aguardando Pagamento'
      },
      'cancelado': {
        variant: 'destructive',
        className: 'bg-red-100 text-red-700 border-red-300',
        label: 'Cancelado'
      },
      'finalizado': {
        variant: 'default',
        className: 'bg-green-100 text-green-700 border-green-300',
        label: 'Finalizado'
      },
      'reprogramado': {
        variant: 'secondary',
        className: 'bg-orange-100 text-orange-700 border-orange-300',
        label: 'Reprogramado'
      },
      'em_preparacao': {
        variant: 'secondary',
        className: 'bg-blue-100 text-blue-700 border-blue-300',
        label: 'Em Preparação'
      }
    };
    const config = statusConfig[normalizedStatus as keyof typeof statusConfig] || statusConfig.programado;
    return <Badge variant={config.variant as any} className={config.className}>
        {config.label}
      </Badge>;
  };

  const getSupplierDisplayInfo = (supplier: SupplierDelivery) => {
    let subtitle = '';
    if (supplier.category === 'salgados' && supplier.menu_items?.length > 0) {
      subtitle = supplier.menu_items[0].name;
    } else if (supplier.category === 'doces') {
      subtitle = 'Doces e Bolos';
    } else if (supplier.category === 'decoracao_descartaveis') {
      subtitle = 'Decoração e Descartáveis';
    } else {
      subtitle = getCategoryName(supplier.category);
    }
    return {
      title: supplier.supplier_name,
      subtitle: subtitle
    };
  };

  const getTimeDisplay = (supplier: SupplierDelivery) => {
    const isNaha = supplier.supplier_id === '97a409be-47a3-42cc-a825-b4106523f13a';
    if (supplier.category === 'salgados') {
      if (isNaha) {
        return formatTime(supplier.start_time);
      }
      return `${formatTime(supplier.start_time)} - ${formatTime(supplier.end_time)}`;
    }
    if (supplier.category === 'doces') {
      return formatTime(supplier.start_time);
    }
    if (supplier.category === 'decoracao_descartaveis') {
      return formatTime(supplier.end_time);
    }
    return `${formatTime(supplier.start_time)} - ${formatTime(supplier.end_time)}`;
  };

  const getHoursDisplay = (supplier: SupplierDelivery) => {
    const isNaha = supplier.supplier_id === '97a409be-47a3-42cc-a825-b4106523f13a';
    if (supplier.category === 'salgados' && !isNaha) {
      const product = supplierProducts[supplier.supplier_id];
      return product?.event_hour_time ? `${product.event_hour_time}h` : '-';
    }
    return '-';
  };

  const getMenuDisplay = (supplier: SupplierDelivery) => {
    if (supplier.menu_items && supplier.menu_items.length > 0) {
      return supplier.menu_items.map(item => item.name).join(', ');
    }
    return 'Cardápio não informado';
  };

  const getGuestsDisplay = (supplier: SupplierDelivery) => {
    if (supplier.category === 'salgados') {
      return `${currentEvent.guest_count} convidados`;
    }
    return '-';
  };

  const canEditHours = (supplier: SupplierDelivery) => {
    const isNaha = supplier.supplier_id === '97a409be-47a3-42cc-a825-b4106523f13a';
    const disabledStatuses = ['a caminho', 'entregue', 'finalizado', 'cancelado'];
    const hasRestrictiveStatus = disabledStatuses.includes(supplier.status.toLowerCase());
    const isWithinFiveDaysLimit = isWithinFiveDays(currentEvent.event_date);
    return supplier.category === 'salgados' && !isNaha && !hasRestrictiveStatus && !isWithinFiveDaysLimit;
  };

  const canEditAddress = (supplier: SupplierDelivery) => {
    const disabledStatuses = ['a caminho', 'entregue', 'finalizado', 'cancelado'];
    const hasRestrictiveStatus = disabledStatuses.includes(supplier.status.toLowerCase());
    const isWithinFiveDaysLimit = isWithinFiveDays(currentEvent.event_date);
    return !hasRestrictiveStatus && !isWithinFiveDaysLimit;
  };

  const canEditGuests = (supplier: SupplierDelivery) => {
    const disabledStatuses = ['a caminho', 'entregue', 'finalizado', 'cancelado'];
    const hasRestrictiveStatus = disabledStatuses.includes(supplier.status.toLowerCase());
    const isWithinFiveDaysLimit = isWithinFiveDays(currentEvent.event_date);
    return supplier.category === 'salgados' && !hasRestrictiveStatus && !isWithinFiveDaysLimit;
  };

  const handleChatClick = (supplier: SupplierDelivery) => {
    setChatModal({
      isOpen: true,
      supplierId: supplier.supplier_id,
      supplierName: supplier.supplier_name,
      supplierLogo: supplier.supplier_logo
    });
  };

  const handleEditAddress = (supplier: SupplierDelivery) => {
    setEditAddressModal({
      isOpen: true,
      supplierId: supplier.supplier_id,
      category: supplier.category,
      currentAddress: formatAddress(supplier.delivery_address, currentEvent)
    });
  };

  const handleEditHours = (supplier: SupplierDelivery) => {
    const product = supplierProducts[supplier.supplier_id];
    setEditHoursModal({
      isOpen: true,
      supplierId: supplier.supplier_id,
      currentHours: product?.event_hour_time || 0
    });
  };

  const handleEditGuests = (supplier: SupplierDelivery) => {
    setChangeQuantityModal({
      isOpen: true,
      changeType: 'guests',
      supplierId: supplier.supplier_id,
      supplierName: supplier.supplier_name,
      currentValue: currentEvent.guest_count
    });
  };

  const handleEditHoursQuantity = (supplier: SupplierDelivery) => {
    const product = supplierProducts[supplier.supplier_id];
    setChangeQuantityModal({
      isOpen: true,
      changeType: 'hours',
      supplierId: supplier.supplier_id,
      supplierName: supplier.supplier_name,
      currentValue: product?.event_hour_time || 4
    });
  };

  const handleAddressUpdate = (newAddress: string) => {
    // Update local state - cast to Json for type compatibility
    const updatedSuppliers = suppliers.map(supplier => supplier.supplier_id === editAddressModal.supplierId ? {
      ...supplier,
      delivery_address: newAddress
    } : supplier);
    setCurrentEvent({
      ...currentEvent,
      delivery_supplier: updatedSuppliers as any
    });
  };

  const handleGuestsUpdate = (newGuests: number) => {
    setCurrentEvent({
      ...currentEvent,
      guest_count: newGuests
    });
  };

  // Component para renderizar botão de chat com badge
  const ChatButtonWithBadge = ({ supplier, className, children }: { 
    supplier: SupplierDelivery; 
    className?: string; 
    children: React.ReactNode;
  }) => {
    const { unreadCount, hasUnreadMessages } = useMessageNotifications(currentEvent.id, supplier.supplier_id);
    
    return (
      <div className="relative">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => handleChatClick(supplier)} 
          className={className}
        >
          {children}
        </Button>
        <AnimatedMessageBadge 
          count={unreadCount}
          show={hasUnreadMessages}
          pulse={true}
          size="sm"
        />
      </div>
    );
  };

  if (suppliers.length === 0) {
    return null; // Don't render if no suppliers
  }

  return (
    <section style={{
      animationDelay: '0.3s'
    }} className="animate-fade-in py-0 my-px">
      <div className="flex items-center gap-2 mb-6">
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-primary" />
            Programação e Atendimento
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Desktop Table */}
          <div className="hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed">
                <colgroup>
                  <col className="w-[20%]" />
                  <col className="w-[12%]" />
                  <col className="w-[12%]" />
                  <col className="w-[10%]" />
                  <col className="w-[12%]" />
                  <col className="w-[20%]" />
                  <col className="w-[8%]" />
                  <col className="w-[6%]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-border text-sm text-muted-foreground">
                    <th className="text-left py-3 px-4">Fornecedor</th>
                    <th className="text-left py-3 px-4">Data Entrega</th>
                    <th className="text-left py-3 px-4">Horário</th>
                    <th className="text-left py-3 px-4">Hrs. Contratadas</th>
                    <th className="text-left py-3 px-4">Menu para</th>
                    <th className="text-left py-3 px-4">Endereço</th>
                    <th className="text-left py-3 px-4">Status</th>
                    <th className="text-left py-3 px-4">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((supplier, index) => {
                    const displayInfo = getSupplierDisplayInfo(supplier);
                    return (
                      <tr key={`${supplier.supplier_id}-${index}`} className="border-b border-border hover:bg-muted/50 transition-colors">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="w-10 h-10 flex-shrink-0">
                              <AvatarImage src={supplier.supplier_logo} alt={supplier.supplier_name} />
                              <AvatarFallback>
                                {supplier.supplier_name?.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm truncate">{displayInfo.title}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {displayInfo.subtitle}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm">
                          {getSupplierDeliveryDate(supplier)}
                        </td>
                        <td className="py-4 px-4 text-sm">
                          {getTimeDisplay(supplier)}
                        </td>
                        <td className="py-4 px-4 text-sm">
                          <div className="flex items-center gap-2">
                            <span>{getHoursDisplay(supplier)}</span>
                            {canEditHours(supplier) && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => handleEditHoursQuantity(supplier)}
                                className="h-6 w-6 p-0"
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="truncate">{getGuestsDisplay(supplier)}</span>
                            {canEditGuests(supplier) && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => handleEditGuests(supplier)}
                                className="h-6 w-6 p-0 flex-shrink-0"
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm">
                          <div className="flex items-start gap-2">
                            <span className="truncate text-xs" title={formatAddress(supplier.delivery_address, currentEvent)}>
                              {formatAddress(supplier.delivery_address, currentEvent)}
                            </span>
                            {canEditAddress(supplier) && (
                              <Button variant="ghost" size="sm" onClick={() => handleEditAddress(supplier)} className="h-6 w-6 p-0 flex-shrink-0">
                                <Edit className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </td>
                        <td className="px-0 py-0 my-0 mx-0">
                          {getStatusBadge(supplier.status)}
                        </td>
                        <td className="py-4 px-4">
                          <ChatButtonWithBadge 
                            supplier={supplier}
                            className="flex items-center gap-1 w-full justify-center px-[24px]"
                          >
                            <MessageSquare className="h-4 w-4" />
                          </ChatButtonWithBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden space-y-4">
            {suppliers.map((supplier, index) => {
              const displayInfo = getSupplierDisplayInfo(supplier);
              return (
                <Card key={`${supplier.supplier_id}-${index}`} className="border border-border">
                  <CardContent className="p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <Avatar className="w-10 h-10 flex-shrink-0">
                          <AvatarImage src={supplier.supplier_logo} alt={supplier.supplier_name} />
                          <AvatarFallback>
                            {supplier.supplier_name?.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm truncate">{displayInfo.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {displayInfo.subtitle}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(supplier.status)}
                    </div>

                     {/* Details Grid */}
                     <div className="grid grid-cols-2 gap-3 text-sm">
                       <div>
                         <span className="text-muted-foreground">Data Entrega:</span>
                         <div className="font-medium">{getSupplierDeliveryDate(supplier)}</div>
                       </div>
                       <div>
                         <span className="text-muted-foreground">Horário:</span>
                         <div className="font-medium">{getTimeDisplay(supplier)}</div>
                       </div>
                       <div>
                         <span className="text-muted-foreground">Hrs. Contratadas:</span>
                         <div className="flex items-center gap-2">
                           <span className="font-medium">{getHoursDisplay(supplier)}</span>
                           {canEditHours(supplier) && (
                             <Button 
                               variant="ghost" 
                               size="sm" 
                               onClick={() => handleEditHoursQuantity(supplier)}
                               className="h-6 w-6 p-0"
                             >
                               <Edit className="h-3 w-3" />
                             </Button>
                           )}
                         </div>
                       </div>
                       <div>
                         <span className="text-muted-foreground">Convidados:</span>
                         <div className="flex items-center gap-2">
                           <span className="font-medium">{getGuestsDisplay(supplier)}</span>
                           {canEditGuests(supplier) && (
                             <Button 
                               variant="ghost" 
                               size="sm" 
                               onClick={() => handleEditGuests(supplier)}
                               className="h-6 w-6 p-0"
                             >
                               <Edit className="h-3 w-3" />
                             </Button>
                           )}
                         </div>
                       </div>
                     </div>

                     {/* Address */}
                     <div className="text-sm">
                       <span className="text-muted-foreground">Endereço:</span>
                       <div className="flex items-start gap-2 mt-1">
                         <span className="font-medium text-xs flex-1" title={formatAddress(supplier.delivery_address, currentEvent)}>
                           {formatAddress(supplier.delivery_address, currentEvent)}
                         </span>
                         {canEditAddress(supplier) && (
                           <Button 
                             variant="ghost" 
                             size="sm" 
                             onClick={() => handleEditAddress(supplier)} 
                             className="h-6 w-6 p-0 flex-shrink-0"
                           >
                             <Edit className="h-3 w-3" />
                           </Button>
                         )}
                       </div>
                     </div>
                    <div className="pt-2 border-t border-border">
                      <ChatButtonWithBadge 
                        supplier={supplier}
                        className="w-full flex items-center gap-2"
                      >
                        <MessageSquare className="h-4 w-4 px-0 mx-[20px]" />
                        Conversar com fornecedor
                      </ChatButtonWithBadge>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Chat Modal */}
      <ChatModal
        isOpen={chatModal.isOpen}
        onClose={() => setChatModal(prev => ({ ...prev, isOpen: false }))}
        eventId={currentEvent.id}
        supplierId={chatModal.supplierId}
        supplierName={chatModal.supplierName}
        supplierLogo={chatModal.supplierLogo}
      />

      {/* Existing Modals */}
      <EditAddressModal 
        isOpen={editAddressModal.isOpen} 
        onClose={() => setEditAddressModal(prev => ({ ...prev, isOpen: false }))} 
        currentAddress={editAddressModal.currentAddress} 
        eventId={currentEvent.id} 
        supplierId={editAddressModal.supplierId} 
        supplierCategory={editAddressModal.category} 
        onAddressUpdate={handleAddressUpdate} 
      />

      <EditHoursModal 
        isOpen={editHoursModal.isOpen} 
        onClose={() => setEditHoursModal(prev => ({ ...prev, isOpen: false }))} 
        currentHours={editHoursModal.currentHours} 
        eventId={currentEvent.id} 
        supplierId={editHoursModal.supplierId} 
        onHoursUpdate={() => {}} 
      />

      <EditGuestsModal 
        isOpen={editGuestsModal.isOpen} 
        onClose={() => setEditGuestsModal(prev => ({ ...prev, isOpen: false }))} 
        currentGuests={currentEvent.guest_count} 
        eventId={currentEvent.id} 
        onGuestsUpdate={handleGuestsUpdate} 
      />

      <ChangeQuantityModal
        isOpen={changeQuantityModal.isOpen}
        onClose={() => setChangeQuantityModal(prev => ({ ...prev, isOpen: false }))}
        changeType={changeQuantityModal.changeType}
        currentValue={changeQuantityModal.currentValue}
        supplierName={changeQuantityModal.supplierName}
        eventId={currentEvent.id}
        supplierId={changeQuantityModal.supplierId}
        onConfirm={(newValue) => {
          console.log('EventScheduleSection: Change confirmed for:', newValue);
        }}
      />
    </section>
  );
};

export default EventScheduleSection;
