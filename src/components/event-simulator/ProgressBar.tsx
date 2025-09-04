
import React from "react";

interface ProgressBarProps {
  step: number;
  totalSteps: number;
}

const ProgressBar = ({ step, totalSteps }: ProgressBarProps) => {
  const progress = Math.min((step / totalSteps) * 100, 100);
  
  return (
    <div className="mb-8">
      {step < totalSteps + 1 && (
        <div className="flex justify-between mb-2 text-sm">
          <span className="font-medium text-primary">Passo {step} de {totalSteps}</span>
          <span className="text-muted-foreground">{Math.round(progress)}% completo</span>
        </div>
      )}
      <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden shadow-inner">
        <div 
          className="h-full bg-gradient-to-r from-primary to-amber-400 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
};

export default ProgressBar;
