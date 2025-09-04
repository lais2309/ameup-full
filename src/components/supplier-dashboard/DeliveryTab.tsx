import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Edit2, FileTextIcon, Search, Clock } from "lucide-react";
import { SupplierDelivery } from "@/components/event-simulator/types/deliveryTypes";
import { formatCurrency } from "@/components/event-simulator/utils/formatters";
import EmptyContent from "./EmptyContent";

interface DeliveryTabProps {
  deliveries: SupplierDelivery[];
}

export const DeliveryTab = ({ deliveries = [] }: DeliveryTabProps) => {
  const [activeDelivery, setActiveDelivery] = useState<SupplierDelivery | null>(null);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  const [statusUpdate, setStatusUpdate] = useState("");
  const [notesUpdate, setNotesUpdate] = useState("");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingStatusDeliveryId, setEditingStatusDeliveryId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [currentDelivery, setCurrentDelivery] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
      case 'pendente':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'programado':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'delivered':
      case 'entregue':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'a_caminho':
      case 'on_route':
      case 'a caminho':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'delayed':
      case 'atrasado':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'canceled':
      case 'cancelled':
      case 'cancelado':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'preparing':
      case 'preparando':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getDisplayableStatus = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
      case 'pendente':
        return 'Pendente';
      case 'programado':
        return 'Programado';
      case 'delivered':
      case 'entregue':
        return 'Entregue';
      case 'a_caminho':
      case 'on_route':
      case 'a caminho':
        return 'A Caminho';
      case 'delayed':
      case 'atrasado':
        return 'Atrasado';
      case 'canceled':
      case 'cancelled':
      case 'cancelado':
        return 'Cancelado';
      case 'preparing':
      case 'preparando':
        return 'Preparando';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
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

  const updateDeliveryStatus = (deliveryId: string, newStatus: string) => {
    // In a real app, this would update the backend
    console.log(`Updating delivery ${deliveryId} to status ${newStatus}`);
    
    const statusTexts = {
      'pending': 'Pendente',
      'programado': 'Programado',
      'delivered': 'Entregue',
      'a_caminho': 'A Caminho',
      'delayed': 'Atrasado',
      'cancelled': 'Cancelado'
    };
    
    toast.success(`Status da entrega atualizado para: ${statusTexts[newStatus] || newStatus}`);
    setEditingStatusDeliveryId(null);
  };

  const openDetails = (delivery) => {
    setCurrentDelivery(delivery);
    setSelectedStatus(delivery.status);
    setIsDetailsOpen(true);
  };

  // Enhance deliveries data with client name if it doesn't exist
  const enhancedDeliveries = deliveries.map(delivery => {
    return {
      ...delivery,
      clientName: delivery.contactName || delivery.clientName || "Cliente",
      date: delivery.scheduledDate || delivery.date || new Date().toISOString(),
      items: delivery.items || [
        { name: "Serviço de entrega", quantity: 1, price: 0 }
      ],
      notes: delivery.notes || "",
      // Adding additional fields to match order structure
      event_name: delivery.eventName || "Evento de Entrega",
      total_value: delivery.totalValue || 0,
      time: delivery.time || "14:00",
      end_time: delivery.endTime || "18:00",
      guests: delivery.guests || 50,
      address: delivery.address || "Endereço não informado",
      contact_phone: delivery.contactPhone || "",
      contact_email: delivery.contactEmail || ""
    };
  });

  // Filter deliveries based on search query
  const filteredDeliveries = enhancedDeliveries?.filter((delivery) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      (delivery.id || "").toLowerCase().includes(query) ||
      (delivery.orderId || "").toLowerCase().includes(query) ||
      (delivery.clientName || "").toLowerCase().includes(query)
    );
  });

  // Sort deliveries by date (closest first)
  const sortedDeliveries = filteredDeliveries?.sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return dateA.getTime() - dateB.getTime();
  });

  if (!enhancedDeliveries.length) {
    return (
      <EmptyContent 
        message="Nenhuma entrega disponível no momento." 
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
            placeholder="Buscar entrega..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[10%]">Entrega</TableHead>
            <TableHead className="w-[20%]">Cliente / Pedido</TableHead>
            <TableHead className="w-[15%]">Data</TableHead>
            <TableHead className="w-[12%]">Horário</TableHead>
            <TableHead className="w-[12%]">Valor</TableHead>
            <TableHead className="w-[15%]">Endereço</TableHead>
            <TableHead className="w-[12%]">Status</TableHead>
            <TableHead className="w-[4%] text-center">Detalhes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedDeliveries.map((delivery) => (
            <TableRow key={delivery.id}>
              <TableCell className="font-medium">
                <div className="text-sm">
                  <div className="font-semibold">#{(delivery.orderId || delivery.id).split('-')[1]}</div>
                </div>
              </TableCell>
              <TableCell>
                <div className="space-y-1">
                  <div className="font-medium text-sm">
                    {delivery.clientName}
                  </div>
                  <div className="text-xs text-gray-600">
                    Pedido: #{(delivery.orderId || delivery.id).split('-')[1]}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1 text-sm">
                  <Clock className="h-3 w-3 text-gray-400" />
                  {formatDate(delivery.date)}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-gray-400" />
                  <div className="text-xs">
                    <div>{formatTime(delivery.time)}</div>
                    {delivery.end_time && (
                      <div className="text-gray-500">até {formatTime(delivery.end_time)}</div>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-semibold text-sm">
                {formatCurrency((delivery.total_value || 0).toString())}
              </TableCell>
              <TableCell>
                <div className="max-w-[120px] text-xs truncate">
                  {delivery.address}
                </div>
              </TableCell>
              <TableCell>
                {editingStatusDeliveryId === delivery.id ? (
                  <div className="flex items-center gap-1">
                    <Select 
                      value={selectedStatus} 
                      onValueChange={(value) => {
                        setSelectedStatus(value);
                        updateDeliveryStatus(delivery.id, value);
                      }}
                    >
                      <SelectTrigger className="w-28 h-8 text-xs">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pendente</SelectItem>
                        <SelectItem value="programado">Programado</SelectItem>
                        <SelectItem value="a_caminho">A Caminho</SelectItem>
                        <SelectItem value="delivered">Entregue</SelectItem>
                        <SelectItem value="delayed">Atrasado</SelectItem>
                        <SelectItem value="cancelled">Cancelado</SelectItem>
                        <SelectItem value="preparing">Preparando</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <Badge className={`${getStatusColor(delivery.status)} font-medium`}>
                      {getDisplayableStatus(delivery.status)}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => {
                        setEditingStatusDeliveryId(delivery.id);
                        setSelectedStatus(delivery.status);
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
                  onClick={() => openDetails(delivery)}
                >
                  <FileTextIcon className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Delivery Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Entrega #{(currentDelivery?.orderId || currentDelivery?.id)?.split('-')[1]}
              <Badge className={`${getStatusColor(currentDelivery?.status || '')} font-medium`}>
                {getDisplayableStatus(currentDelivery?.status || '')}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {currentDelivery?.event_name || "Entrega"}
            </DialogDescription>
          </DialogHeader>
          
          {currentDelivery && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Cliente</h3>
                    <p className="font-medium">{currentDelivery.clientName}</p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Data da Entrega</h3>
                    <p>{formatDate(currentDelivery.date)}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Horário da Entrega</h3>
                    <div>
                      <p>Início: {formatTime(currentDelivery.time)}</p>
                      {currentDelivery.end_time && (
                        <p>Fim: {formatTime(currentDelivery.end_time)}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Endereço de Entrega</h3>
                    <p>{currentDelivery.address}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500">Valor Total</h3>
                    <p className="font-bold text-lg text-green-600">
                      {formatCurrency((currentDelivery.total_value || 0).toString())}
                    </p>
                  </div>

                  {currentDelivery.contact_phone && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-500">Telefone de Contato</h3>
                      <p>{currentDelivery.contact_phone}</p>
                    </div>
                  )}

                  {currentDelivery.contact_email && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-500">E-mail de Contato</h3>
                      <p>{currentDelivery.contact_email}</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-500">Itens para Entrega</h3>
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
                    {(currentDelivery.items || []).map((item, index) => (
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
              
              {currentDelivery.notes && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500">Observações</h3>
                  <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                    <p className="text-sm whitespace-pre-line">{currentDelivery.notes}</p>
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

export default DeliveryTab;
