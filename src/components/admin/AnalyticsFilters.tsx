import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { CalendarIcon, Filter, X, Download, TrendingUp, Users, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export interface AnalyticsFilters {
  dateRange: {
    from: Date | undefined;
    to: Date | undefined;
  };
  period: string;
  category: string;
  metric: string;
  minValue?: number;
  maxValue?: number;
}

interface AnalyticsFiltersProps {
  filters: AnalyticsFilters;
  onFiltersChange: (filters: AnalyticsFilters) => void;
  onExport?: () => void;
  isLoading?: boolean;
}

const PREDEFINED_PERIODS = [
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
  { value: '90d', label: 'Últimos 90 dias' },
  { value: '6m', label: 'Últimos 6 meses' },
  { value: '1y', label: 'Último ano' },
  { value: 'custom', label: 'Período personalizado' }
];

const CATEGORIES = [
  { value: 'all', label: 'Todas as categorias' },
  { value: 'buffet', label: 'Buffet' },
  { value: 'decoracao', label: 'Decoração' },
  { value: 'fotografia', label: 'Fotografia' },
  { value: 'musica', label: 'Música' },
  { value: 'seguranca', label: 'Segurança' },
  { value: 'limpeza', label: 'Limpeza' }
];

const METRICS = [
  { value: 'all', label: 'Todas as métricas', icon: TrendingUp },
  { value: 'revenue', label: 'Receita', icon: DollarSign },
  { value: 'users', label: 'Usuários', icon: Users },
  { value: 'conversion', label: 'Conversão', icon: TrendingUp }
];

export function AnalyticsFilters({ 
  filters, 
  onFiltersChange, 
  onExport,
  isLoading = false 
}: AnalyticsFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const updateFilters = (key: keyof AnalyticsFilters, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      dateRange: { from: undefined, to: undefined },
      period: '30d',
      category: 'all',
      metric: 'all',
      minValue: undefined,
      maxValue: undefined
    });
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.period !== '30d') count++;
    if (filters.category !== 'all') count++;
    if (filters.metric !== 'all') count++;
    if (filters.dateRange.from || filters.dateRange.to) count++;
    if (filters.minValue !== undefined || filters.maxValue !== undefined) count++;
    return count;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <Card className="border-dashed">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            <CardTitle className="text-sm">Filtros Avançados</CardTitle>
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {activeFiltersCount}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {onExport && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onExport}
                disabled={isLoading}
                className="gap-2"
              >
                <Download className="h-3 w-3" />
                Exportar
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? 'Recolher' : 'Expandir'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Filtros básicos sempre visíveis */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Período */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Período</Label>
            <Select 
              value={filters.period} 
              onValueChange={(value) => updateFilters('period', value)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PREDEFINED_PERIODS.map(period => (
                  <SelectItem key={period.value} value={period.value}>
                    {period.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Categoria */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Categoria</Label>
            <Select 
              value={filters.category} 
              onValueChange={(value) => updateFilters('category', value)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(category => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Métrica */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Métrica</Label>
            <Select 
              value={filters.metric} 
              onValueChange={(value) => updateFilters('metric', value)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METRICS.map(metric => {
                  const Icon = metric.icon;
                  return (
                    <SelectItem key={metric.value} value={metric.value}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-3 w-3" />
                        {metric.label}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Ações rápidas */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Ações</Label>
            <div className="flex gap-2">
              {activeFiltersCount > 0 && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={clearFilters}
                  className="h-9 gap-1 flex-1"
                >
                  <X className="h-3 w-3" />
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Filtros avançados (expandíveis) */}
        {isExpanded && (
          <>
            <Separator />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Data personalizada */}
              {filters.period === 'custom' && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Período Personalizado</Label>
                  <div className="flex gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="justify-start text-left font-normal flex-1">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.dateRange.from ? (
                            format(filters.dateRange.from, "dd 'de' MMM", { locale: ptBR })
                          ) : (
                            "Data inicial"
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={filters.dateRange.from}
                          onSelect={(date) => updateFilters('dateRange', { 
                            ...filters.dateRange, 
                            from: date 
                          })}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="justify-start text-left font-normal flex-1">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.dateRange.to ? (
                            format(filters.dateRange.to, "dd 'de' MMM", { locale: ptBR })
                          ) : (
                            "Data final"
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={filters.dateRange.to}
                          onSelect={(date) => updateFilters('dateRange', { 
                            ...filters.dateRange, 
                            to: date 
                          })}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              )}

              {/* Filtro por valor */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Filtro por Valor (R$)</Label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      type="number"
                      placeholder="Valor mínimo"
                      value={filters.minValue || ''}
                      onChange={(e) => updateFilters('minValue', 
                        e.target.value ? parseFloat(e.target.value) : undefined
                      )}
                      className="h-9"
                    />
                  </div>
                  <div className="flex-1">
                    <Input
                      type="number"
                      placeholder="Valor máximo"
                      value={filters.maxValue || ''}
                      onChange={(e) => updateFilters('maxValue', 
                        e.target.value ? parseFloat(e.target.value) : undefined
                      )}
                      className="h-9"
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Resumo dos filtros ativos */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            <span className="text-xs text-muted-foreground">Filtros ativos:</span>
            {filters.period !== '30d' && (
              <Badge variant="outline" className="text-xs">
                {PREDEFINED_PERIODS.find(p => p.value === filters.period)?.label}
              </Badge>
            )}
            {filters.category !== 'all' && (
              <Badge variant="outline" className="text-xs">
                {CATEGORIES.find(c => c.value === filters.category)?.label}
              </Badge>
            )}
            {filters.metric !== 'all' && (
              <Badge variant="outline" className="text-xs">
                {METRICS.find(m => m.value === filters.metric)?.label}
              </Badge>
            )}
            {(filters.minValue !== undefined || filters.maxValue !== undefined) && (
              <Badge variant="outline" className="text-xs">
                Valor: R$ {filters.minValue || 0} - R$ {filters.maxValue || '∞'}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
