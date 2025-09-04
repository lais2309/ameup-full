import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { useCPFMask } from "@/hooks/useCPFMask";
import { useCNPJMask } from "@/hooks/useCNPJMask";

interface TaxIdFormData {
  documentType: "cpf" | "cnpj";
  documentValue: string;
}

interface TaxIdFormProps {
  onSubmit: (data: { taxId: string; documentType: "cpf" | "cnpj" }) => void;
  isLoading?: boolean;
}

export const TaxIdForm = ({ onSubmit, isLoading = false }: TaxIdFormProps) => {
  const [documentType, setDocumentType] = useState<"cpf" | "cnpj">("cpf");
  
  const cpfMask = useCPFMask();
  const cnpjMask = useCNPJMask();
  
  const currentMask = documentType === "cpf" ? cpfMask : cnpjMask;
  const validation = currentMask.getValidationStatus();

  const handleDocumentTypeChange = (value: string) => {
    const newType = value as "cpf" | "cnpj";
    setDocumentType(newType);
    
    // Reset the document value when changing type
    cpfMask.setValue("");
    cnpjMask.setValue("");
  };

  const handleDocumentValueChange = (value: string) => {
    currentMask.handleChange(value);
  };

  const isFormValid = validation?.isValid && currentMask.isComplete;

  const handleFormSubmit = () => {
    if (isFormValid) {
      const cleanValue = currentMask.value.replace(/\D/g, '');
      onSubmit({
        taxId: cleanValue,
        documentType: documentType
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Documento para Pagamento PIX
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label className="text-sm font-medium mb-3 block">
            Tipo de Documento
          </Label>
          <RadioGroup
            value={documentType}
            onValueChange={handleDocumentTypeChange}
            className="flex gap-6"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="cpf" id="cpf" />
              <Label htmlFor="cpf" className="cursor-pointer">
                CPF (Pessoa Física)
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="cnpj" id="cnpj" />
              <Label htmlFor="cnpj" className="cursor-pointer">
                CNPJ (Pessoa Jurídica)
              </Label>
            </div>
          </RadioGroup>
        </div>

        <div className="space-y-2">
          <Label htmlFor="document" className="text-sm font-medium">
            {documentType === "cpf" ? "CPF" : "CNPJ"}
          </Label>
          <Input
            id="document"
            type="text"
            placeholder={documentType === "cpf" ? "000.000.000-00" : "00.000.000/0000-00"}
            value={currentMask.value}
            onChange={(e) => handleDocumentValueChange(e.target.value)}
            className="text-base"
            maxLength={documentType === "cpf" ? 14 : 18}
          />
          
          {/* Validation feedback */}
          {currentMask.value && validation && (
            <div className={`flex items-center gap-2 text-sm ${
              validation.isValid ? 'text-green-600' : 'text-red-600'
            }`}>
              {validation.isValid ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              <span>{validation.message}</span>
            </div>
          )}
        </div>

        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">Por que precisamos do seu documento?</h4>
          <p className="text-sm text-blue-800">
            O CPF ou CNPJ é obrigatório para gerar o PIX de acordo com as regulamentações do Banco Central.
            Seus dados ficam seguros e não são compartilhados.
          </p>
        </div>

        <Button
          onClick={handleFormSubmit}
          disabled={!isFormValid || isLoading}
          className="w-full"
          size="lg"
        >
          {isLoading ? "Processando..." : "Continuar Pagamento PIX"}
        </Button>
      </CardContent>
    </Card>
  );
};