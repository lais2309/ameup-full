
import { useState } from "react";
import { Clock } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface TimeSelectionCardProps {
  title: string;
  subtitle?: string;
  value: string;
  onChange: (time: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  className?: string;
  hasError?: boolean;
  errorMessage?: string;
}

const TimeSelectionCard = ({
  title,
  subtitle,
  value,
  onChange,
  placeholder = "Selecionar horário",
  icon,
  className,
  hasError = false,
  errorMessage
}: TimeSelectionCardProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value);

  // Generate time options in 30-minute intervals, starting from 12:00 through 23:30, then 00:00 to 11:30
  const generateTimeOptions = () => {
    const times: string[] = [];

    // Start from 12:00 to 23:30 (afternoon and evening)
    for (let hour = 12; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        times.push(timeString);
      }
    }

    // Then add 00:00 to 11:30 (early morning - next day)
    for (let hour = 0; hour < 12; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        times.push(timeString);
      }
    }
    
    return times;
  };

  const timeOptions = generateTimeOptions();

  const validateTimeFormat = (time: string): boolean => {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  };

  const handleTimeSelect = (selectedTime: string) => {
    setInputValue(selectedTime);
    onChange(selectedTime);
    setIsOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    // Auto-validate and update if valid
    if (validateTimeFormat(newValue)) {
      onChange(newValue);
    }
  };

  const handleInputBlur = () => {
    if (validateTimeFormat(inputValue)) {
      onChange(inputValue);
    } else if (inputValue && !validateTimeFormat(inputValue)) {
      // Reset to previous valid value if invalid
      setInputValue(value);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (validateTimeFormat(inputValue)) {
        onChange(inputValue);
      }
    }
  };

  return (
    <div className={cn("bg-white rounded-2xl border border-gray-200 p-4 transition-all duration-200 hover:shadow-md flex-1 min-w-0", hasError && "border-red-300 bg-red-50/30", className)}>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          {icon && <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
              {icon}
            </div>}
          <div className="flex-1 min-w-0">
            <Label className={cn("text-sm font-semibold text-gray-900 block truncate", hasError && "text-red-700")}>
              {title}
            </Label>
            {subtitle}
          </div>
        </div>

        <div className="relative">
          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <div className="relative">
                <Input 
                  value={inputValue} 
                  onChange={handleInputChange} 
                  onBlur={handleInputBlur} 
                  onKeyPress={handleKeyPress} 
                  placeholder={placeholder} 
                  className={cn(
                    "w-full h-10 pl-10 pr-4 text-sm border-2 rounded-xl transition-all", 
                    hasError ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-gray-300 focus:border-primary/50", 
                    value && "border-primary/30 bg-primary/5"
                  )} 
                />
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0 hover:bg-gray-100" 
                  onClick={() => setIsOpen(!isOpen)}
                >
                  <Clock className="h-3 w-3 text-gray-600" />
                </Button>
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4" align="center" sideOffset={8}>
              <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-700">
                  Selecione um horário
                </Label>
                <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                  {timeOptions.map(time => (
                    <Button 
                      key={time} 
                      variant={value === time ? "default" : "outline"} 
                      size="sm" 
                      className={cn(
                        "h-10 text-sm font-medium transition-all", 
                        value === time ? "bg-primary text-primary-foreground shadow-md border-primary" : "hover:bg-gray-50 hover:border-gray-300"
                      )} 
                      onClick={() => handleTimeSelect(time)}
                    >
                      {time}
                    </Button>
                  ))}
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <p className="text-xs text-gray-500">
                    Ou digite o horário diretamente no campo acima (formato: HH:MM)
                  </p>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {hasError && errorMessage && (
          <p className="text-red-600 text-sm font-medium flex items-center gap-2">
            <Clock className="h-4 w-4" />
            {errorMessage}
          </p>
        )}
        
        {inputValue && !validateTimeFormat(inputValue) && (
          <p className="text-amber-600 text-sm font-medium flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Formato inválido. Use HH:MM (ex: 14:30)
          </p>
        )}
      </div>
    </div>
  );
};

export default TimeSelectionCard;
