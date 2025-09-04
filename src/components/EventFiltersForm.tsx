import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface EventFiltersData {
  selectedCategories: string[];
  guestCount: number;
  budget: number;
  date?: Date;
  cep: string;
}

interface EventFiltersFormProps {
  initialData?: EventFiltersData;
  onSubmit: (data: EventFiltersData) => void;
  submitButtonText?: string;
  className?: string;
}

// Categories as shown in the UX design
const categories = [
  { id: "salgados", name: "Salgados", emoji: "🥩" },
  { id: "doces", name: "Doces", emoji: "🍰" },
  { id: "decoracao", name: "Decoração", emoji: "🎈" },
  { id: "descartaveis", name: "Descartáveis", emoji: "🍽️" }
];

const EventFiltersForm = ({ 
  initialData, 
  onSubmit, 
  submitButtonText = "Simule seu evento",
  className = ""
}: EventFiltersFormProps) => {
  // Form state
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialData?.selectedCategories || []);
  const [guestCount, setGuestCount] = useState(initialData?.guestCount ? initialData.guestCount.toString() : "");
  const [budget, setBudget] = useState(initialData?.budget ? initialData.budget.toString() : "");
  const [date, setDate] = useState<Date | undefined>(initialData?.date);
  const [cep, setCep] = useState(initialData?.cep || "");

  // Error states for informative messages
  const [cepError, setCepError] = useState("");
  const [guestCountError, setGuestCountError] = useState("");

  // CEP validation regex - 8 digits with optional hyphen formatting
  const cepRegex = /^[0-9]{5}-?[0-9]{3}$/;
  
  // São Paulo Capital CEP ranges (01000-000 to 19999-999)
  const isSaoPauloCapitalCEP = (cep: string) => {
    const numericCep = cep.replace(/\D/g, '');
    if (numericCep.length !== 8) return false;
    const cepNumber = parseInt(numericCep);
    return cepNumber >= 1000000 && cepNumber <= 19999999;
  };

  // Calculate minimum date (15 days from now)
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 15);
  
  // Dynamic calendar default month logic
  const getCalendarDefaultMonth = () => {
    const d15Date = new Date();
    d15Date.setDate(d15Date.getDate() + 15);
    
    // If no date is selected, always open to D+15 month
    if (!date) {
      return d15Date;
    }
    
    // Calculate days difference between selected date and today
    const today = new Date();
    const selectedDate = new Date(date);
    const daysDiff = Math.ceil((selectedDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    // If selected date is less than 15 days away, still open to D+15 month
    if (daysDiff < 15) {
      return d15Date;
    }
    
    // Otherwise, open to the month of the selected date
    return selectedDate;
  };

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const validateForm = () => {
    if (selectedCategories.length === 0) {
      toast.error("Selecione pelo menos uma categoria");
      return false;
    }
    if (!date) {
      toast.error("Selecione uma data para o evento");
      return false;
    }
    // Only validate CEP if it's provided
    if (cep && !cepRegex.test(cep)) {
      toast.error("Digite um CEP válido");
      return false;
    }
    if (cep && !isSaoPauloCapitalCEP(cep)) {
      toast.error("Atendemos apenas São Paulo Capital");
      return false;
    }
    if (!guestCount || parseInt(guestCount) <= 0) {
      toast.error("Digite um número válido de convidados");
      return false;
    }
    if (parseInt(guestCount) > 60) {
      toast.error("Atendemos até 60 pessoas");
      return false;
    }
    if (!budget || parseInt(budget) <= 0) {
      toast.error("Digite um orçamento válido");
      return false;
    }
    return true;
  };

  const isFormValid = () => {
    return selectedCategories.length > 0 && 
           date && 
           // CEP validation only if provided
           (!cep || (cepRegex.test(cep) && isSaoPauloCapitalCEP(cep))) &&
           guestCount && 
           parseInt(guestCount) > 0 &&
           parseInt(guestCount) <= 60 &&
           budget && 
           parseInt(budget) > 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    const formData: EventFiltersData = {
      selectedCategories,
      guestCount: parseInt(guestCount),
      budget: parseInt(budget),
      date: date!,
      cep
    };

    onSubmit(formData);
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* First Row: CEP, Date, Guests, Budget */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* CEP Field */}
        <div>
          <Label className="text-sm font-medium text-gray-700 mb-2 block">Onde será? (opcional)</Label>
          <Input
            placeholder="00000-000"
            value={cep}
            onChange={(e) => {
              // Remove all non-numeric characters
              const numericValue = e.target.value.replace(/\D/g, '');
              // Limit to 8 digits
              if (numericValue.length <= 8) {
                // Format with hyphen: 00000-000
                let formattedValue = numericValue;
                if (numericValue.length > 5) {
                  formattedValue = numericValue.slice(0, 5) + '-' + numericValue.slice(5);
                }
                setCep(formattedValue);

                // Validate CEP and show error message only if CEP is provided
                if (formattedValue.length === 9 && cepRegex.test(formattedValue)) {
                  if (!isSaoPauloCapitalCEP(formattedValue)) {
                    setCepError("por enquanto atendemos apenas SP Capital");
                  } else {
                    setCepError("");
                  }
                } else if (formattedValue.length > 0) {
                  // Only show error if there's content but it's invalid
                  setCepError("");
                } else {
                  setCepError("");
                }
              }
            }}
            className="w-full"
            maxLength={9}
            type="text"
            inputMode="numeric"
          />
          {cepError && (
            <p className="text-sm text-red-500 mt-1">{cepError}</p>
          )}
        </div>

        {/* Date Field */}
        <div>
          <Label className="text-sm font-medium text-gray-700 mb-2 block">Quando?</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "dd/MM/yyyy") : <span>dd/mm/aaaa</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(date) => date < minDate}
                defaultMonth={getCalendarDefaultMonth()}
                initialFocus
                className="pointer-events-auto"
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Guests Field */}
        <div>
          <Label className="text-sm font-medium text-gray-700 mb-2 block">Convidados</Label>
          <Input
            placeholder="Digite o número"
            value={guestCount}
            onChange={(e) => {
              const value = e.target.value;
              setGuestCount(value);
              
              // Validate guest count and show error message
              if (value && parseInt(value) > 60) {
                setGuestCountError("por enquanto atendemos até 60 pessoas");
              } else {
                setGuestCountError("");
              }
            }}
            className="w-full"
            type="number"
            min="1"
            max="60"
          />
          {guestCountError && (
            <p className="text-sm text-red-500 mt-1">{guestCountError}</p>
          )}
        </div>

        {/* Budget Field */}
        <div>
          <Label className="text-sm font-medium text-gray-700 mb-2 block">Quanto pretende gastar?</Label>
          <Input
            placeholder="Digite o valor em R$"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full"
            type="number"
            min="1"
          />
        </div>
      </div>

      {/* Categories Selection */}
      <div>
        <Label className="text-sm font-medium text-gray-700 mb-3 block">Precisa de apoio com:</Label>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {categories.map((category) => {
            const isSelected = selectedCategories.includes(category.id);
            return (
              <div 
                key={category.id} 
                className={`flex items-center p-3 border rounded-lg transition-all cursor-pointer min-h-[60px] w-full overflow-hidden
                  ${isSelected 
                    ? 'bg-orange-50 border-orange-200 shadow-sm' 
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'}`}
                onClick={() => handleCategoryToggle(category.id)}
              >
                <Checkbox 
                  id={category.id} 
                  checked={isSelected}
                  className={`${isSelected ? 'text-orange-500 border-orange-500' : 'border-gray-400'} flex-shrink-0`}
                  onCheckedChange={() => handleCategoryToggle(category.id)}
                />
                <span className="ml-2 text-lg flex-shrink-0">{category.emoji}</span>
                <Label 
                  htmlFor={category.id}
                  className={`text-sm cursor-pointer ml-2 leading-tight break-words flex-1 max-w-full overflow-hidden text-ellipsis ${isSelected ? 'text-orange-600 font-medium' : 'text-gray-700'}`}
                >
                  {category.name}
                </Label>
              </div>
            );
          })}
        </div>
      </div>

      {/* Submit Button */}
      <div className="text-center pt-4">
        <Button 
          onClick={handleSubmit}
          disabled={!isFormValid()}
          className="bg-black hover:bg-gray-800 text-white px-8 py-3 text-base font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          size="lg"
        >
          {submitButtonText}
        </Button>
      </div>
    </div>
  );
};

export default EventFiltersForm;
