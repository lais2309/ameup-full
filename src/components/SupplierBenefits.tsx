
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

interface SupplierBenefitsProps {
  onCadastrarClick?: () => void;
}

const SupplierBenefits = ({ onCadastrarClick }: SupplierBenefitsProps) => {
  const benefits = [
    {
      title: "Atraia mais clientes com menos esforço",
      description: "Alcance quem está pronto para contratar. Com a AmeUp, seu negócio ganha visibilidade qualificada e se conecta diretamente com clientes prontos para fechar.",
      icon: "🚀"
    },
    {
      title: "Pare de fazer propostas manuais",
      description: "Com a AmeUp você elimina a necessidade de realizar propostas manuais para cada cliente, nós fazemos isso para você.",
      icon: "💰"
    },
    {
      title: "Gestão simplificada em um só lugar",
      description: "Organize seus pedidos, pagamentos e comunicações com facilidade. Menos tempo em planilhas, mais tempo para focar no atendimento e na produção.",
      icon: "⚙️"
    },
    {
      title: "Foque no que faz de melhor — a gente cuida do resto",
      description: "Conheça seu cliente para evoluir cada vez mais no seu negócio. Com a AmeUp você tem acesso a um painel de perfil e comportamento do cliente que fechou com você.",
      icon: "🎯"
    }
  ];

  const planoFeatures = [
    "Sua loja na AmeUp",
    "Gestão da loja e dos pedidos",
    "Chat de atendimento com o cliente",
    "Gestão financeira",
    "Análise de perfil e comportamento do usuário que compra com você"
  ];

  return (
    <section className="py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-12">
          <div className="max-w-md mx-auto relative flex justify-center">
            <img 
              src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/fornecedor//Captura%20de%20tela%202025-05-07%20183044.png" 
              alt="Logo AmeUp"
              className="h-80 w-auto object-contain mb-8 mx-auto shadow-xl rounded-xl" 
              loading="lazy"
            />
          </div>
        </div>
        
        <div className="text-center mb-12 mt-16">
          <h2 className="text-3xl font-bold mb-4">Por que ser um fornecedor AmeUp?</h2>
          <p className="text-lg text-muted-foreground">
            Faça parte da nossa rede de fornecedores confiáveis e amplie seu negócio
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {benefits.map((benefit, index) => (
            <Card
              key={index}
              className="rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all overflow-hidden"
            >
              <CardContent className="p-8">
                <div className="mb-4 text-4xl">
                  {benefit.icon}
                </div>
                <h3 className="text-xl font-semibold mb-3">{benefit.title}</h3>
                <p className="text-muted-foreground">{benefit.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="mt-16">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold">Plano</h2>
          </div>
          
          <div className="max-w-md mx-auto">
            <Card className="rounded-xl shadow-md border-0 overflow-hidden">
              <CardContent className="p-0">
                <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-8 text-center">
                  <h3 className="text-2xl font-bold mb-2">Comissão sobre pedidos</h3>
                  <p className="text-4xl font-bold text-primary">5%</p>
                </div>
                
                <div className="p-8">
                  <h4 className="text-lg font-semibold mb-4">Tudo o que sua loja terá ao fazer parte:</h4>
                  <ul className="space-y-4">
                    {planoFeatures.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <Check className="h-5 w-5 text-primary mr-2 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <div className="mt-8">
                    <Button 
                      onClick={onCadastrarClick}
                      className="w-full bg-[#92D050] hover:bg-[#92D050]/90 text-white px-6 py-3 rounded-full text-lg transition-all"
                    >
                      Cadastre sua Loja e Venda Mais!
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SupplierBenefits;
