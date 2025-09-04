import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Package, TrendingUp, DollarSign, Target } from 'lucide-react';

const CategoryPerformance = () => {
  const { data: categoryData, isLoading } = useQuery({
    queryKey: ['category-performance'],
    queryFn: async () => {
      // Get events with category data
      const { data: events } = await supabase
        .from('events')
        .select('*')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Get simulations for demand analysis
      const { data: simulations } = await supabase
        .from('event_simulations')
        .select('*')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Get tax information for margin calculation
      const { data: taxes } = await supabase
        .from('tax_checkout')
        .select('*');

      const platformTax = taxes?.[0]?.tax_platform || 0.05;

      // Analyze categories from events
      const categoryStats = new Map<string, {
        revenue: number;
        events: number;
        margin: number;
        avgTicket: number;
        demand: number; // From simulations
      }>();

      // Process events
      events?.forEach(event => {
        if (event.selected_suppliers && typeof event.selected_suppliers === 'object') {
          Object.keys(event.selected_suppliers).forEach(category => {
            const current = categoryStats.get(category) || {
              revenue: 0,
              events: 0,
              margin: 0,
              avgTicket: 0,
              demand: 0
            };
            
            current.revenue += event.total_value || 0;
            current.events += 1;
            current.margin += (event.total_value || 0) * platformTax;
            
            categoryStats.set(category, current);
          });
        }
      });

      // Process simulations for demand
      simulations?.forEach(simulation => {
        if (simulation.selected_suppliers && typeof simulation.selected_suppliers === 'object') {
          Object.keys(simulation.selected_suppliers).forEach(category => {
            const current = categoryStats.get(category) || {
              revenue: 0,
              events: 0,
              margin: 0,
              avgTicket: 0,
              demand: 0
            };
            
            current.demand += 1;
            categoryStats.set(category, current);
          });
        }
      });

      // Calculate avg ticket and conversion rate for each category
      const categoryPerformance = Array.from(categoryStats.entries()).map(([category, stats]) => {
        const avgTicket = stats.events > 0 ? stats.revenue / stats.events : 0;
        const conversionRate = stats.demand > 0 ? (stats.events / stats.demand) * 100 : 0;
        const marginPercent = stats.revenue > 0 ? (stats.margin / stats.revenue) * 100 : 0;
        
        return {
          category: category.charAt(0).toUpperCase() + category.slice(1),
          revenue: stats.revenue,
          events: stats.events,
          margin: stats.margin,
          avgTicket,
          demand: stats.demand,
          conversionRate,
          marginPercent
        };
      });

      // Sort by revenue
      categoryPerformance.sort((a, b) => b.revenue - a.revenue);

      return {
        categories: categoryPerformance,
        totalRevenue: categoryPerformance.reduce((sum, cat) => sum + cat.revenue, 0),
        totalMargin: categoryPerformance.reduce((sum, cat) => sum + cat.margin, 0),
        totalEvents: categoryPerformance.reduce((sum, cat) => sum + cat.events, 0)
      };
    },
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });

  if (isLoading) {
    return <div className="text-center">Carregando performance por categoria...</div>;
  }

  if (!categoryData || categoryData.categories.length === 0) {
    return <div className="text-center text-muted-foreground">Nenhum dado de categoria disponível</div>;
  }

  const { categories, totalRevenue, totalMargin, totalEvents } = categoryData;
  const colors = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', '#8884d8', '#82ca9d', '#ffc658', '#ff7300'];

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              {totalEvents} eventos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Margem Total</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {totalMargin.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              {((totalMargin / totalRevenue) * 100).toFixed(1)}% da receita
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categorias Ativas</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length}</div>
            <p className="text-xs text-muted-foreground">
              Categorias com vendas
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Category Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Receita por Categoria</CardTitle>
            <CardDescription>Distribuição da receita entre categorias</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ category, revenue }) => 
                      `${category} R$ ${(revenue / 1000).toFixed(0)}k`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="revenue"
                  >
                    {categories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [`R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Receita']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Conversion Rate by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Taxa de Conversão por Categoria</CardTitle>
            <CardDescription>Conversão de simulação para evento</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={(value) => `${value}%`} />
                  <YAxis dataKey="category" type="category" width={80} />
                  <Tooltip 
                    formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Taxa de Conversão']}
                  />
                  <Bar dataKey="conversionRate" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Category Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Detalhada por Categoria</CardTitle>
          <CardDescription>Métricas completas de cada categoria</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {categories.map((category, index) => (
              <div key={category.category} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Badge 
                      variant={index === 0 ? 'default' : 'secondary'}
                      className="text-sm"
                    >
                      #{index + 1}
                    </Badge>
                    <h3 className="text-lg font-semibold">{category.category}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary">
                      R$ {category.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {((category.revenue / totalRevenue) * 100).toFixed(1)}% do total
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-muted rounded">
                    <div className="text-lg font-bold">{category.events}</div>
                    <div className="text-xs text-muted-foreground">Eventos</div>
                  </div>
                  
                  <div className="text-center p-3 bg-muted rounded">
                    <div className="text-lg font-bold">
                      R$ {category.avgTicket.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                    </div>
                    <div className="text-xs text-muted-foreground">Ticket Médio</div>
                  </div>
                  
                  <div className="text-center p-3 bg-muted rounded">
                    <div className="text-lg font-bold">
                      R$ {category.margin.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs text-muted-foreground">Margem</div>
                  </div>
                  
                  <div className="text-center p-3 bg-muted rounded">
                    <div className="text-lg font-bold">{category.conversionRate.toFixed(1)}%</div>
                    <div className="text-xs text-muted-foreground">Conversão</div>
                  </div>
                </div>

                {/* Performance Indicators */}
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Performance da Categoria</span>
                    <span className="font-medium">
                      {category.conversionRate >= 20 ? 'Excelente' : 
                       category.conversionRate >= 10 ? 'Boa' : 'Precisa Melhorar'}
                    </span>
                  </div>
                  <Progress 
                    value={Math.min(category.conversionRate * 2, 100)} 
                    className="h-2" 
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CategoryPerformance;