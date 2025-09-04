
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { CalendarIcon, DollarSign, Package, Users, Edit2, AlertTriangle, MessageCircle, Check, X, Reply, Camera } from "lucide-react";
import { formatCurrency } from "@/components/event-simulator/utils/formatters";
import { toast } from "sonner";
import { useMessageNotifications } from "@/hooks/useMessageNotifications";
import { useConversations } from "@/hooks/useConversations";
import AnimatedMessageBadge from "@/components/ui/animated-message-badge";
import StatusBadge from "./StatusBadge";

interface SupplierMetrics {
  totalPedidos: number;
  receitaTotal: number;
  valorMedio: number;
  proximosEventos: any[];
  pedidosRecentes: any[];
}

interface WelcomeBannerProps {
  supplierName: string;
  profileImage: string;
  supplierEmail: string;
  supplierId: string;
  metrics: SupplierMetrics;
  onEventClick?: (eventId: string) => void;
  onChatClick?: (conversationId: string) => void;
}

export const WelcomeBanner = ({ 
  supplierName, 
  profileImage, 
  supplierEmail,
  supplierId,
  metrics,
  onEventClick,
  onChatClick
}: WelcomeBannerProps) => {
  const navigate = useNavigate();
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(supplierName);
  const [currentProfileImage, setCurrentProfileImage] = useState(profileImage);

  // Get real unread message data
  const { unreadCount, hasUnreadMessages } = useMessageNotifications(undefined, supplierId);
  const { conversations, loading: conversationsLoading } = useConversations(undefined, supplierId);

  // Filter conversations with unread messages for the supplier
  const unreadConversations = conversations.filter(conv => conv.supplier_unread_count > 0);

  const handleStatusUpdate = (orderId: string, newStatus: string) => {
    // In a real app, this would update the backend
    console.log(`Updating order ${orderId} to status ${newStatus}`);
    
    const statusTexts = {
      'pending': 'Pendente',
      'confirmed': 'Confirmado',
      'in_progress': 'Em Andamento',
      'completed': 'Finalizado',
      'cancelled': 'Cancelado',
      'delayed': 'Atrasado',
      'extended': 'Prorrogado'
    };
    
    toast.success(`Status atualizado para: ${statusTexts[newStatus] || newStatus}`);
    setEditingOrderId(null);
  };

  const handleAlertAction = (orderId: string, action: 'approve' | 'reject') => {
    const actionTexts = {
      'approve': 'aprovada',
      'reject': 'rejeitada'
    };
    
    toast.success(`Alteração ${actionTexts[action]} para o pedido ${orderId}`);
  };

  const handleReplyMessage = (conversationId: string) => {
    if (onChatClick) {
      onChatClick(conversationId);
    }
  };

  const handleNameSave = () => {
    // In a real app, this would update the backend
    console.log(`Updating supplier name to: ${tempName}`);
    toast.success("Nome da loja atualizado com sucesso!");
    setIsEditingName(false);
  };

  const handleNameCancel = () => {
    setTempName(supplierName);
    setIsEditingName(false);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setCurrentProfileImage(result);
        // In a real app, this would upload to the backend
        console.log("Updating profile image");
        toast.success("Foto atualizada com sucesso!");
      };
      reader.readAsDataURL(file);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      // Extrair apenas a parte da data sem considerar timezone
      const dateOnly = dateString.split('T')[0]; // "2025-08-30"
      const [year, month, day] = dateOnly.split('-');
      return `${day}/${month}/${year}`;
    } catch (e) {
      return dateString;
    }
  };

  // Function to extract supplier menu name from selected_suppliers JSON
  const getSupplierMenuName = (selectedSuppliers: any, supplierId: string): string => {
    if (!selectedSuppliers) return 'Menu não informado';
    
    try {
      console.log('Buscando menu para supplier:', supplierId);
      console.log('Selected suppliers:', selectedSuppliers);
      
      for (const category in selectedSuppliers) {
        const categoryItems = selectedSuppliers[category];
        console.log(`Verificando categoria ${category}:`, categoryItems);
        
        if (Array.isArray(categoryItems)) {
          for (const item of categoryItems) {
            console.log('Verificando item:', item);
            
            // Para estrutura otimizada: verificar se é supplier direto
            if (item.items && Array.isArray(item.items) && item.id === supplierId) {
              console.log('Encontrado supplier na estrutura otimizada:', item.items[0]?.name);
              return item.items[0]?.name || item.name || 'Menu personalizado';
            }
            
            // Para estrutura legacy: verificar múltiplos campos possíveis
            const isSupplierMatch = (
              item.supplier_id === supplierId || 
              (item.suppliers && (item.suppliers.id === supplierId || item.suppliers.name === supplierId)) ||
              (item.supplier && (item.supplier.id === supplierId || item.supplier.name === supplierId)) ||
              item.id === supplierId
            );
            
            if (isSupplierMatch) {
              console.log('Encontrado supplier na estrutura legacy:', item);
              // Tentar diferentes campos para o nome do menu
              const menuName = item.name || item.menu_name || item.description || item.additional_item;
              console.log('Nome do menu encontrado:', menuName);
              return menuName || 'Menu personalizado';
            }
          }
        }
      }
    } catch (error) {
      console.error('Erro ao extrair nome do menu:', error);
    }
    
    return 'Menu não informado';
  };

  const handleEventClick = (eventId: string) => {
    if (onEventClick) {
      onEventClick(eventId);
    }
  };

  const { totalPedidos, receitaTotal, valorMedio, proximosEventos, pedidosRecentes } = metrics;

  // Mock data for alerts - changes made by clients
  const alerts = [
    {
      id: "alert-1",
      orderId: "PED-001",
      clientName: "Maria Silva",
      type: "date_change",
      message: "Solicitou adiamento do evento para 25/12/2024",
      timestamp: "2024-01-15T10:30:00",
      status: "pending"
    },
    {
      id: "alert-2", 
      orderId: "PED-003",
      clientName: "João Santos",
      type: "guest_increase",
      message: "Aumentou número de convidados de 50 para 70",
      timestamp: "2024-01-15T09:15:00",
      status: "pending"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Avatar className="h-16 w-16">
                <AvatarImage src={currentProfileImage} alt={tempName} />
                <AvatarFallback>{tempName.charAt(0)}</AvatarFallback>
              </Avatar>
              <label htmlFor="profile-image" className="absolute -bottom-1 -right-1 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-1 cursor-pointer">
                <Camera className="h-3 w-3" />
                <input
                  id="profile-image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      className="text-2xl font-bold h-auto py-1"
                      autoFocus
                    />
                    <Button size="sm" onClick={handleNameSave}>
                      <Check className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleNameCancel}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-2xl">Bem-vindo, {tempName}!</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => setIsEditingName(true)}
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
              <p className="text-gray-600">Gerencie seus pedidos e acompanhe seu desempenho</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Pedidos</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPedidos}</div>
            <p className="text-xs text-muted-foreground">total de eventos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(receitaTotal.toString())}</div>
            <p className="text-xs text-muted-foreground">receita total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Médio</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(valorMedio.toString())}</div>
            <p className="text-xs text-muted-foreground">valor médio</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Próximos Eventos</CardTitle>
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{proximosEventos.length}</div>
            <p className="text-xs text-muted-foreground">próximos eventos</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders and Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Pedidos Recentes</CardTitle>
            <p className="text-sm text-muted-foreground">Pedidos dos últimos 7 dias</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pedidosRecentes.slice(0, 5).map((event) => (
                <div 
                  key={event.id} 
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg cursor-pointer transition-colors"
                  onClick={() => handleEventClick(event.id)}
                >
                  <div className="flex-1">
                    {event.event_code && (
                      <p className="text-xs text-muted-foreground font-mono mb-1">
                        #{event.event_code}
                      </p>
                    )}
                    <p className="font-medium">{event.party_name}</p>
                    <p className="text-sm text-gray-600">
                      <strong>Cliente:</strong> {event.user_full_name || 'Cliente não informado'}
                    </p>
                    <p className="text-sm text-gray-600">{event.guest_count} convidados</p>
                    <p className="text-sm text-gray-500">{formatDate(event.event_date)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <StatusBadge status={event.status} />
                    </div>
                  </div>
                </div>
              ))}
              {pedidosRecentes.length === 0 && (
                <p className="text-gray-500 text-center py-4">Nenhum pedido recente</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Events */}
        <Card>
          <CardHeader>
            <CardTitle>Próximos Eventos</CardTitle>
            <p className="text-sm text-muted-foreground">Pedidos dos próximos 16 dias</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {proximosEventos.slice(0, 5).map((event) => (
                <div 
                  key={event.id} 
                  className="flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer transition-colors"
                  onClick={() => handleEventClick(event.id)}
                >
                  <div className="flex-1">
                    {event.event_code && (
                      <p className="text-xs text-muted-foreground font-mono mb-1">
                        #{event.event_code}
                      </p>
                    )}
                    <p className="font-medium">{event.party_name}</p>
                    <p className="text-sm text-gray-600">
                      <strong>Cliente:</strong> {event.user_full_name || 'Cliente não informado'}
                    </p>
                    <p className="text-sm text-gray-600">{event.guest_count} convidados</p>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <CalendarIcon className="h-3 w-3" />
                      {formatDate(event.event_date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={event.status} />
                  </div>
                </div>
              ))}
              {proximosEventos.length === 0 && (
                <p className="text-gray-500 text-center py-4">Nenhum evento próximo</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts and Messages Row - Moved to bottom */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerts Box */}
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="h-5 w-5" />
              Alertas - Em Desenvolvimento!
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div key={alert.id} className="bg-white rounded-lg p-4 border border-amber-200">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-medium text-gray-900">{alert.clientName}</p>
                      <p className="text-sm text-gray-600">Pedido: {alert.orderId}</p>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(alert.timestamp).toLocaleTimeString('pt-BR', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-3">{alert.message}</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => handleAlertAction(alert.orderId, 'approve')}
                    >
                      <Check className="h-3 w-3 mr-1" />
                      Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-300 text-red-600 hover:bg-red-50"
                      onClick={() => handleAlertAction(alert.orderId, 'reject')}
                    >
                      <X className="h-3 w-3 mr-1" />
                      Rejeitar
                    </Button>
                  </div>
                </div>
              ))}
              {alerts.length === 0 && (
                <p className="text-amber-700 text-center py-4">Nenhum alerta pendente</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Messages Box - Now with real data */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <MessageCircle className="h-5 w-5" />
              Mensagens para você
              {hasUnreadMessages && (
                <AnimatedMessageBadge 
                  count={unreadCount} 
                  show={hasUnreadMessages} 
                  size="sm"
                />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {conversationsLoading ? (
                <p className="text-blue-700 text-center py-4">Carregando mensagens...</p>
              ) : unreadConversations.length > 0 ? (
                unreadConversations.slice(0, 3).map((conversation) => (
                  <div key={conversation.id} className="bg-white rounded-lg p-4 border border-blue-200">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900">{conversation.client_name || 'Cliente'}</p>
                        {conversation.supplier_unread_count > 0 && (
                          <AnimatedMessageBadge 
                            count={conversation.supplier_unread_count} 
                            show={true} 
                            size="sm"
                          />
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {conversation.last_message_at 
                          ? new Date(conversation.last_message_at).toLocaleTimeString('pt-BR', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })
                          : 'Agora'
                        }
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-1">Evento: {conversation.event_code}</p>
                    <p className="text-sm text-gray-700 mb-3">Nova mensagem do cliente</p>
                    <Button
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                      onClick={() => handleReplyMessage(conversation.id)}
                    >
                      <Reply className="h-3 w-3 mr-1" />
                      Responder
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-blue-700 text-center py-4">Nenhuma mensagem nova</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
