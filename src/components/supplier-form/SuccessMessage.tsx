
import { Button } from "@/components/ui/button";
import { CheckCircle, ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

interface SuccessMessageProps {
  onReset: () => void;
}

const SuccessMessage = ({ onReset }: SuccessMessageProps) => {
  return (
    <Card className="max-w-2xl mx-auto text-center">
      <CardContent className="pt-10 pb-10">
        <div className="flex justify-center mb-6">
          <div className="bg-lime/20 rounded-full p-4">
            <CheckCircle className="h-12 w-12 text-lime" />
          </div>
        </div>
        <CardTitle className="text-2xl mb-4">Cadastro Recebido!</CardTitle>
        <CardDescription className="text-base mb-6">
          Obrigado pelo seu interesse em ser um fornecedor na AmeUP. Nossa equipe analisará suas informações e entrará em contato em até 48 horas
        </CardDescription>
        
        <div className="mt-8 border-t pt-6">
          <h3 className="text-lg font-semibold mb-4">Próximas etapas:</h3>
          <ul className="space-y-3 text-left max-w-md mx-auto">
            <li className="flex items-start">
              <ChevronRight className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
              <span>Nossa equipe avaliará sua solicitação em até 48 horas</span>
            </li>
            <li className="flex items-start">
              <ChevronRight className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
              <span>Entraremos em contato para agendar uma breve entrevista</span>
            </li>
            <li className="flex items-start">
              <ChevronRight className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
              <span>Você receberá acesso à plataforma e ao treinamento</span>
            </li>
            <li className="flex items-start">
              <ChevronRight className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
              <span>Sua loja estará ativa e pronta para receber pedidos!</span>
            </li>
          </ul>
        </div>
        
        <Button onClick={onReset} className="rounded-full mt-8">
          Enviar outro cadastro
        </Button>
      </CardContent>
    </Card>
  );
};

export default SuccessMessage;
