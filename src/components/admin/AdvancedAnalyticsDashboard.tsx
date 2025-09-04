import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Users, MousePointer, CreditCard, Target, Eye, UserCheck, DollarSign, Calendar, ArrowUp, ArrowDown } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import TrafficAnalytics from './TrafficAnalytics';
import ConversionFunnel from './ConversionFunnel';
import FinancialMetrics from './FinancialMetrics';
import CustomerAnalytics from './CustomerAnalytics';
import CategoryPerformance from './CategoryPerformance';
import OverviewDashboard from './OverviewDashboard';
import { AnalyticsFilters, AnalyticsFilters as AnalyticsFiltersType } from './AnalyticsFilters';

const AdvancedAnalyticsDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState<AnalyticsFiltersType>({
    dateRange: { from: undefined, to: undefined },
    period: '30d',
    category: 'all',
    metric: 'all',
    minValue: undefined,
    maxValue: undefined
  });

  const handleExport = () => {
    // TODO: Implementar exportação de dados
    console.log('Exportando dados com filtros:', filters);
  };

  return (
    <div className="space-y-6">
      {/* Filtros globais */}
      <AnalyticsFilters
        filters={filters}
        onFiltersChange={setFilters}
        onExport={handleExport}
      />
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 h-auto p-1">
          <TabsTrigger value="overview" className="flex items-center justify-center space-x-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground py-3">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Visão Geral</span>
          </TabsTrigger>
          <TabsTrigger value="traffic" className="flex items-center justify-center space-x-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground py-3">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Tráfego</span>
          </TabsTrigger>
          <TabsTrigger value="conversion" className="flex items-center justify-center space-x-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground py-3">
            <MousePointer className="h-4 w-4" />
            <span className="hidden sm:inline">Conversão</span>
          </TabsTrigger>
          <TabsTrigger value="financial" className="flex items-center justify-center space-x-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground py-3">
            <CreditCard className="h-4 w-4" />
            <span className="hidden sm:inline">Financeiro</span>
          </TabsTrigger>
          <TabsTrigger value="customers" className="flex items-center justify-center space-x-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground py-3">
            <Target className="h-4 w-4" />
            <span className="hidden sm:inline">Clientes</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewDashboard />
        </TabsContent>

        <TabsContent value="traffic">
          <Card>
            <CardHeader>
              <CardTitle>Analytics de Tráfego</CardTitle>
              <CardDescription>Acesso ao site, origem e comportamento dos usuários</CardDescription>
            </CardHeader>
            <CardContent>
              <TrafficAnalytics />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conversion">
          <Card>
            <CardHeader>
              <CardTitle>Funil de Conversão</CardTitle>
              <CardDescription>Conversão por etapa do processo</CardDescription>
            </CardHeader>
            <CardContent>
              <ConversionFunnel />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financial">
          <Card>
            <CardHeader>
              <CardTitle>Métricas Financeiras</CardTitle>
              <CardDescription>Receita, ticket médio e margem por categoria</CardDescription>
            </CardHeader>
            <CardContent>
              <FinancialMetrics />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers">
          <Card>
            <CardHeader>
              <CardTitle>Analytics de Clientes</CardTitle>
              <CardDescription>CAC, LTV, taxa de cancelamento e atingimento de metas</CardDescription>
            </CardHeader>
            <CardContent>
              <CustomerAnalytics />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdvancedAnalyticsDashboard;