import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { Eye, Users, MousePointer, Clock } from 'lucide-react';

interface TrafficAnalyticsProps {
  overview?: boolean;
}

const TrafficAnalytics = ({ overview = false }: TrafficAnalyticsProps) => {
  const [period, setPeriod] = useState('7d');

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['analytics-summary', period],
    queryFn: async () => {
      const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      
      const { data, error } = await supabase.rpc('get_analytics_summary', {
        start_date: startDate.toISOString(),
        end_date: new Date().toISOString()
      });
      
      if (error) throw error;
      return data as any; // Type assertion for analytics summary data
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  if (isLoading) {
    return <div className="text-center">Carregando analytics...</div>;
  }

  if (!analyticsData) {
    return <div className="text-center text-muted-foreground">Nenhum dado disponível</div>;
  }

  const deviceColors = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))'];

  if (overview) {
    return (
      <div className="space-y-4">
        {/* Overview KPIs */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary">{analyticsData.page_views || 0}</div>
            <div className="text-xs text-muted-foreground">Visualizações</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-primary">{analyticsData.unique_users || 0}</div>
            <div className="text-xs text-muted-foreground">Usuários únicos</div>
          </div>
        </div>
        
        {/* Device breakdown pie chart */}
        {analyticsData.device_breakdown?.length > 0 && (
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analyticsData.device_breakdown}
                  dataKey="count"
                  nameKey="device_type"
                  cx="50%"
                  cy="50%"
                  innerRadius={20}
                  outerRadius={50}
                  paddingAngle={2}
                >
                  {analyticsData.device_breakdown.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={deviceColors[index % deviceColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Análise de Tráfego</h3>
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
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visualizações</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.page_views || 0}</div>
            <p className="text-xs text-muted-foreground">
              Total de páginas visitadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuários Únicos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.unique_users || 0}</div>
            <p className="text-xs text-muted-foreground">
              Visitantes diferentes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sessões</CardTitle>
            <MousePointer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.unique_sessions || 0}</div>
            <p className="text-xs text-muted-foreground">
              Sessões de navegação
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Rejeição</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(() => {
                // Calculate bounce rate: sessions with only 1 page view
                const singlePageSessions = analyticsData.page_views - analyticsData.unique_users;
                const bounceRate = analyticsData.unique_sessions > 0 ? 
                  Math.max(0, (singlePageSessions / analyticsData.unique_sessions) * 100) : 0;
                return Math.round(bounceRate);
              })()}%
            </div>
            <p className="text-xs text-muted-foreground">
              Sessões com apenas 1 página
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Traffic Trend */}
      {analyticsData.daily_stats?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Tendência Diária de Tráfego</CardTitle>
            <CardDescription>Visualizações e usuários únicos por dia</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analyticsData.daily_stats}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="page_views" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    name="Visualizações"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="unique_users" 
                    stroke="hsl(var(--secondary))" 
                    strokeWidth={2}
                    name="Usuários únicos"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages */}
        {analyticsData.top_pages?.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Páginas Mais Visitadas</CardTitle>
              <CardDescription>Páginas com maior número de acessos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analyticsData.top_pages.map((page: any, index: number) => (
                  <div key={page.page} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">{index + 1}</Badge>
                      <span className="text-sm font-medium truncate">{page.page}</span>
                    </div>
                    <span className="font-semibold">{page.views}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Device Breakdown */}
        {analyticsData.device_breakdown?.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Dispositivos</CardTitle>
              <CardDescription>Distribuição por tipo de dispositivo</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analyticsData.device_breakdown}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ device_type, percentage }) => `${device_type} ${percentage.toFixed(1)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {analyticsData.device_breakdown.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={deviceColors[index % deviceColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default TrafficAnalytics;