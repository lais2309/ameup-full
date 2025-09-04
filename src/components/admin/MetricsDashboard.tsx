import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { queryKeys } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, Users, DollarSign, TrendingUp, Package, Calendar } from 'lucide-react';

interface MetricsData {
  totalSimulations: number;
  totalEvents: number;
  averageBudget: number;
  averageGuests: number;
  totalRevenue: number;
  conversionRate: number;
  simulationsThisMonth: number;
  eventsThisMonth: number;
  topCategories: { category: string; count: number }[];
  recentActivity: any[];
}

const MetricsDashboard = () => {
  const [metrics, setMetrics] = useState<MetricsData>({
    totalSimulations: 0,
    totalEvents: 0,
    averageBudget: 0,
    averageGuests: 0,
    totalRevenue: 0,
    conversionRate: 0,
    simulationsThisMonth: 0,
    eventsThisMonth: 0,
    topCategories: [],
    recentActivity: []
  });
  const [loading, setLoading] = useState(true);

  // Enhanced with TanStack Query for better caching
  const fetchMetrics = async () => {
    const [simulationsResult, eventsResult] = await Promise.all([
      supabase.from('event_simulations').select('*'),
      supabase.from('events').select('*')
    ]);
    
    return {
      simulations: simulationsResult.data || [],
      events: eventsResult.data || []
    };
  };

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.admin.metrics,
    queryFn: fetchMetrics,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
  });

  // Memoized calculations for better performance
  const calculatedMetrics = useMemo(() => {
    if (!data) return metrics;
    
    const { simulations, events } = data;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Calculate basic metrics
    const totalSimulations = simulations.length;
    const totalEvents = events.length;
    const averageBudget = simulations.reduce((sum, sim) => sum + sim.budget, 0) / totalSimulations || 0;
    const averageGuests = simulations.reduce((sum, sim) => sum + sim.guests, 0) / totalSimulations || 0;
    const totalRevenue = events.reduce((sum, event) => sum + event.total_value, 0);
    const conversionRate = totalSimulations > 0 ? (totalEvents / totalSimulations) * 100 : 0;

    // This month metrics
    const simulationsThisMonth = simulations.filter(sim => 
      new Date(sim.created_at || '') >= startOfMonth
    ).length;
    const eventsThisMonth = events.filter(event => 
      new Date(event.created_at || '') >= startOfMonth
    ).length;

    // Calculate top categories (from selected_suppliers in simulations)
    const categoryCount: { [key: string]: number } = {};
    simulations.forEach(sim => {
      if (sim.selected_suppliers && typeof sim.selected_suppliers === 'object') {
        Object.keys(sim.selected_suppliers).forEach(category => {
          categoryCount[category] = (categoryCount[category] || 0) + 1;
        });
      }
    });

    const topCategories = Object.entries(categoryCount)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Recent activity (last 10 simulations)
    const recentActivity = simulations
      .sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime())
      .slice(0, 10);

    return {
      totalSimulations,
      totalEvents,
      averageBudget,
      averageGuests,
      totalRevenue,
      conversionRate,
      simulationsThisMonth,
      eventsThisMonth,
      topCategories,
      recentActivity
    };
  }, [data]);

  // Update local state when calculated metrics change
  useEffect(() => {
    setMetrics(calculatedMetrics);
  }, [calculatedMetrics]);

  if (isLoading) {
    return <div className="text-center">Carregando métricas...</div>;
  }

  if (error) {
    return <div className="text-center text-red-600">Erro ao carregar métricas</div>;
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Simulações</CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalSimulations}</div>
            <p className="text-xs text-muted-foreground">
              +{metrics.simulationsThisMonth} este mês
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Eventos Criados</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalEvents}</div>
            <p className="text-xs text-muted-foreground">
              +{metrics.eventsThisMonth} este mês
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Orçamento Médio</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {metrics.averageBudget.toFixed(0)}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.averageGuests.toFixed(0)} convidados em média
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Conversão</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.conversionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Simulações → Eventos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue and Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Receita Total</CardTitle>
            <CardDescription>Valor total dos eventos confirmados</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              R$ {metrics.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              De {metrics.totalEvents} eventos realizados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Categorias Mais Populares</CardTitle>
            <CardDescription>Baseado nas simulações realizadas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {metrics.topCategories.map((category, index) => (
                <div key={category.category} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">{index + 1}</Badge>
                    <span className="capitalize">{category.category}</span>
                  </div>
                  <span className="font-semibold">{category.count}</span>
                </div>
              ))}
              {metrics.topCategories.length === 0 && (
                <p className="text-sm text-muted-foreground">Nenhuma categoria encontrada</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Atividade Recente</CardTitle>
          <CardDescription>Últimas simulações realizadas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {metrics.recentActivity.map((activity, index) => (
              <div key={activity.id} className="flex items-center justify-between border-b pb-2 last:border-b-0">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <div>
                    <p className="text-sm font-medium">
                      Simulação para {activity.guests} convidados
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(activity.created_at || '').toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">R$ {activity.budget}</p>
                  <p className="text-xs text-muted-foreground">{activity.cep || 'Local não informado'}</p>
                </div>
              </div>
            ))}
            {metrics.recentActivity.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma atividade recente</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MetricsDashboard;