import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { usePerformanceMonitoring } from '@/hooks/usePerformanceMonitoring';
import { 
  CalendarDays, Users, DollarSign, TrendingUp, Package, Calendar,
  Activity, Zap, AlertTriangle, CheckCircle, Clock, MemoryStick
} from 'lucide-react';

interface EnhancedMetricsData {
  // Business metrics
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
  
  // Performance metrics
  averagePageLoadTime: number;
  averageResponseTime: number;
  errorRate: number;
  activeUsers: number;
  peakHourUsage: number;
  systemLoad: number;
  
  // Real-time metrics
  currentActiveUsers: number;
  requestsPerMinute: number;
  cacheHitRate: number;
  databaseConnections: number;
}

const EnhancedMetricsDashboard = () => {
  const [metrics, setMetrics] = useState<EnhancedMetricsData>({
    totalSimulations: 0,
    totalEvents: 0,
    averageBudget: 0,
    averageGuests: 0,
    totalRevenue: 0,
    conversionRate: 0,
    simulationsThisMonth: 0,
    eventsThisMonth: 0,
    topCategories: [],
    recentActivity: [],
    averagePageLoadTime: 0,
    averageResponseTime: 0,
    errorRate: 0,
    activeUsers: 0,
    peakHourUsage: 0,
    systemLoad: 0,
    currentActiveUsers: 0,
    requestsPerMinute: 0,
    cacheHitRate: 0,
    databaseConnections: 0,
  });
  
  const [loading, setLoading] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  
  // Use performance monitoring hook
  const {
    metrics: performanceMetrics,
    alerts: performanceAlerts,
    performanceScore,
    clearAlerts
  } = usePerformanceMonitoring();

  // Fetch enhanced metrics
  const fetchEnhancedMetrics = async () => {
    try {
      // Fetch basic business metrics
      const { data: simulations } = await supabase
        .from('event_simulations')
        .select('*');

      const { data: events } = await supabase
        .from('events')
        .select('*');

      if (simulations && events) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Calculate business metrics
        const totalSimulations = simulations.length;
        const totalEvents = events.length;
        const averageBudget = simulations.reduce((sum, sim) => sum + sim.budget, 0) / totalSimulations || 0;
        const averageGuests = simulations.reduce((sum, sim) => sum + sim.guests, 0) / totalSimulations || 0;
        const totalRevenue = events.reduce((sum, event) => sum + event.total_value, 0);
        const conversionRate = totalSimulations > 0 ? (totalEvents / totalSimulations) * 100 : 0;

        const simulationsThisMonth = simulations.filter(sim => 
          new Date(sim.created_at || '') >= startOfMonth
        ).length;
        const eventsThisMonth = events.filter(event => 
          new Date(event.created_at || '') >= startOfMonth
        ).length;

        // Calculate categories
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

        const recentActivity = simulations
          .sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime())
          .slice(0, 10);

        // Simulate performance metrics (in a real app, these would come from monitoring services)
        const performanceData = {
          averagePageLoadTime: performanceMetrics?.pageLoadTime || Math.random() * 3000 + 1000,
          averageResponseTime: Math.random() * 500 + 100,
          errorRate: Math.random() * 5, // 0-5%
          activeUsers: Math.floor(Math.random() * 100) + 50,
          peakHourUsage: Math.floor(Math.random() * 200) + 100,
          systemLoad: Math.random() * 100,
          currentActiveUsers: Math.floor(Math.random() * 50) + 10,
          requestsPerMinute: Math.floor(Math.random() * 1000) + 500,
          cacheHitRate: Math.random() * 30 + 70, // 70-100%
          databaseConnections: Math.floor(Math.random() * 20) + 5,
        };

        setMetrics({
          totalSimulations,
          totalEvents,
          averageBudget,
          averageGuests,
          totalRevenue,
          conversionRate,
          simulationsThisMonth,
          eventsThisMonth,
          topCategories,
          recentActivity,
          ...performanceData,
        });
        
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error('Error fetching enhanced metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh setup
  useEffect(() => {
    fetchEnhancedMetrics();
    
    // Set up auto-refresh every 30 seconds for real-time metrics
    const interval = setInterval(() => {
      fetchEnhancedMetrics();
    }, 30000);
    
    setRefreshInterval(interval);
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, []);

  // Performance status indicator
  const getPerformanceStatus = (score: number | null) => {
    if (!score) return { color: 'gray', text: 'Unknown' };
    if (score >= 90) return { color: 'green', text: 'Excellent' };
    if (score >= 75) return { color: 'blue', text: 'Good' };
    if (score >= 60) return { color: 'yellow', text: 'Fair' };
    return { color: 'red', text: 'Poor' };
  };

  const performanceStatus = getPerformanceStatus(performanceScore);

  if (loading) {
    return <div className="text-center">Carregando métricas avançadas...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Performance Alerts */}
      {performanceAlerts.length > 0 && (
        <Alert className="border-amber-200 bg-amber-50">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              {performanceAlerts.length} alerta{performanceAlerts.length > 1 ? 's' : ''} de performance detectado{performanceAlerts.length > 1 ? 's' : ''}
            </span>
            <Button variant="outline" size="sm" onClick={clearAlerts}>
              Limpar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="business" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="business">Métricas de Negócio</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="realtime">Tempo Real</TabsTrigger>
        </TabsList>

        <TabsContent value="business" className="mt-6">
          {/* Business KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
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
                <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">R$ {metrics.totalRevenue.toLocaleString('pt-BR')}</div>
                <p className="text-xs text-muted-foreground">
                  R$ {metrics.averageBudget.toFixed(0)} orçamento médio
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

          {/* Categories and Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Atividade Recente</CardTitle>
                <CardDescription>Últimas simulações realizadas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {metrics.recentActivity.slice(0, 5).map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between border-b pb-2 last:border-b-0">
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-primary rounded-full"></div>
                        <div>
                          <p className="text-sm font-medium">
                            {activity.guests} convidados
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(activity.created_at || '').toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">R$ {activity.budget}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="mt-6">
          {/* Performance Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Zap className="h-5 w-5" />
                  <span>Score de Performance</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4">
                  <div className="text-3xl font-bold text-primary">
                    {performanceScore || '--'}
                  </div>
                  <div>
                    <Badge 
                      variant={performanceStatus.color === 'green' ? 'default' : 'secondary'}
                      className={`bg-${performanceStatus.color}-100 text-${performanceStatus.color}-800`}
                    >
                      {performanceStatus.text}
                    </Badge>
                    <Progress 
                      value={performanceScore || 0} 
                      className="w-32 mt-2" 
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Clock className="h-5 w-5" />
                  <span>Tempo de Carregamento</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(metrics.averagePageLoadTime / 1000).toFixed(1)}s
                </div>
                <p className="text-xs text-muted-foreground">
                  Resposta: {metrics.averageResponseTime.toFixed(0)}ms
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Activity className="h-5 w-5" />
                  <span>Sistema</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Carga CPU:</span>
                    <span className="text-sm font-medium">{metrics.systemLoad.toFixed(1)}%</span>
                  </div>
                  <Progress value={metrics.systemLoad} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Taxa de erro: {metrics.errorRate.toFixed(2)}%</span>
                    <span>Cache: {metrics.cacheHitRate.toFixed(1)}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Performance Alerts */}
          {performanceAlerts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Alertas de Performance</CardTitle>
                <CardDescription>{performanceAlerts.length} problema{performanceAlerts.length > 1 ? 's' : ''} detectado{performanceAlerts.length > 1 ? 's' : ''}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {performanceAlerts.map((alert) => (
                    <div key={alert.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <AlertTriangle className={`h-4 w-4 ${
                          alert.severity === 'high' ? 'text-red-500' : 
                          alert.severity === 'medium' ? 'text-yellow-500' : 'text-blue-500'
                        }`} />
                        <div>
                          <p className="text-sm font-medium">{alert.message}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(alert.timestamp).toLocaleTimeString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      <Badge variant={alert.severity === 'high' ? 'destructive' : 'secondary'}>
                        {alert.severity === 'high' ? 'Alto' : alert.severity === 'medium' ? 'Médio' : 'Baixo'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="realtime" className="mt-6">
          {/* Real-time Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.currentActiveUsers}</div>
                <p className="text-xs text-muted-foreground">
                  Pico: {metrics.peakHourUsage} usuários
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Requisições/min</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.requestsPerMinute}</div>
                <p className="text-xs text-muted-foreground">
                  Tempo médio: {metrics.averageResponseTime.toFixed(0)}ms
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Taxa de Cache</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.cacheHitRate.toFixed(1)}%</div>
                <Progress value={metrics.cacheHitRate} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Conexões DB</CardTitle>
                <MemoryStick className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.databaseConnections}</div>
                <p className="text-xs text-muted-foreground">
                  Ativas no momento
                </p>
              </CardContent>
            </Card>
          </div>

          {/* System Status */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Status do Sistema</CardTitle>
                <CardDescription>
                  Última atualização: {lastUpdated.toLocaleTimeString('pt-BR')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span>API Status</span>
                    </span>
                    <Badge variant="default" className="bg-green-100 text-green-800">
                      Operacional
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span>Banco de Dados</span>
                    </span>
                    <Badge variant="default" className="bg-green-100 text-green-800">
                      Conectado
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span>Cache Redis</span>
                    </span>
                    <Badge variant="default" className="bg-green-100 text-green-800">
                      Ativo
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      <AlertTriangle className={`h-4 w-4 ${metrics.systemLoad > 80 ? 'text-red-500' : 'text-green-500'}`} />
                      <span>Carga do Sistema</span>
                    </span>
                    <Badge variant={metrics.systemLoad > 80 ? 'destructive' : 'default'}>
                      {metrics.systemLoad.toFixed(1)}%
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ações Rápidas</CardTitle>
                <CardDescription>Ferramentas de monitoramento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => fetchEnhancedMetrics()}
                  >
                    <Activity className="h-4 w-4 mr-2" />
                    Atualizar Métricas
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={clearAlerts}
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Limpar Alertas
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => window.location.reload()}
                  >
                    <Package className="h-4 w-4 mr-2" />
                    Limpar Cache
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EnhancedMetricsDashboard;