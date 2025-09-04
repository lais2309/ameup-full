import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Clock, User } from 'lucide-react';

interface AuditInfoProps {
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  version?: number;
  isActive?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  compact?: boolean;
}

export const AuditInfo = ({
  createdAt,
  updatedAt,
  createdBy,
  updatedBy,
  version,
  isActive,
  deletedAt,
  deletedBy,
  compact = false
}: AuditInfoProps) => {
  if (compact) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {updatedAt && (
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>
              {formatDistanceToNow(new Date(updatedAt), { 
                addSuffix: true, 
                locale: ptBR 
              })}
            </span>
          </div>
        )}
        {version && version > 1 && (
          <Badge variant="outline" className="text-xs">
            v{version}
          </Badge>
        )}
        {isActive === false && (
          <Badge variant="destructive" className="text-xs">
            Inativo
          </Badge>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2 text-sm text-muted-foreground border-l-2 border-muted pl-4">
      <div className="space-y-1">
        {createdAt && (
          <div className="flex items-center gap-2">
            <span className="font-medium">Criado:</span>
            <span>
              {formatDistanceToNow(new Date(createdAt), { 
                addSuffix: true, 
                locale: ptBR 
              })}
            </span>
            {createdBy && (
              <div className="flex items-center gap-1">
                <User className="h-3 w-3" />
                <span>{createdBy}</span>
              </div>
            )}
          </div>
        )}
        
        {updatedAt && updatedAt !== createdAt && (
          <div className="flex items-center gap-2">
            <span className="font-medium">Atualizado:</span>
            <span>
              {formatDistanceToNow(new Date(updatedAt), { 
                addSuffix: true, 
                locale: ptBR 
              })}
            </span>
            {updatedBy && (
              <div className="flex items-center gap-1">
                <User className="h-3 w-3" />
                <span>{updatedBy}</span>
              </div>
            )}
          </div>
        )}
        
        {deletedAt && (
          <div className="flex items-center gap-2 text-red-600">
            <span className="font-medium">Excluído:</span>
            <span>
              {formatDistanceToNow(new Date(deletedAt), { 
                addSuffix: true, 
                locale: ptBR 
              })}
            </span>
            {deletedBy && (
              <div className="flex items-center gap-1">
                <User className="h-3 w-3" />
                <span>{deletedBy}</span>
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-2">
        {version && (
          <Badge variant="outline" className="text-xs">
            Versão {version}
          </Badge>
        )}
        
        {isActive !== undefined && (
          <Badge 
            variant={isActive ? "default" : "destructive"} 
            className="text-xs"
          >
            {isActive ? "Ativo" : "Inativo"}
          </Badge>
        )}
      </div>
    </div>
  );
};