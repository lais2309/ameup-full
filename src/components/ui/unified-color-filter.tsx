
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ColorOption {
  name: string;
  value: string;
  colorCode?: string;
}

interface UnifiedColorFilterProps {
  title: string;
  colors: ColorOption[];
  selectedColors: string[];
  onColorToggle: (color: string) => void;
  maxSelections?: number;
  className?: string;
}

export const UnifiedColorFilter = ({
  title,
  colors,
  selectedColors,
  onColorToggle,
  maxSelections = 2,
  className = ""
}: UnifiedColorFilterProps) => {
  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-medium text-gray-700">{title}</h3>
        {selectedColors.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            {selectedColors.length}/{maxSelections}
          </Badge>
        )}
      </div>
      
      <div className="flex flex-wrap gap-2">
        {colors.map((color) => {
          const isSelected = selectedColors.includes(color.value);
          const isDisabled = !isSelected && selectedColors.length >= maxSelections;
          
          return (
            <Button
              key={color.value}
              variant="outline"
              size="sm"
              disabled={isDisabled}
              onClick={() => onColorToggle(color.value)}
              className={`w-10 h-10 p-0 rounded-full ${
                isSelected
                  ? 'ring-2 ring-primary ring-offset-2'
                  : 'border-gray-300 hover:border-gray-400'
              } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={color.name}
            >
              <div
                className="w-6 h-6 rounded-full"
                style={{ 
                  backgroundColor: color.colorCode,
                  border: color.name === 'Branco' ? '1px solid #ccc' : undefined
                }}
              />
            </Button>
          );
        })}
      </div>
      
      <p className="text-xs text-muted-foreground">
        Selecione até {maxSelections} cores
      </p>
    </div>
  );
};
