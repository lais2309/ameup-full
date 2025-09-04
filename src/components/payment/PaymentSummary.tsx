
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { PaymentButton } from "./PaymentButton";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle, Calendar, Users, MapPin, DollarSign } from "lucide-react";
import { normalizeSelectedSuppliers } from "@/utils/supplierJsonOptimizer";

interface PaymentSummaryProps {
  simulationId: string;
}

interface SimulationData {
  id: string;
  guests: number;
  budget: number;
  event_date: string;
  calculated_total: number;
  selected_suppliers: any;
  payment_status: string;
  user_id: string | null;
  cep: string | null;
  contact_email: string | null;
  created_at: string;
}

export const PaymentSummary = ({ simulationId }: PaymentSummaryProps) => {
  const { user } = useAuth();
  const [simulation, setSimulation] = useState<SimulationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSimulation = async () => {
      console.log("PaymentSummary - Fetching simulation:", simulationId);
      
      try {
        setIsLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
          .from('event_simulations')
          .select('*')
          .eq('id', simulationId)
          .eq('is_active', true)
          .single();

        console.log("PaymentSummary - Query result:", { data, error: fetchError });

        if (fetchError) {
          console.error("PaymentSummary - Supabase error:", fetchError);
          setError('Simulação não encontrada ou não está mais ativa');
          return;
        }

        if (!data) {
          console.error("PaymentSummary - No data returned");
          setError('Simulação não encontrada');
          return;
        }

        console.log("PaymentSummary - Simulation data loaded:", data);
        setSimulation(data);
      } catch (error) {
        console.error('PaymentSummary - Error fetching simulation:', error);
        setError('Erro interno ao carregar simulação');
      } finally {
        setIsLoading(false);
      }
    };

    if (simulationId) {
      fetchSimulation();
    } else {
      setError('ID da simulação não fornecido');
      setIsLoading(false);
    }
  }, [simulationId]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const formatDate = (date: string) => {
    try {
      return new Date(date).toLocaleDateString('pt-BR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Data inválida';
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    const statusMap = {
      pending: { label: 'Pendente', variant: 'secondary' as const },
      pending_auth: { label: 'Aguardando Login', variant: 'outline' as const },
      authenticated: { label: 'Autenticado', variant: 'default' as const },
      processing: { label: 'Processando', variant: 'default' as const },
      completed: { label: 'Pago', variant: 'default' as const },
      failed: { label: 'Falha no Pagamento', variant: 'destructive' as const },
      cancelled: { label: 'Cancelado', variant: 'secondary' as const }
    };

    const statusInfo = statusMap[status as keyof typeof statusMap] || statusMap.pending;
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  const getSuppliersSummary = (selectedSuppliers: any) => {
    if (!selectedSuppliers || typeof selectedSuppliers !== 'object') {
      return { count: 0, categories: [] };
    }

    const categories = Object.keys(selectedSuppliers);
    let totalSuppliers = 0;

    categories.forEach(category => {
      const suppliers = selectedSuppliers[category];
      if (Array.isArray(suppliers)) {
        totalSuppliers += suppliers.length;
      } else if (suppliers) {
        totalSuppliers += 1;
      }
    });

    return { count: totalSuppliers, categories };
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando dados da simulação...</p>
        </CardContent>
      </Card>
    );
  }

  if (error || !simulation) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center h-48">
          <AlertCircle className="h-8 w-8 text-red-500 mb-4" />
          <h3 className="text-lg font-semibold mb-2">Erro ao Carregar</h3>
          <p className="text-red-500 text-center">{error || 'Simulação não encontrada'}</p>
        </CardContent>
      </Card>
    );
  }

  const normalizedSuppliers = normalizeSelectedSuppliers(simulation.selected_suppliers);
  const suppliersSummary = getSuppliersSummary(normalizedSuppliers);
  const isPaymentCompleted = simulation.payment_status === 'completed';
  const canProceedWithPayment = simulation.calculated_total > 0 && !isPaymentCompleted;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Resumo do Pagamento
            </CardTitle>
            {getPaymentStatusBadge(simulation.payment_status)}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Informações do Evento */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <span className="text-sm text-muted-foreground">Convidados</span>
                <p className="font-semibold">{simulation.guests} pessoas</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <Calendar className="h-5 w-5 text-primary" />
              <div>
                <span className="text-sm text-muted-foreground">Data do Evento</span>
                <p className="font-semibold">{formatDate(simulation.event_date)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <DollarSign className="h-5 w-5 text-primary" />
              <div>
                <span className="text-sm text-muted-foreground">Orçamento</span>
                <p className="font-semibold">{formatPrice(simulation.budget)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <MapPin className="h-5 w-5 text-primary" />
              <div>
                <span className="text-sm text-muted-foreground">Fornecedores</span>
                <p className="font-semibold">
                  {suppliersSummary.count} selecionado{suppliersSummary.count !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Categorias Selecionadas */}
          {suppliersSummary.categories.length > 0 && (
            <div>
              <h4 className="font-semibold mb-3">Categorias Selecionadas</h4>
              <div className="flex flex-wrap gap-2">
                {suppliersSummary.categories.map((category) => (
                  <Badge key={category} variant="outline">
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Total do Pedido */}
          <div className="bg-primary/5 p-4 rounded-lg">
            <div className="flex items-center justify-between text-xl font-bold">
              <span>Total do Pedido:</span>
              <span className="text-primary">{formatPrice(simulation.calculated_total)}</span>
            </div>
          </div>

          {/* Informações Adicionais */}
          {!user && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
              <div className="flex items-start gap-2">
                <div className="text-blue-500 mt-0.5">ℹ️</div>
                <div>
                  <p className="font-semibold mb-1">Login necessário</p>
                  <p>Para prosseguir com o pagamento, você precisará fazer login ou criar uma conta.</p>
                </div>
              </div>
            </div>
          )}

          {isPaymentCompleted && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800">
              <div className="flex items-start gap-2">
                <div className="text-green-500 mt-0.5">✅</div>
                <div>
                  <p className="font-semibold mb-1">Pagamento Concluído</p>
                  <p>Seu pagamento foi processado com sucesso. Os fornecedores foram notificados.</p>
                </div>
              </div>
            </div>
          )}

          {/* Botão de Pagamento */}
          <PaymentButton
            simulationId={simulationId}
            amount={simulation.calculated_total}
            disabled={!canProceedWithPayment}
          />
        </CardContent>
      </Card>
    </div>
  );
};
