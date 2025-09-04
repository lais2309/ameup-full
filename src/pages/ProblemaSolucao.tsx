
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const ProblemaSolucao = () => {
  const problemItems = [
    "Dificuldade em encontrar fornecedores confiáveis e verificados",
    "Processo de orçamento lento e complicado, exigindo contatos individuais",
    "Falta de transparência nos preços e qualidade dos serviços",
    "Coordenação complexa entre múltiplos fornecedores"
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-white">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-4xl font-bold mb-6 font-ubuntu">Problema que Vamos Resolver</h1>
            
            <p className="text-lg mb-8">
              Organizar uma festa ou evento no Brasil é tradicionalmente um processo estressante, fragmentado e ineficiente
            </p>
            
            <div className="flex flex-col md:flex-row gap-8 items-center mb-10">
              <div className="md:w-1/2">
                <div className="relative rounded-2xl overflow-hidden shadow-lg">
                  <img 
                    src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/oproblema//imagem1.jpg" 
                    alt="Pessoa com preocupações" 
                    className="w-full h-auto aspect-square object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                </div>
              </div>
              <div className="md:w-1/2">
                <div className="space-y-3">
                  {problemItems.map((item, index) => (
                    <div 
                      key={index}
                      className="p-4 rounded-xl bg-[#FB583A] text-white shadow-sm"
                    >
                      <p>{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <h2 className="text-2xl font-bold mt-8 mb-4 font-ubuntu">Resultados da Nossa Pesquisa</h2>
              <p className="text-lg font-medium mb-6">Em entrevista realizada com clientes:</p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                <div className="bg-white rounded-xl p-6 shadow-md text-center">
                  <div className="text-5xl font-bold text-primary mb-4">59%</div>
                  <h3 className="text-lg font-medium mb-2">Desistiram de realizar um evento / festa</h3>
                  <p className="text-sm text-gray-600">dado a complexidade envolvida</p>
                </div>
                
                <div className="bg-white rounded-xl p-6 shadow-md text-center">
                  <div className="text-5xl font-bold text-primary mb-4">57%</div>
                  <h3 className="text-lg font-medium mb-2">Dos sentimentos apontados no ato que decidem realizar um evento</h3>
                  <p className="text-sm text-gray-600">são negativos</p>
                </div>
                
                <div className="bg-white rounded-xl p-6 shadow-md text-center">
                  <div className="text-5xl font-bold text-primary mb-4">43%</div>
                  <h3 className="text-lg font-medium mb-2">Dos clientes possuem muitas dúvidas</h3>
                  <p className="text-sm text-gray-600">de qual fornecedor escolher</p>
                </div>
              </div>
              
              <p className="mb-6">
                Esta complexidade no processo de organização de eventos impacta diretamente o crescimento do setor, limitando o potencial de negócios tanto para fornecedores quanto para os próprios consumidores que acabam desistindo de realizar seus eventos.
              </p>
              
              <h2 className="text-2xl font-bold mt-8 mb-4 font-ubuntu">Impacto</h2>
              
              <p>Com a AmeUP, transformamos a organização de eventos em uma experiência prazerosa:</p>
              
              <ul className="list-disc pl-6 mt-4">
                <li className="mb-2">Redução de até 70% no tempo gasto na organização</li>
                <li className="mb-2">Economia média de 15-30% no orçamento total</li>
                <li className="mb-2">Aumento significativo na satisfação e tranquilidade dos clientes</li>
                <li className="mb-2">Maior visibilidade e oportunidades para fornecedores qualificados</li>
                <li>Contribuição para a formalização e profissionalização do setor</li>
              </ul>
              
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

export default ProblemaSolucao;
