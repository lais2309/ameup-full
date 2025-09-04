
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FinancialData } from "@/components/event-simulator/types/reviewTypes";
import { Calendar, DollarSign, TrendingUp, Clock, Eye } from "lucide-react";

interface FinancialTabProps {
  financialData: FinancialData;
}

// Dados fake mais detalhados para demonstração
const detailedOrders = [
  {
    id: "PED001",
    clientName: "Maria Silva",
    eventType: "Aniversário",
    eventDate: "2024-01-20",
    totalValue: 2500.00,
    commission: 375.00, // 15%
    netReceivable: 2125.00,
    paymentDate: "2024-01-27",
    status: "confirmed",
    items: ["Buffet completo", "Decoração", "Som"]
  },
  {
    id: "PED002", 
    clientName: "João Santos",
    eventType: "Casamento",
    eventDate: "2024-01-25",
    totalValue: 8500.00,
    commission: 1275.00,
    netReceivable: 7225.00,
    paymentDate: "2024-02-01",
    status: "pending_payment",
    items: ["Buffet premium", "Decoração luxo", "Fotografia"]
  },
  {
    id: "PED003",
    clientName: "Ana Costa",
    eventType: "Corporativo", 
    eventDate: "2024-01-15",
    totalValue: 1800.00,
    commission: 270.00,
    netReceivable: 1530.00,
    paymentDate: "2024-01-22",
    status: "paid",
    items: ["Coffee break", "Almoço executivo"]
  },
  {
    id: "PED004",
    clientName: "Carlos Lima",
    eventType: "Aniversário",
    eventDate: "2024-02-10",
    totalValue: 3200.00,
    commission: 480.00,
    netReceivable: 2720.00,
    paymentDate: "2024-02-17",
    status: "confirmed",
    items: ["Buffet", "Decoração temática", "Animação"]
  },
  {
    id: "PED005",
    clientName: "Fernanda Rocha",
    eventType: "Formatura",
    eventDate: "2024-02-05",
    totalValue: 4500.00,
    commission: 675.00,
    netReceivable: 3825.00,
    paymentDate: "2024-02-12",
    status: "pending_payment",
    items: ["Buffet", "Decoração", "Som e iluminação"]
  }
];

const monthlyStats = {
  currentMonth: {
    totalRevenue: 20500.00,
    totalCommission: 3075.00,
    netReceivable: 17425.00,
    ordersCount: 5,
    avgTicket: 4100.00
  },
  lastMonth: {
    totalRevenue: 18200.00,
    totalCommission: 2730.00,
    netReceivable: 15470.00,
    ordersCount: 4,
    avgTicket: 4550.00
  }
};

