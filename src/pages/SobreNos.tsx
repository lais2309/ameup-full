
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const SobreNos = () => {
  const values = [
    {
      title: "Confiança",
      description: "Selecionamos a dedo fornecedores para o seu evento sempre buscando o melhor, assim como você faz."
    },
    {
      title: "Personalização",
      description: "Cada celebração é única. Nosso atendimento entende isso e se adapta a você e suas necessidades."
    },
    {
      title: "Transparência",
      description: "Sem surpresas: tudo é claro, desde os preços até cada etapa do processo."
    },
    {
      title: "Eficiência",
      description: "Prezamos pelo seu tempo, por isso otimizamos tudo para facilitar a sua vida — e claro, sem perder o toque humano."
    },
    {
      title: "Celebração",
      description: "Acreditamos na beleza dos encontros e cuidamos de cada detalhe para que você aproveite de verdade."
    },
    {
      title: "Excelência",
      description: "Buscamos o melhor em cada entrega, porque cada momento seu merece o nosso máximo."
    }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-white">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold mb-8 font-ubuntu">Sobre Nós</h1>
            
            <div className="relative mb-12 rounded-xl overflow-hidden h-[400px]">
              <img 
                src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/sobrenos//Imagem5.jpg" 
                alt="AmeUP Moments" 
                className="w-full h-full object-cover"
              />
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p>A AmeUP nasceu da visão de facilitar e aprimorar a organização de eventos e festas no Brasil, conectando clientes a fornecedores de qualidade de maneira eficiente e personalizada.</p>
              
              <p className="mt-4">Nossa história começou quando identificamos uma lacuna significativa no mercado de eventos: a dificuldade de encontrar fornecedores confiáveis, comparar preços e gerenciar todos os aspectos de uma festa de forma integrada.</p>
              
              <h2 className="text-2xl font-bold mt-8 mb-4 font-ubuntu">Nossa Missão</h2>
              <p>Transformar a organização de eventos em uma experiência tranquila e prazerosa, garantindo que nossos clientes possam focar no que realmente importa: Ter mais tempo para celebrar momentos especiais.</p>
              
              <div className="flex justify-center my-10">
                <img 
                  src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/logo//Logo_sem%20fundo.png" 
                  alt="AME UP Logo" 
                  className="h-32 object-contain"
                />
              </div>
              
              <h2 className="text-2xl font-bold mt-8 mb-6 font-ubuntu">Nossos Valores</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                {values.map((value, index) => (
                  <div key={index} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-xl font-bold mb-3 text-primary">{value.title}</h3>
                    <p className="text-gray-700">{value.description}</p>
                  </div>
                ))}
              </div>
              
              <div className="mt-10 flex justify-center">
                <Link to="/">
                  <Button className="bg-primary hover:bg-primary/90 text-white px-8 py-4 rounded-full">
                    Experimente Agora
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default SobreNos;
