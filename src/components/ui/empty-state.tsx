import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3, TrendingUp, Users, DollarSign, Calendar, RefreshCw } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({ 
  icon, 
  title, 
  description, 
  action, 
  className = "" 
}: EmptyStateProps) {
  return (
    <Card className={`${className}`}>
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          {icon || <BarChart3 className="h-8 w-8 text-muted-foreground" />}
        </div>
        
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-muted-foreground mb-6 max-w-md">{description}</p>
        
        {action && (
          <Button onClick={action.onClick} variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            {action.label}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

// Estados vazios específicos para analytics
export function NoDataEmptyState({ onRefresh }: { onRefresh?: () => void }) {
  return (
    <EmptyState
      icon={<BarChart3 className="h-8 w-8 text-muted-foreground" />}
      title="Nenhum dado disponível"
      description="Não encontramos dados para o período selecionado. Tente ajustar os filtros ou aguardar mais atividade na plataforma."
      action={onRefresh ? {
        label: "Atualizar dados",
        onClick: onRefresh
      } : undefined}
    />
  );
}

export function NoRevenueEmptyState() {
  return (
    <EmptyState
      icon={<DollarSign className="h-8 w-8 text-amber-500" />}
      title="Nenhuma receita registrada"
      description="Ainda não há eventos pagos no período selecionado. As primeiras vendas aparecerão aqui assim que forem processadas."
    />
  );
}

export function NoUsersEmptyState() {
  return (
    <EmptyState
      icon={<Users className="h-8 w-8 text-blue-500" />}
      title="Nenhum usuário novo"
      description="Não houve novos cadastros no período selecionado. Continue promovendo a plataforma para atrair mais usuários."
    />
  );
}

export function NoEventsEmptyState() {
  return (
    <EmptyState
      icon={<Calendar className="h-8 w-8 text-green-500" />}
      title="Nenhum evento criado"
      description="Não foram criados eventos no período selecionado. Incentive os usuários a criar seus primeiros eventos."
    />
  );
}

export function LoadingError({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      icon={<TrendingUp className="h-8 w-8 text-red-500" />}
      title="Erro ao carregar dados"
      description="Ocorreu um problema ao carregar os dados de analytics. Verifique sua conexão e tente novamente."
      action={{
        label: "Tentar novamente",
        onClick: onRetry
      }}
    />
  );
}
