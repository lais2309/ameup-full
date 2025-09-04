
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimeSelectorProps {
  value: string;
  onChange: (time: string) => void;
  className?: string;
}

const TimeSelector = ({ value, onChange, className }: TimeSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);

  // Generate time options in 15-minute intervals, starting from 12:00 through 23:45, then 00:00 to 11:45
  const generateTimeOptions = () => {
    const times: string[] = [];
    
    // Start from 12:00 to 23:45 (afternoon and evening)
    for (let hour = 12; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        times.push(timeString);
      }
    }
    
    // Then add 00:00 to 11:45 (early morning - next day)
    for (let hour = 0; hour < 12; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        times.push(timeString);
      }
    }
    
    return times;
  };

  const timeOptions = generateTimeOptions();

  const formatDisplayTime = (time: string) => {
    if (!time) return "Selecionar horário";
    return time;
  };

  const handleTimeSelect = (selectedTime: string) => {
    onChange(selectedTime);
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          <Clock className="mr-2 h-4 w-4" />
          {formatDisplayTime(value)}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <ScrollArea className="max-h-60">
          <div className="p-2">
            <div className="grid gap-1">
              {timeOptions.map((time) => (
                <Button
                  key={time}
                  variant={value === time ? "default" : "ghost"}
                  className="justify-start h-8 px-2 text-sm"
                  onClick={() => handleTimeSelect(time)}
                >
                  {time}
                </Button>
              ))}
            </div>
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

export default TimeSelector;
