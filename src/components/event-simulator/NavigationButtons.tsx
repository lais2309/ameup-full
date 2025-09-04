
import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface NavigationButtonsProps {
  step: number;
  maxSteps: number;
  loading: boolean;
  onPrev: () => void;
  onNext: () => void;
}

const NavigationButtons = ({ step, maxSteps, loading, onPrev, onNext }: NavigationButtonsProps) => {
  return (
    <div className="flex justify-between mt-8">
      {step > 1 && step !== maxSteps + 1 ? (
        <Button 
          type="button" 
          variant="outline" 
          onClick={onPrev}
          className="group hover:border-primary/30 hover:bg-white transition-all duration-300"
        >
          <ArrowLeft className="mr-2 h-4 w-4 group-hover:text-primary transition-colors" />
          <span className="group-hover:text-primary transition-colors">Voltar</span>
        </Button>
      ) : (
        <div></div>
      )}
      
      {step < maxSteps + 1 ? (
        <Button 
          type="button" 
          onClick={onNext}
          disabled={loading}
          className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary transition-all duration-300"
        >
          {step === maxSteps ? (loading ? "Processando..." : "Finalizar") : "Continuar"}
        </Button>
      ) : null}
    </div>
  );
};

export default NavigationButtons;
