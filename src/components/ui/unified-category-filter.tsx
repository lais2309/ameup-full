
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface UnifiedCategoryFilterProps {
  title: string;
  items: string[];
  selectedItems: string[];
  onItemToggle: (item: string) => void;
  maxSelections?: number;
  className?: string;
}

export const UnifiedCategoryFilter = ({
  title,
  items,
  selectedItems,
  onItemToggle,
  maxSelections,
  className = ""
}: UnifiedCategoryFilterProps) => {
  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-medium text-gray-700">{title}</h3>
        {selectedItems.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            {selectedItems.length} selecionado{selectedItems.length > 1 ? 's' : ''}
          </Badge>
        )}
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
        {items.map((item) => {
          const isSelected = selectedItems.includes(item);
          const isDisabled = maxSelections && !isSelected && selectedItems.length >= maxSelections;
          
          return (
            <Button
              key={item}
              variant={isSelected ? "default" : "outline"}
              size="sm"
              disabled={isDisabled}
              onClick={() => onItemToggle(item)}
              className={`h-auto py-2 px-3 text-xs font-normal text-center justify-center ${
                isSelected
                  ? 'bg-primary text-primary-foreground border-primary hover:bg-primary/90'
                  : 'bg-background text-foreground border-border hover:bg-accent hover:text-accent-foreground'
              } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span className="truncate">{item}</span>
            </Button>
          );
        })}
      </div>
      
      {maxSelections && (
        <p className="text-xs text-muted-foreground">
          Selecione até {maxSelections} {maxSelections === 1 ? 'opção' : 'opções'}
        </p>
      )}
    </div>
  );
};
