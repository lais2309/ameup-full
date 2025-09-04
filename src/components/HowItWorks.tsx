
import React from "react";

const HowItWorks = () => {
  const steps = [
    {
      number: 1,
      title: "Conte sobre seu evento",
      description: "Informe a data, orçamento, número de convidados e onde acontecerá. Cuidamos do resto com você",
      image: "https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-1.jpg"
    },
    {
      number: 2,
      title: "Acesse as recomendações",
      description: "Apresentaremos, por categoria, as melhores opções para seu evento de acordo com os detalhes informados por você",
      image: "https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-2.jpg"
    },
    {
      number: 3,
      title: "Escolha e pague com facilidade",
      description: "Selecione os fornecedores ideais e finalize tudo direto pela AmeUp, de forma simples e segura",
      image: "https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-3.jpg"
    },
    {
      number: 4,
      title: "Agora é só curtir",
      description: "Curta sem preocupações! Nós cuidamos de cada detalhe antes, durante e depois da festa",
      image: "https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-4.jpg"
    }
  ];

  return (
    <section className="py-8 sm:py-12 bg-white">
      <div className="container-custom">
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-ubuntu">Como a AmeUp Funciona</h2>
          <p className="text-base sm:text-lg text-muted-foreground px-4 sm:px-0">
            Somos sua aliada para organizar festas de forma simples, confiável e inesquecível
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 mb-10 sm:mb-16">
          {steps.map((step) => (
            <div 
              key={step.number} 
              className="flex flex-col items-center p-4 sm:p-6 border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-all"
            >
              <div className="mb-4 w-full h-48 overflow-hidden rounded-lg">
                <img 
                  src={step.image} 
                  alt={`Passo ${step.number}: ${step.title}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-primary font-medium text-lg mb-2">{`Passo ${step.number}`}</div>
              <h3 className="text-xl font-semibold mb-3 text-center font-ubuntu">{step.title}</h3>
              <p className="text-sm sm:text-base text-muted-foreground text-center">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
