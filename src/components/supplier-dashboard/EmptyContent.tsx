
import React from "react";
import { Inbox, LucideIcon } from "lucide-react";

export interface EmptyContentProps {
  message: string;
  icon?: React.ReactNode;
}

export const EmptyContent: React.FC<EmptyContentProps> = ({ 
  message = "Nenhum conteúdo disponível.",
  icon 
}) => {
  // Render the icon directly if it's already a ReactNode
  const renderIcon = () => {
    if (icon) {
      return icon;
    }
    return <Inbox className="h-6 w-6" />;
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-gray-50 rounded-lg border border-dashed border-gray-300">
      <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-4">
        {renderIcon()}
      </div>
      <p className="text-gray-500">{message}</p>
    </div>
  );
};

export default EmptyContent;
