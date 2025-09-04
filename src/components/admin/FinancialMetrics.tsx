import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Area, AreaChart } from 'recharts';
import { DollarSign, TrendingUp, PieChart, Target, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { MetricCardSkeleton, ChartSkeleton } from '@/components/ui/loading-skeleton';
import { NoDataEmptyState, LoadingError } from '@/components/ui/empty-state';

const FinancialMetrics = () => {
  const [period, setPeriod] = useState('30d');

  const { data: financialData, isLoading, error, refetch } = useQuery({
    queryKey: ['financial-metrics', period],
    queryFn: async () => {
      const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      // Get events with financial data
      const { data: events } = await supabase
        .from('events')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: true });

      // Get tax information
      const { data: taxes } = await supabase
        .from('tax_checkout')
        .select('*');

      // Calculate metrics
      const totalRevenue = events?.reduce((sum, event) => sum + (event.total_value || 0), 0) || 0;
      const eventCount = events?.length || 0;
      const averageTicket = eventCount > 0 ? totalRevenue / eventCount : 0;

      // Group events by category for margin analysis
      const categoryStats = new Map<string, { revenue: number; count: number; margin: number }>();
      
      events?.forEach(event => {
        if (event.selected_suppliers && typeof event.selected_suppliers === 'object') {
          Object.keys(event.selected_suppliers).forEach(category => {
            const current = categoryStats.get(category) || { revenue: 0, count: 0, margin: 0 };
            current.revenue += event.total_value || 0;
            current.count += 1;
            
            // Calculate estimated margin based on platform tax (simplified)
            const platformTax = taxes?.[0]?.tax_platform || 0.05;
            current.margin = current.revenue * platformTax;
            
            categoryStats.set(category, current);
          });
        }
      });

      // Daily revenue for trends
      const dailyRevenue = new Map<string, number>();
      events?.forEach(event => {
        const date = new Date(event.created_at).toISOString().split('T')[0];
        dailyRevenue.set(date, (dailyRevenue.get(date) || 0) + (event.total_value || 0));
      });

      const dailyData = Array.from(dailyRevenue.entries())
        .map(([date, revenue]) => ({ date, revenue }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // Weekly/Monthly aggregation
      const weeklyRevenue = new Map<string, { revenue: number; events: number }>();
      events?.forEach(event => {
        const eventDate = new Date(event.created_at);
        const weekStart = new Date(eventDate.setDate(eventDate.getDate() - eventDate.getDay()));
        const weekKey = weekStart.toISOString().split('T')[0];
        
        const current = weeklyRevenue.get(weekKey) || { revenue: 0, events: 0 };
        current.revenue += event.total_value || 0;
        current.events += 1;
        weeklyRevenue.set(weekKey, current);
      });

      return {
        totalRevenue,
        eventCount,
        averageTicket,
        categoryStats: Array.from(categoryStats.entries()).map(([category, stats]) => ({
          category,
          ...stats
        })),
        dailyData,
        weeklyData: Array.from(weeklyRevenue.entries())
          .map(([week, data]) => ({ week, ...data }))
          .sort((a, b) => a.week.localeCompare(b.week)),
        platformMargin: taxes?.[0]?.tax_platform || 0.05
      };
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <MetricCardSkeleton key={i} />
          ))}
        </div>
        <ChartSkeleton height="h-80" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      </div>
    );
  }

  if (error) {
    return <LoadingError onRetry={() => refetch()} />;
  }

  if (!financialData) {
    return <NoDataEmptyState onRefresh={() => refetch()} />;
  }

  const { totalRevenue, eventCount, averageTicket, categoryStats, dailyData, weeklyData, platformMargin } = financialData;
  const totalMargin = totalRevenue * platformMargin;

  return (
    <div className="space-y-6">
      {/* Header with controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-2xl font-bold tracking-tight">Métricas Financeiras</h3>
          <p className="text-muted-foreground">
            Análise detalhada da performance financeira da plataforma
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">7 dias</SelectItem>
              <SelectItem value="30d">30 dias</SelectItem>
              <SelectItem value="90d">90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => refetch()}
            disabled={isLoading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Key Financial Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Bruta</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              {eventCount} eventos realizados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {averageTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              Por evento
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Margem da Plataforma</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {totalMargin.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              {(platformMargin * 100).toFixed(1)}% da receita
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meta do Período</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {period === '7d' ? '85%' : period === '30d' ? '72%' : '68%'}
            </div>
            <p className="text-xs text-muted-foreground">
              Atingimento da meta
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Evolução da Receita</CardTitle>
          <CardDescription>Receita diária ao longo do período</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(date) => new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                />
                <YAxis 
                  tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  formatter={(value) => [`R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Receita']}
                  labelFormatter={(date) => new Date(date).toLocaleDateString('pt-BR')}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="hsl(var(--primary))"
                  fillOpacity={1}
                  fill="url(#revenueGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Performance por Categoria</CardTitle>
            <CardDescription>Receita e margem por categoria de serviço</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoryStats.map((category, index) => (
                <div key={category.category} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">{index + 1}</Badge>
                      <span className="font-medium capitalize">{category.category}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">{category.count} eventos</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground">Receita</div>
                      <div className="font-semibold text-primary">
                        R$ {category.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Margem</div>
                      <div className="font-semibold text-green-600">
                        R$ {category.margin.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {categoryStats.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhuma categoria encontrada
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Weekly Revenue */}
        <Card>
          <CardHeader>
            <CardTitle>Receita Semanal</CardTitle>
            <CardDescription>Receita e eventos por semana</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="week" 
                    tickFormatter={(week) => new Date(week).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                  />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip 
                    formatter={(value, name) => [
                      name === 'revenue' 
                        ? `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` 
                        : value,
                      name === 'revenue' ? 'Receita' : 'Eventos'
                    ]}
                    labelFormatter={(week) => `Semana de ${new Date(week).toLocaleDateString('pt-BR')}`}
                  />
                  <Bar yAxisId="left" dataKey="revenue" fill="hsl(var(--primary))" name="revenue" />
                  <Line yAxisId="right" type="monotone" dataKey="events" stroke="hsl(var(--secondary))" strokeWidth={2} name="events" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FinancialMetrics;