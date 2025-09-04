import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { FunnelChart, Funnel, LabelList, ResponsiveContainer, Cell } from 'recharts';
import { Home, Search, FileText, LogIn, CreditCard, CheckCircle } from 'lucide-react';

const ConversionFunnel = () => {
  const { data: funnelData, isLoading } = useQuery({
    queryKey: ['conversion-funnel'],
    queryFn: async () => {
      // Get page view counts for each funnel step
      const { data: pageViews } = await supabase
        .from('analytics_events')
        .select('page_url, event_data')
        .eq('event_type', 'page_view')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Get simulation and event counts
      const { data: simulations } = await supabase
        .from('event_simulations')
        .select('id')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const { data: events } = await supabase
        .from('events')
        .select('id')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Count page views by route
      const pageViewCounts = {
        home: pageViews?.filter(pv => pv.page_url === '/').length || 0,
        search: pageViews?.filter(pv => pv.page_url?.includes('/resultados-busca')).length || 0,
        eventDetails: pageViews?.filter(pv => pv.page_url?.includes('/evento-detalhe')).length || 0,
        login: pageViews?.filter(pv => pv.page_url?.includes('/login')).length || 0,
        infosFesta: pageViews?.filter(pv => pv.page_url?.includes('/infos-festa')).length || 0,
        checkout: pageViews?.filter(pv => pv.page_url?.includes('/checkout')).length || 0,
      };

      const simulationCount = simulations?.length || 0;
      const eventCount = events?.length || 0;

      return {
        pageViewCounts,
        simulationCount,
        eventCount
      };
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  if (isLoading) {
    return <div className="text-center">Carregando funil de conversão...</div>;
  }

  if (!funnelData) {
    return <div className="text-center text-muted-foreground">Nenhum dado disponível</div>;
  }

  const { pageViewCounts, simulationCount, eventCount } = funnelData;

  // Calculate funnel data
  const totalVisitors = pageViewCounts.home || 1; // Avoid division by zero
  
  const funnelSteps = [
    {
      name: 'Página Inicial',
      value: totalVisitors,
      icon: Home,
      color: 'hsl(var(--primary))',
      description: 'Visitantes que acessaram a home'
    },
    {
      name: 'Busca de Resultados',
      value: pageViewCounts.search,
      icon: Search,
      color: 'hsl(var(--secondary))',
      description: 'Usuários que fizeram uma busca'
    },
    {
      name: 'Detalhes do Evento',
      value: pageViewCounts.eventDetails,
      icon: FileText,
      color: 'hsl(var(--accent))',
      description: 'Visualizaram detalhes de fornecedores'
    },
    {
      name: 'Login/Cadastro',
      value: pageViewCounts.login,
      icon: LogIn,
      color: 'hsl(224 71% 4%)',
      description: 'Fizeram login ou se cadastraram'
    },
    {
      name: 'Infos da Festa',
      value: pageViewCounts.infosFesta,
      icon: FileText,
      color: 'hsl(220 14% 96%)',
      description: 'Preencheram informações do evento'
    },
    {
      name: 'Checkout',
      value: pageViewCounts.checkout,
      icon: CreditCard,
      color: 'hsl(217 32% 17%)',
      description: 'Iniciaram o processo de pagamento'
    },
    {
      name: 'Conversão Final',
      value: eventCount,
      icon: CheckCircle,
      color: 'hsl(142 76% 36%)',
      description: 'Completaram a compra'
    }
  ];

  const colors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#8dd1e1', '#d084d0', '#87d068'];

  return (
    <div className="space-y-6">
      {/* Funnel Visualization */}
      <Card>
        <CardHeader>
          <CardTitle>Funil de Conversão Visual</CardTitle>
          <CardDescription>Jornada completa do usuário até a conversão</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <FunnelChart>
                <Funnel
                  dataKey="value"
                  data={funnelSteps}
                  isAnimationActive
                >
                  <LabelList position="center" fill="#fff" stroke="none" />
                  {funnelSteps.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index]} />
                  ))}
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Conversion Steps */}
      <div className="grid grid-cols-1 gap-4">
        {funnelSteps.map((step, index) => {
          const Icon = step.icon;
          const conversionRate = index === 0 ? 100 : (step.value / totalVisitors) * 100;
          const stepConversionRate = index === 0 ? 100 : (step.value / funnelSteps[index - 1].value) * 100;
          
          return (
            <Card key={step.name}>
              <CardHeader className="flex flex-row items-center space-y-0 pb-3">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: step.color, color: 'white' }}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{step.name}</CardTitle>
                    <CardDescription className="text-sm">{step.description}</CardDescription>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">{step.value.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">
                    {conversionRate.toFixed(1)}% do total
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Conversão da etapa anterior</span>
                    <span className="font-medium">
                      {index === 0 ? '100%' : `${stepConversionRate.toFixed(1)}%`}
                    </span>
                  </div>
                  <Progress 
                    value={index === 0 ? 100 : stepConversionRate} 
                    className="h-2" 
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Conversion Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Resumo de Conversões</CardTitle>
          <CardDescription>Principais métricas de conversão</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {((pageViewCounts.search / totalVisitors) * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-muted-foreground">Taxa de Busca</div>
              <div className="text-xs text-muted-foreground mt-1">
                Visitantes que fazem uma busca
              </div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {((pageViewCounts.login / totalVisitors) * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-muted-foreground">Taxa de Cadastro</div>
              <div className="text-xs text-muted-foreground mt-1">
                Visitantes que se cadastram
              </div>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {((eventCount / totalVisitors) * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-muted-foreground">Taxa de Conversão Final</div>
              <div className="text-xs text-muted-foreground mt-1">
                Visitantes que compram
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ConversionFunnel;