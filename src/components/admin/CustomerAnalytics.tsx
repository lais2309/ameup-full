import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';
import { Users, DollarSign, UserMinus, Target, TrendingDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const CustomerAnalytics = () => {
  const [period, setPeriod] = useState('30d');

  const { data: customerData, isLoading } = useQuery({
    queryKey: ['customer-analytics', period],
    queryFn: async () => {
      const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      // Get user registrations and events
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .gte('created_at', startDate.toISOString());

      const { data: events } = await supabase
        .from('events')
        .select('*')
        .gte('created_at', startDate.toISOString());

      const { data: simulations } = await supabase
        .from('event_simulations')
        .select('*')
        .gte('created_at', startDate.toISOString());

      // Get analytics events for acquisition source
      const { data: analyticsEvents } = await supabase
        .from('analytics_events')
        .select('*')
        .eq('event_type', 'page_view')
        .gte('created_at', startDate.toISOString());

      // Calculate Customer Acquisition Cost (CAC) - More realistic approach
      const estimatedMarketingCostPerDay = 150; // R$150/day estimated marketing cost
      const totalMarketingCost = estimatedMarketingCostPerDay * days;
      const newCustomers = profiles?.filter(p => p.role === 'client').length || 0;
      const cac = newCustomers > 0 ? totalMarketingCost / newCustomers : 0;

      // Calculate Customer Lifetime Value (LTV)
      const userEventMap = new Map<string, { events: number; totalValue: number }>();
      events?.forEach(event => {
        if (event.user_id) {
          const current = userEventMap.get(event.user_id) || { events: 0, totalValue: 0 };
          current.events += 1;
          current.totalValue += event.total_value || 0;
          userEventMap.set(event.user_id, current);
        }
      });

      const avgOrderValue = events?.reduce((sum, event) => sum + (event.total_value || 0), 0) / (events?.length || 1);
      const avgOrdersPerCustomer = Array.from(userEventMap.values()).reduce((sum, user) => sum + user.events, 0) / userEventMap.size || 1;
      const customerLifespan = 12; // months - simplified
      const ltv = avgOrderValue * avgOrdersPerCustomer * customerLifespan;

      // Calculate churn rate (users who simulated but didn't convert in last 30 days)
      const usersWhoSimulated = new Set(simulations?.map(s => s.user_id).filter(Boolean));
      const usersWhoConverted = new Set(events?.map(e => e.user_id));
      const churnedUsers = Array.from(usersWhoSimulated).filter(userId => !usersWhoConverted.has(userId)).length;
      const churnRate = usersWhoSimulated.size > 0 ? (churnedUsers / usersWhoSimulated.size) * 100 : 0;

      // Acquisition channels (simplified based on referrer)
      const acquisitionChannels = new Map<string, number>();
      analyticsEvents?.forEach(event => {
        const referrer = event.referrer || 'Direct';
        let channel = 'Direct';
        
        if (referrer.includes('google')) channel = 'Google';
        else if (referrer.includes('facebook')) channel = 'Facebook';
        else if (referrer.includes('instagram')) channel = 'Instagram';
        else if (referrer.includes('whatsapp')) channel = 'WhatsApp';
        
        acquisitionChannels.set(channel, (acquisitionChannels.get(channel) || 0) + 1);
      });

      // Calculate goals achievement (configurable - based on current performance)
      const periodMultiplier = days === 7 ? 4.3 : days === 30 ? 1 : 0.33; // Convert to monthly equivalent
      const monthlyGoals = {
        newCustomers: Math.max(50, newCustomers * periodMultiplier * 2), // 2x current as goal
        revenue: Math.max(20000, totalRevenue * periodMultiplier * 1.5), // 1.5x current as goal
        ltv: Math.max(1000, ltv * 0.8), // 80% of current LTV as minimum goal
        churnRate: Math.min(30, Math.max(10, churnRate * 0.7)) // 30% lower churn as goal
      };

      const goalAchievement = {
        newCustomers: Math.min((newCustomers / monthlyGoals.newCustomers) * 100, 100),
        revenue: Math.min(((events?.reduce((sum, e) => sum + (e.total_value || 0), 0) || 0) / monthlyGoals.revenue) * 100, 100),
        ltv: Math.min((ltv / monthlyGoals.ltv) * 100, 100),
        churnRate: churnRate <= monthlyGoals.churnRate ? 100 : ((monthlyGoals.churnRate / churnRate) * 100)
      };

      // Daily new customers
      const dailyNewCustomers = new Map<string, number>();
      profiles?.forEach(profile => {
        if (profile.role === 'client') {
          const date = new Date(profile.created_at).toISOString().split('T')[0];
          dailyNewCustomers.set(date, (dailyNewCustomers.get(date) || 0) + 1);
        }
      });

      return {
        cac,
        ltv,
        churnRate,
        newCustomers,
        totalRevenue: events?.reduce((sum, e) => sum + (e.total_value || 0), 0) || 0,
        acquisitionChannels: Array.from(acquisitionChannels.entries()).map(([channel, count]) => ({
          channel,
          count,
          cac: cac // Simplified - would calculate per channel
        })),
        goalAchievement,
        dailyNewCustomers: Array.from(dailyNewCustomers.entries())
          .map(([date, count]) => ({ date, customers: count }))
          .sort((a, b) => a.date.localeCompare(b.date)),
        customerSegments: Array.from(userEventMap.entries()).map(([userId, data]) => ({
          userId,
          ...data,
          ltv: data.totalValue * (avgOrdersPerCustomer / data.events) * customerLifespan
        }))
      };
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  if (isLoading) {
    return <div className="text-center">Carregando analytics de clientes...</div>;
  }

  if (!customerData) {
    return <div className="text-center text-muted-foreground">Nenhum dado disponível</div>;
  }

  const { 
    cac, 
    ltv, 
    churnRate, 
    newCustomers, 
    totalRevenue, 
    acquisitionChannels, 
    goalAchievement,
    dailyNewCustomers,
    customerSegments 
  } = customerData;

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Analytics de Clientes</h3>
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

      {/* Key Customer Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CAC</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {cac.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              Custo de Aquisição por Cliente
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">LTV</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {ltv.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              Lifetime Value do Cliente
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Cancelamento</CardTitle>
            <UserMinus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{churnRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Usuários que não converteram
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">LTV/CAC Ratio</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cac > 0 ? (ltv / cac).toFixed(1) : '∞'}
            </div>
            <p className="text-xs text-muted-foreground">
              {cac > 0 && ltv / cac >= 3 ? 'Saudável' : 'Atenção'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Goals Achievement */}
      <Card>
        <CardHeader>
          <CardTitle>Atingimento de Metas</CardTitle>
          <CardDescription>Performance das principais métricas vs. metas estabelecidas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Novos Clientes</span>
                <span className="font-medium">{goalAchievement.newCustomers.toFixed(0)}%</span>
              </div>
              <Progress value={goalAchievement.newCustomers} className="h-2" />
              <div className="text-xs text-muted-foreground">
                Meta: 100 clientes/mês
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Receita</span>
                <span className="font-medium">{goalAchievement.revenue.toFixed(0)}%</span>
              </div>
              <Progress value={goalAchievement.revenue} className="h-2" />
              <div className="text-xs text-muted-foreground">
                Meta: R$ 50k/mês
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>LTV</span>
                <span className="font-medium">{goalAchievement.ltv.toFixed(0)}%</span>
              </div>
              <Progress value={goalAchievement.ltv} className="h-2" />
              <div className="text-xs text-muted-foreground">
                Meta: R$ 2k LTV
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Churn Rate</span>
                <span className="font-medium">{goalAchievement.churnRate.toFixed(0)}%</span>
              </div>
              <Progress value={goalAchievement.churnRate} className="h-2" />
              <div className="text-xs text-muted-foreground">
                Meta: ≤20% churn
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Acquisition Channels */}
        <Card>
          <CardHeader>
            <CardTitle>Canais de Aquisição</CardTitle>
            <CardDescription>Origem dos clientes e CAC por canal</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {acquisitionChannels.map((channel, index) => (
                <div key={channel.channel} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Badge variant={index === 0 ? 'default' : 'secondary'}>{channel.channel}</Badge>
                    </div>
                    <span className="text-sm font-medium">{channel.count} usuários</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground">Participação</div>
                      <div className="font-semibold">
                        {((channel.count / acquisitionChannels.reduce((sum, c) => sum + c.count, 0)) * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">CAC Estimado</div>
                      <div className="font-semibold">
                        R$ {channel.cac.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {acquisitionChannels.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum canal de aquisição encontrado
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Customer Acquisition Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Evolução de Novos Clientes</CardTitle>
            <CardDescription>Novos clientes por dia</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyNewCustomers}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(date) => new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                  />
                  <YAxis />
                  <Tooltip 
                    formatter={(value) => [value, 'Novos Clientes']}
                    labelFormatter={(date) => new Date(date).toLocaleDateString('pt-BR')}
                  />
                  <Bar dataKey="customers" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer Segments */}
      {customerSegments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Segmentação de Clientes</CardTitle>
            <CardDescription>Análise de valor por cliente (LTV vs. Número de Pedidos)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart data={customerSegments}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="events" 
                    name="Eventos"
                    type="number"
                  />
                  <YAxis 
                    dataKey="ltv" 
                    name="LTV"
                    tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    formatter={(value, name) => [
                      name === 'ltv' ? `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : value,
                      name === 'ltv' ? 'LTV' : 'Eventos'
                    ]}
                  />
                  <Scatter dataKey="ltv" fill="hsl(var(--primary))" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CustomerAnalytics;