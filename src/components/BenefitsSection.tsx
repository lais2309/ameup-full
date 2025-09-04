
import { Check, Utensils, Cake, Palette, Package } from "lucide-react";

const BenefitsSection = () => {
  // Benefícios reordenados, com os mais atrativos primeiro
  const benefits = [
    "Economia de Tempo e Dinheiro",
    "Rede de Fornecedores Verificados",
    "Agente Pessoal Dedicado",
    "Transparência de Preços",
    "Simulador Inteligente",
    "Gestão Completa"
  ];

  // Categorias que a plataforma apoia (removido Bebidas)
  const categories = [
    { name: "Salgados", icon: <Utensils className="h-8 w-8" /> },
    { name: "Doces", icon: <Cake className="h-8 w-8" /> },
    { name: "Decoração", icon: <Palette className="h-8 w-8" /> },
    { name: "Descartáveis", icon: <Package className="h-8 w-8" /> }
  ];

  return (
    <section className="py-8 sm:py-12">
      <div className="container-custom">
        <div className="bg-lime/10 rounded-3xl p-6 sm:p-8 md:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-center">
            <div className="order-2 lg:order-1 col-span-2">
              <h2 className="text-2xl sm:text-3xl md:text-4xl mb-4 sm:mb-6 font-ubuntu">Por que escolher a AmeUp?</h2>
              <p className="text-base sm:text-lg mb-6 sm:mb-8">
                Nossa plataforma facilita a organização de eventos, economizando seu tempo e esforço, enquanto garante fornecedores confiáveis
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-start p-3 border border-gray-200 rounded-lg bg-white/80 shadow-sm">
                    <div className="mr-2 sm:mr-3 text-lime">
                      <Check className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative order-1 lg:order-2 mb-6 lg:mb-0 flex justify-center">
              <img 
                src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/logo//Logo_sem%20fundo.png" 
                alt="AmeUp Logo" 
                className="w-[100%] h-auto object-contain transform translate-y-[-15px]"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BenefitsSection;
