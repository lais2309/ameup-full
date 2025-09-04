import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Eye, Users, DollarSign, Calendar, TrendingUp, TrendingDown, Target, UserCheck, CreditCard, ArrowUpIcon, ArrowDownIcon, RefreshCw } from 'lucide-react';
import { MetricCardSkeleton, ChartSkeleton } from '@/components/ui/loading-skeleton';
import { NoDataEmptyState, LoadingError } from '@/components/ui/empty-state';

const OverviewDashboard = () => {
  const { data: overviewData, isLoading, error, refetch } = useQuery({
    queryKey: ['overview-dashboard'],
    queryFn: async () => {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

      // Get current period data
      const [analyticsResult, eventsResult, profilesResult, simulationsResult] = await Promise.all([
        supabase.rpc('get_analytics_summary', {
          start_date: thirtyDaysAgo.toISOString(),
          end_date: now.toISOString()
        }),
        
        supabase
          .from('events')
          .select('*')
          .gte('created_at', thirtyDaysAgo.toISOString()),
          
        supabase
          .from('profiles')
          .select('*')
          .eq('role', 'client')
          .gte('created_at', thirtyDaysAgo.toISOString()),
          
        supabase
          .from('event_simulations')
          .select('*')
          .gte('created_at', thirtyDaysAgo.toISOString())
      ]);

      // Get previous period data for comparison
      const [prevAnalyticsResult, prevEventsResult, prevProfilesResult] = await Promise.all([
        supabase.rpc('get_analytics_summary', {
          start_date: sixtyDaysAgo.toISOString(),
          end_date: thirtyDaysAgo.toISOString()
        }),
        
        supabase
          .from('events')
          .select('*')
          .gte('created_at', sixtyDaysAgo.toISOString())
          .lt('created_at', thirtyDaysAgo.toISOString()),
          
        supabase
          .from('profiles')
          .select('*')
          .eq('role', 'client')
          .gte('created_at', sixtyDaysAgo.toISOString())
          .lt('created_at', thirtyDaysAgo.toISOString())
      ]);

      const analytics = (analyticsResult.data as any) || {};
      const events = eventsResult.data || [];
      const profiles = profilesResult.data || [];
      const simulations = simulationsResult.data || [];
      
      const prevAnalytics = (prevAnalyticsResult.data as any) || {};
      const prevEvents = prevEventsResult.data || [];
      const prevProfiles = prevProfilesResult.data || [];

      // Calculate metrics
      const totalRevenue = events.reduce((sum, event) => sum + (event.total_value || 0), 0);
      const prevTotalRevenue = prevEvents.reduce((sum, event) => sum + (event.total_value || 0), 0);
      
      const conversionRate = (analytics.page_views || 0) > 0 ? (events.length / (analytics.page_views || 1)) * 100 : 0;
      const prevConversionRate = (prevAnalytics.page_views || 0) > 0 ? (prevEvents.length / (prevAnalytics.page_views || 1)) * 100 : 0;

      // Calculate trends
      const calculateTrend = (current: number, previous: number) => {
        if (previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous) * 100;
      };

      // Daily trends for the last 7 days
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateStr = date.toISOString().split('T')[0];
        
        const dayEvents = events.filter(e => e.created_at.startsWith(dateStr));
        const dayProfiles = profiles.filter(p => p.created_at.startsWith(dateStr));
        
        return {
          date: dateStr,
          revenue: dayEvents.reduce((sum, e) => sum + (e.total_value || 0), 0),
          events: dayEvents.length,
          newUsers: dayProfiles.length,
          day: date.toLocaleDateString('pt-BR', { weekday: 'short' })
        };
      }).reverse();

      return {
        // Current metrics
        pageViews: analytics.page_views || 0,
        uniqueUsers: analytics.unique_users || 0,
        totalRevenue,
        eventsCount: events.length,
        newClients: profiles.length,
        conversionRate,
        simulationsCount: simulations.length,
        
        // Previous period metrics
        prevPageViews: prevAnalytics.page_views || 0,
        prevUniqueUsers: prevAnalytics.unique_users || 0,
        prevTotalRevenue,
        prevEventsCount: prevEvents.length,
        prevNewClients: prevProfiles.length,
        prevConversionRate,
        
        // Trends
        pageViewsTrend: calculateTrend(analytics.page_views || 0, prevAnalytics.page_views || 0),
        uniqueUsersTrend: calculateTrend(analytics.unique_users || 0, prevAnalytics.unique_users || 0),
        revenueTrend: calculateTrend(totalRevenue, prevTotalRevenue),
        eventsTrend: calculateTrend(events.length, prevEvents.length),
        clientsTrend: calculateTrend(profiles.length, prevProfiles.length),
        conversionTrend: calculateTrend(conversionRate, prevConversionRate),
        
        // Charts data
        daily7Days: last7Days,
        deviceBreakdown: analytics.device_breakdown || []
      };
    },
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <MetricCardSkeleton key={i} />
          ))}
        </div>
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

  if (!overviewData) {
    return <NoDataEmptyState onRefresh={() => refetch()} />;
  }

  const TrendIndicator = ({ trend, value }: { trend: number; value: string }) => {
    const isPositive = trend >= 0;
    const isNeutral = Math.abs(trend) < 0.1;
    const Icon = isPositive ? ArrowUpIcon : ArrowDownIcon;
    
    if (isNeutral) {
      return (
        <div className="flex items-center space-x-1 text-xs text-muted-foreground">
          <div className="h-3 w-3 rounded-full bg-muted-foreground/20" />
          <span>0.0%</span>
        </div>
      );
    }
    
    return (
      <div className={`flex items-center space-x-1 text-xs font-medium transition-all duration-200 ${
        isPositive 
          ? 'text-emerald-600 dark:text-emerald-400' 
          : 'text-red-600 dark:text-red-400'
      }`}>
        <div className={`p-0.5 rounded-full ${
          isPositive 
            ? 'bg-emerald-100 dark:bg-emerald-900/30' 
            : 'bg-red-100 dark:bg-red-900/30'
        }`}>
          <Icon className="h-2.5 w-2.5" />
        </div>
        <span>{Math.abs(trend).toFixed(1)}%</span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header with refresh button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Visão Geral</h2>
          <p className="text-muted-foreground">
            Métricas dos últimos 30 dias comparado ao período anterior
          </p>
        </div>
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

      {/* Main KPIs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Page Views */}
        <Card className="hover:shadow-md transition-all duration-200 cursor-pointer group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">
              Visualizações
            </CardTitle>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 transition-colors">
              <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">
              {overviewData.pageViews.toLocaleString('pt-BR')}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                vs. {overviewData.prevPageViews.toLocaleString('pt-BR')} anterior
              </p>
              <TrendIndicator trend={overviewData.pageViewsTrend} value={overviewData.pageViews.toString()} />
            </div>
          </CardContent>
        </Card>

        {/* Unique Users */}
        <Card className="hover:shadow-md transition-all duration-200 cursor-pointer group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">
              Usuários Únicos
            </CardTitle>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/20 group-hover:bg-purple-100 dark:group-hover:bg-purple-900/30 transition-colors">
              <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">
              {overviewData.uniqueUsers.toLocaleString('pt-BR')}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                vs. {overviewData.prevUniqueUsers.toLocaleString('pt-BR')} anterior
              </p>
              <TrendIndicator trend={overviewData.uniqueUsersTrend} value={overviewData.uniqueUsers.toString()} />
            </div>
          </CardContent>
        </Card>

        {/* Revenue */}
        <Card className="hover:shadow-md transition-all duration-200 cursor-pointer group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">
              Receita
            </CardTitle>
            <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20 group-hover:bg-green-100 dark:group-hover:bg-green-900/30 transition-colors">
              <DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">
              R$ {overviewData.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                vs. R$ {overviewData.prevTotalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
              <TrendIndicator trend={overviewData.revenueTrend} value={overviewData.totalRevenue.toString()} />
            </div>
          </CardContent>
        </Card>

        {/* Events Created */}
        <Card className="hover:shadow-md transition-all duration-200 cursor-pointer group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">
              Eventos Criados
            </CardTitle>
            <div className="p-2 rounded-lg bg-orange-50 dark:bg-orange-900/20 group-hover:bg-orange-100 dark:group-hover:bg-orange-900/30 transition-colors">
              <Calendar className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">{overviewData.eventsCount}</div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                vs. {overviewData.prevEventsCount} anterior
              </p>
              <TrendIndicator trend={overviewData.eventsTrend} value={overviewData.eventsCount.toString()} />
            </div>
          </CardContent>
        </Card>

        {/* New Clients */}
        <Card className="hover:shadow-md transition-all duration-200 cursor-pointer group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">
              Novos Clientes
            </CardTitle>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/30 transition-colors">
              <UserCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">{overviewData.newClients}</div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                vs. {overviewData.prevNewClients} anterior
              </p>
              <TrendIndicator trend={overviewData.clientsTrend} value={overviewData.newClients.toString()} />
            </div>
          </CardContent>
        </Card>

        {/* Conversion Rate */}
        <Card className="hover:shadow-md transition-all duration-200 cursor-pointer group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">
              Taxa de Conversão
            </CardTitle>
            <div className="p-2 rounded-lg bg-pink-50 dark:bg-pink-900/20 group-hover:bg-pink-100 dark:group-hover:bg-pink-900/30 transition-colors">
              <Target className="h-4 w-4 text-pink-600 dark:text-pink-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">{overviewData.conversionRate.toFixed(2)}%</div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                vs. {overviewData.prevConversionRate.toFixed(2)}% anterior
              </p>
              <TrendIndicator trend={overviewData.conversionTrend} value={overviewData.conversionRate.toString()} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <Card className="hover:shadow-md transition-all duration-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-green-400 to-green-600"></div>
              Tendência de Receita - 7 Dias
            </CardTitle>
            <CardDescription>Receita diária dos últimos 7 dias</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={overviewData.daily7Days} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis 
                    dataKey="day" 
                    axisLine={false}
                    tickLine={false}
                    className="text-xs"
                  />
                  <YAxis 
                    tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
                    axisLine={false}
                    tickLine={false}
                    className="text-xs"
                  />
                  <Tooltip 
                    formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Receita']}
                    labelFormatter={(label) => `Dia: ${label}`}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="hsl(var(--primary))" 
                    fill="url(#revenueGradient)"
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Events and Users Trend */}
        <Card className="hover:shadow-md transition-all duration-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-400 to-purple-600"></div>
              Eventos e Usuários - 7 Dias
            </CardTitle>
            <CardDescription>Novos eventos e usuários por dia</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overviewData.daily7Days} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis 
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    className="text-xs"
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    className="text-xs"
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="events" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    name="Eventos"
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="newUsers" 
                    stroke="#8b5cf6" 
                    strokeWidth={3}
                    name="Novos Usuários"
                    dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: '#8b5cf6' }}
                    strokeDasharray="5 5"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-0.5 bg-primary rounded"></div>
                <span className="text-sm text-muted-foreground">Eventos</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-0.5 bg-purple-500 rounded" style={{ background: 'repeating-linear-gradient(to right, #8b5cf6, #8b5cf6 3px, transparent 3px, transparent 8px)' }}></div>
                <span className="text-sm text-muted-foreground">Novos Usuários</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Section - Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="p-6 hover:shadow-md transition-all duration-200 cursor-pointer group">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-sm font-medium text-muted-foreground">Simulações Iniciadas</div>
              <div className="text-2xl font-bold group-hover:text-primary transition-colors">
                {overviewData.simulationsCount}
              </div>
            </div>
            <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl group-hover:scale-110 transition-transform">
              <CreditCard className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <span>Interesse demonstrado</span>
            </div>
          </div>
        </Card>

        <Card className="p-6 hover:shadow-md transition-all duration-200 cursor-pointer group">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-sm font-medium text-muted-foreground">Taxa Simulação→Evento</div>
              <div className="text-2xl font-bold group-hover:text-primary transition-colors">
                {overviewData.simulationsCount > 0 ? 
                  ((overviewData.eventsCount / overviewData.simulationsCount) * 100).toFixed(1) : 0
                }%
              </div>
            </div>
            <div className="p-3 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 rounded-xl group-hover:scale-110 transition-transform">
              <TrendingUp className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <span>Eficiência de conversão</span>
            </div>
          </div>
        </Card>

        <Card className="p-6 hover:shadow-md transition-all duration-200 cursor-pointer group sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-sm font-medium text-muted-foreground">Ticket Médio</div>
              <div className="text-2xl font-bold group-hover:text-primary transition-colors">
                R$ {overviewData.eventsCount > 0 ? 
                  (overviewData.totalRevenue / overviewData.eventsCount).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : 
                  '0,00'
                }
              </div>
            </div>
            <div className="p-3 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 rounded-xl group-hover:scale-110 transition-transform">
              <DollarSign className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-amber-500"></div>
              <span>Valor médio por evento</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default OverviewDashboard;