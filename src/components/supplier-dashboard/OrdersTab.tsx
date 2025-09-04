import React, { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/components/event-simulator/utils/formatters";
import { CalendarIcon, FileTextIcon, MapPin, Search, Clock, Edit2, Check, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import EmptyContent from "./EmptyContent";
import StatusBadge from "./StatusBadge";

export const OrdersTab = ({ orders, supplierEmail }) => {
  const [currentOrder, setCurrentOrder] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingStatusOrderId, setEditingStatusOrderId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [additionalTime, setAdditionalTime] = useState(0);
  
  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('pt-BR').format(date);
    } catch (e) {
      return dateString;
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    return timeString;
  };
  
  const openDetails = (order) => {
    setCurrentOrder(order);
    setSelectedStatus(order.status);
    setAdditionalTime(order.additional_time || 0);
    setIsDetailsOpen(true);
  };
  
  const updateOrderStatus = (orderId: string, newStatus: string) => {
    // In a real app, this would update the backend
    console.log(`Updating order ${orderId} to status ${newStatus}`);
    
    const statusTexts = {
      'pending': 'Pendente',
      'programado': 'Programado',
      'in_progress': 'Em Andamento',
      'completed': 'Finalizado',
      'cancelled': 'Cancelado',
      'delayed': 'Atrasado',
      'extended': 'Prorrogado'
    };
    
    toast.success(`Status do pedido atualizado para: ${statusTexts[newStatus] || newStatus}`);
    setEditingStatusOrderId(null);
  };

  const updateOrderStatusInDialog = () => {
    if (currentOrder && selectedStatus) {
      const updatedOrder = { 
        ...currentOrder, 
        status: selectedStatus,
        additional_time: selectedStatus === 'extended' ? additionalTime : undefined
      };
      setCurrentOrder(updatedOrder);
      
      const statusTexts = {
        'pending': 'Pendente',
        'programado': 'Programado',
        'in_progress': 'Em Andamento',
        'completed': 'Finalizado',
        'cancelled': 'Cancelado',
        'delayed': 'Atrasado',
        'extended': 'Prorrogado'
      };
      
      toast.success(`Status do pedido atualizado para: ${statusTexts[selectedStatus] || selectedStatus}`);
    }
  };
  
  // Filter orders based on search query
  const filteredOrders = orders?.filter((order) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      order.id.toLowerCase().includes(query) ||
      (order.event_name || order.eventName || "").toLowerCase().includes(query) ||
      (order.client_name || order.clientName || "").toLowerCase().includes(query)
    );
  });

  // Sort orders by event date (closest first)
  const sortedOrders = filteredOrders?.sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return dateA.getTime() - dateB.getTime();
  });
  
  // If there are no orders, show empty state
  if (!orders || orders.length === 0) {
    return (
      <EmptyContent 
        message="Nenhum pedido disponível no momento." 
        icon={<FileTextIcon />} 
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Buscar pedido..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>
      
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[10%]">Pedido</TableHead>
            <TableHead className="w-[20%]">Evento / Cliente</TableHead>
            <TableHead className="w-[15%]">Data</TableHead>
            <TableHead className="w-[12%]">Horário</TableHead>
            <TableHead className="w-[12%]">Valor</TableHead>
            <TableHead className="w-[15%]">Cardápio</TableHead>
            <TableHead className="w-[12%]">Status</TableHead>
            <TableHead className="w-[4%] text-center">Detalhes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedOrders.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="font-medium">
                <div className="text-sm">
                  <div className="font-semibold">#{order.id.split('-')[1]}</div>
                </div>
              </TableCell>
              <TableCell>
                <div className="space-y-1">
                  <div className="font-medium text-sm">
                    {order.event_name || order.eventName || "Evento"}
                  </div>
                  <div className="text-xs text-gray-600">
                    {order.client_name || order.clientName || "Cliente"}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1 text-sm">
                  <CalendarIcon className="h-3 w-3 text-gray-400" />
                  {formatDate(order.date)}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-gray-400" />
                  <div className="text-xs">
                    <div>{formatTime(order.time)}</div>
                    {order.end_time && (
                      <div className="text-gray-500">até {formatTime(order.end_time)}</div>
                    )}
                    {order.status === 'extended' && order.additional_time && (
                      <div className="text-orange-600">
                        +{order.additional_time}h
                      </div>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-semibold text-sm">
                {formatCurrency((order.total_value || order.value || 0).toString())}
              </TableCell>
              <TableCell>
                <div className="max-w-[120px]">
                  {order.menu_items && order.menu_items.length > 0 ? (
                    <div className="text-xs">
                      <div className="font-medium truncate">{order.menu_items[0]}</div>
                      {order.menu_items.length > 1 && (
                        <div className="text-gray-500">
                          +{order.menu_items.length - 1} item(s)
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-gray-400 text-xs">-</span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {editingStatusOrderId === order.id ? (
                  <div className="flex items-center gap-1">
                    <Select 
                      value={selectedStatus} 
                      onValueChange={(value) => {
                        setSelectedStatus(value);
                        updateOrderStatus(order.id, value);
                      }}
                    >
                      <SelectTrigger className="w-28 h-8 text-xs">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pendente</SelectItem>
                        <SelectItem value="programado">Programado</SelectItem>
                        <SelectItem value="in_progress">Em Andamento</SelectItem>
                        <SelectItem value="completed">Finalizado</SelectItem>
                        <SelectItem value="cancelled">Cancelado</SelectItem>
                        <SelectItem value="delayed">Atrasado</SelectItem>
                        <SelectItem value="extended">Prorrogado</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => setEditingStatusOrderId(null)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <StatusBadge status={order.status} />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => {
                        setEditingStatusOrderId(order.id);
                        setSelectedStatus(order.status);
                      }}
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </TableCell>
              <TableCell className="text-center">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0 text-blue-600"
                  onClick={() => openDetails(order)}
                >
                  <FileTextIcon className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      {/* Order Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Pedido #{currentOrder?.id.split('-')[1]}
              <StatusBadge status={currentOrder?.status || ''} />
            </DialogTitle>
            <DialogDescription>
              {currentOrder?.event_name || currentOrder?.eventName || "Evento"}
            </DialogDescription>
          </DialogHeader>
          
          {currentOrder && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Status do Pedido</h3>
                <div className="flex items-center gap-2">
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Selecionar status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pendente</SelectItem>
                      <SelectItem value="programado">Programado</SelectItem>
                      <SelectItem value="in_progress">Em Andamento</SelectItem>
                      <SelectItem value="completed">Finalizado</SelectItem>
                      <SelectItem value="cancelled">Cancelado</SelectItem>
                      <SelectItem value="delayed">Atrasado</SelectItem>
                      <SelectItem value="extended">Prorrogado</SelectItem>
                    </SelectContent>
                  </Select>
                  {selectedStatus === 'extended' && (
                    <Input
                      type="number"
                      placeholder="Horas extras"
                      value={additionalTime}
                      onChange={(e) => setAdditionalTime(Number(e.target.value))}
                      className="w-24"
                    />
                  )}
                  <Button size="sm" onClick={updateOrderStatusInDialog}>Salvar</Button>
                </div>
              </div>
              
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Nome do Evento</h3>
                    <p className="font-medium">{currentOrder.event_name || currentOrder.eventName || "Evento"}</p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Cliente</h3>
                    <p>{currentOrder.client_name || currentOrder.clientName || "Cliente"}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Data do Evento</h3>
                    <p>{formatDate(currentOrder.date)}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Horário do Evento</h3>
                    <div>
                      <p>Início: {formatTime(currentOrder.time)}</p>
                      {currentOrder.end_time && (
                        <p>Fim: {formatTime(currentOrder.end_time)}</p>
                      )}
                      {currentOrder.status === 'extended' && currentOrder.additional_time && (
                        <p className="text-orange-600 font-medium">
                          Tempo adicional: +{currentOrder.additional_time} horas
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Número de Convidados</h3>
                    <p>{currentOrder.guests} pessoas</p>
                  </div>

                  {(currentOrder.address || currentOrder.location) && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-500">Endereço da Festa</h3>
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-gray-500 mt-1 flex-shrink-0" />
                        <p>{currentOrder.address || currentOrder.location}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Valor Total Pago</h3>
                    <p className="font-bold text-lg text-green-600">
                      {formatCurrency((currentOrder.total_value || currentOrder.value || 0).toString())}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Método de Pagamento</h3>
                    <p>{currentOrder.payment_method}</p>
                  </div>

                  {currentOrder.contact_phone && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-500">Telefone de Contato</h3>
                      <p>{currentOrder.contact_phone}</p>
                    </div>
                  )}

                  {currentOrder.contact_email && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-500">E-mail de Contato</h3>
                      <p>{currentOrder.contact_email}</p>
                    </div>
                  )}
                </div>
              </div>

              {currentOrder.menu_items && currentOrder.menu_items.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 mb-2">Cardápio Contratado</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <ul className="space-y-1">
                      {currentOrder.menu_items.map((item, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              
              <div>
                <h3 className="text-sm font-semibold text-gray-500">Itens Detalhados</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Qtd.</TableHead>
                      <TableHead className="text-right">Valor Unit.</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(currentOrder.items || []).map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>{item.name || "Item"}</TableCell>
                        <TableCell className="text-right">{item.quantity || 1}</TableCell>
                        <TableCell className="text-right">{formatCurrency((item.price || 0).toString())}</TableCell>
                        <TableCell className="text-right">{formatCurrency(((item.price || 0) * (item.quantity || 1)).toString())}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {currentOrder.notes && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500">Observações</h3>
                  <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                    <p className="text-sm whitespace-pre-line">{currentOrder.notes}</p>
                  </div>
                </div>
              )}
              
              <DialogFooter>
                <Button onClick={() => setIsDetailsOpen(false)}>Fechar</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrdersTab;