export const FinancialTab = ({ financialData }: FinancialTabProps) => {
  const [selectedPeriod, setSelectedPeriod] = useState("current");
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending_payment": return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200";
      case "programado": return "bg-blue-100 text-blue-800 hover:bg-blue-200"; 
      case "paid": return "bg-green-100 text-green-800 hover:bg-green-200";
      case "overdue": return "bg-red-100 text-red-800 hover:bg-red-200";
      default: return "bg-gray-100 text-gray-800 hover:bg-gray-200";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending_payment": return "Aguardando Pagamento";
      case "programado": return "Programado";
      case "paid": return "Pago";
      case "overdue": return "Em Atraso";
      default: return status;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const currentStats = monthlyStats.currentMonth;
  const growthRate = ((currentStats.totalRevenue - monthlyStats.lastMonth.totalRevenue) / monthlyStats.lastMonth.totalRevenue * 100);

  return (
    <div className="space-y-6">
      {/* Resumo Financeiro Expandido */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="bg-gradient-to-r from-green-50 to-green-100">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <DollarSign className="h-5 w-5 text-green-600" />
            </div>
            <p className="text-sm text-green-600 font-medium">Faturamento Total</p>
            <p className="text-xl font-bold text-green-800">{formatCurrency(currentStats.totalRevenue)}</p>
            <p className="text-xs text-green-600">
              {growthRate > 0 ? '↗' : '↘'} {Math.abs(growthRate).toFixed(1)}% vs mês anterior
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-50 to-orange-100">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <TrendingUp className="h-5 w-5 text-orange-600" />
            </div>
            <p className="text-sm text-orange-600 font-medium">Comissão AmeUP</p>
            <p className="text-xl font-bold text-orange-800">{formatCurrency(currentStats.totalCommission)}</p>
            <p className="text-xs text-orange-600">15% do faturamento</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-blue-50 to-blue-100">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <DollarSign className="h-5 w-5 text-blue-600" />
            </div>
            <p className="text-sm text-blue-600 font-medium">Líquido a Receber</p>
            <p className="text-xl font-bold text-blue-800">{formatCurrency(currentStats.netReceivable)}</p>
            <p className="text-xs text-blue-600">85% do faturamento</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-50 to-purple-100">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <Calendar className="h-5 w-5 text-purple-600" />
            </div>
            <p className="text-sm text-purple-600 font-medium">Pedidos</p>
            <p className="text-xl font-bold text-purple-800">{currentStats.ordersCount}</p>
            <p className="text-xs text-purple-600">Este mês</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-teal-50 to-teal-100">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <TrendingUp className="h-5 w-5 text-teal-600" />
            </div>
            <p className="text-sm text-teal-600 font-medium">Ticket Médio</p>
            <p className="text-xl font-bold text-teal-800">{formatCurrency(currentStats.avgTicket)}</p>
            <p className="text-xs text-teal-600">Por pedido</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Detalhamento por Pedido */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Detalhamento por Pedido
            </CardTitle>
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="current">Mês Atual</SelectItem>
                <SelectItem value="last">Mês Anterior</SelectItem>
                <SelectItem value="all">Todos os Períodos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Evento</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Faturamento</TableHead>
                <TableHead>Comissão</TableHead>
                <TableHead>Líquido</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detailedOrders.map((order) => (
                <TableRow key={order.id} className="hover:bg-gray-50">
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{order.clientName}</TableCell>
                  <TableCell>{order.eventType}</TableCell>
                  <TableCell>{formatDate(order.eventDate)}</TableCell>
                  <TableCell className="font-semibold text-green-600">
                    {formatCurrency(order.totalValue)}
                  </TableCell>
                  <TableCell className="text-orange-600">
                    {formatCurrency(order.commission)}
                  </TableCell>
                  <TableCell className="font-semibold text-blue-600">
                    {formatCurrency(order.netReceivable)}
                  </TableCell>
                  <TableCell>{formatDate(order.paymentDate)}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(order.status)}>
                      {getStatusLabel(order.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedOrder(selectedOrder === order.id ? null : order.id)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detalhes do Pedido Selecionado */}
      {selectedOrder && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-800">
              Detalhes do Pedido {selectedOrder}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              const order = detailedOrders.find(o => o.id === selectedOrder);
              if (!order) return null;
              
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">Informações do Cliente</h4>
                    <p><strong>Nome:</strong> {order.clientName}</p>
                    <p><strong>Tipo de Evento:</strong> {order.eventType}</p>
                    <p><strong>Data do Evento:</strong> {formatDate(order.eventDate)}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Informações Financeiras</h4>
                    <p><strong>Valor Total:</strong> {formatCurrency(order.totalValue)}</p>
                    <p><strong>Comissão (15%):</strong> {formatCurrency(order.commission)}</p>
                    <p><strong>Seu Recebimento:</strong> {formatCurrency(order.netReceivable)}</p>
                    <p><strong>Data de Pagamento:</strong> {formatDate(order.paymentDate)}</p>
                  </div>
                  <div className="md:col-span-2">
                    <h4 className="font-semibold mb-2">Itens do Pedido</h4>
                    <ul className="list-disc list-inside">
                      {order.items.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })()}
          </CardContent>
        </Card>
      )}

      {/* Transferências Antigas (mantido para compatibilidade) */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Transferências</CardTitle>
        </CardHeader>
        <CardContent>
          {financialData.transfers.length === 0 ? (
            <p className="text-center text-gray-500 py-8">
              Nenhuma transferência para exibir.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {financialData.transfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className="font-medium">{transfer.id}</TableCell>
                    <TableCell>{transfer.date}</TableCell>
                    <TableCell>{formatCurrency(transfer.amount)}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(transfer.status)}>
                        {getStatusLabel(transfer.status)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
