
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CheckCircle } from "lucide-react";

const HowItWorksPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow">
        <div className="bg-gradient-to-b from-accent/30 to-white py-16 md:py-24">
          <div className="container-custom">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="heading-1 mb-6">Como a AmeUp Funciona</h1>
              <p className="text-xl text-muted-foreground">
                Somos sua aliada para organizar festas de forma simples, confiável e inesquecível
              </p>
            </div>
          </div>
        </div>
        
        <div className="py-16">
          <div className="container-custom">
            <div className="max-w-4xl mx-auto">
              <div className="space-y-16">
                {/* Passo 1 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="order-2 md:order-1">
                    <div className="inline-block bg-primary/10 text-primary text-sm font-semibold px-3 py-1 rounded-full mb-4">
                      Passo 1
                    </div>
                    <h2 className="text-2xl font-bold mb-4">Conte sobre seu evento</h2>
                    <p className="text-muted-foreground mb-6">
                      Informe a data, orçamento, número de convidados e onde acontecerá. Cuidamos do resto com você
                    </p>
                    <ul className="space-y-2">
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Diversos tipos de eventos disponíveis</span>
                      </li>
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Personalização conforme suas necessidades</span>
                      </li>
                    </ul>
                  </div>
                  <div className="order-1 md:order-2 flex justify-center">
                    <div className="relative w-full h-64 md:h-80">
                      <div className="absolute -z-10 w-48 h-48 bg-primary/20 rounded-full top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
                      <img 
                        src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-1.jpg" 
                        alt="Definição de evento"
                        className="rounded-2xl shadow-lg object-cover w-full h-full"
                      />
                    </div>
                  </div>
                </div>
                
                {/* Passo 2 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="flex justify-center">
                    <div className="relative w-full h-64 md:h-80">
                      <div className="absolute -z-10 w-48 h-48 bg-secondary/20 rounded-full top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
                      <img 
                        src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-2.jpg" 
                        alt="Conexão com nosso agente"
                        className="rounded-2xl shadow-lg object-cover w-full h-full"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="inline-block bg-secondary/10 text-secondary text-sm font-semibold px-3 py-1 rounded-full mb-4">
                      Passo 2
                    </div>
                    <h2 className="text-2xl font-bold mb-4">Acesse as recomendações</h2>
                    <p className="text-muted-foreground mb-6">
                      Apresentaremos, por categoria, as melhores opções para seu evento de acordo com os detalhes informados por você
                    </p>
                    <ul className="space-y-2">
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-secondary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Atendimento personalizado</span>
                      </li>
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-secondary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Recomendações inteligentes de acordo com seu perfil</span>
                      </li>
                    </ul>
                  </div>
                </div>
                
                {/* Passo 3 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="order-2 md:order-1">
                    <div className="inline-block bg-primary/10 text-primary text-sm font-semibold px-3 py-1 rounded-full mb-4">
                      Passo 3
                    </div>
                    <h2 className="text-2xl font-bold mb-4">Escolha e pague com facilidade</h2>
                    <p className="text-muted-foreground mb-6">
                      Selecione os fornecedores ideais e finalize tudo direto pela AmeUP, de forma simples e segura
                    </p>
                    <ul className="space-y-2">
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Pagamento seguro e direto pela plataforma</span>
                      </li>
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Garantia de serviço</span>
                      </li>
                    </ul>
                  </div>
                  <div className="order-1 md:order-2 flex justify-center">
                    <div className="relative w-full h-64 md:h-80">
                      <div className="absolute -z-10 w-48 h-48 bg-primary/20 rounded-full top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
                      <img 
                        src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-3.jpg" 
                        alt="Pagamento seguro"
                        className="rounded-2xl shadow-lg object-cover w-full h-full"
                      />
                    </div>
                  </div>
                </div>
                
                {/* Passo 4 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="flex justify-center">
                    <div className="relative w-full h-64 md:h-80">
                      <div className="absolute -z-10 w-48 h-48 bg-secondary/20 rounded-full top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
                      <img 
                        src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/passoapasso//Passo-4.jpg" 
                        alt="Celebração do evento"
                        className="rounded-2xl shadow-lg object-cover w-full h-full"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="inline-block bg-secondary/10 text-secondary text-sm font-semibold px-3 py-1 rounded-full mb-4">
                      Passo 4
                    </div>
                    <h2 className="text-2xl font-bold mb-4">Agora é só curtir</h2>
                    <p className="text-muted-foreground mb-6">
                      Curta sem preocupações! Nós cuidamos de cada detalhe antes, durante e depois da festa                    </p>
                    <ul className="space-y-2">
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-secondary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Momentos memoráveis sem estresse</span>
                      </li>
                      <li className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-secondary mr-2 flex-shrink-0 mt-0.5" />
                        <span>Suporte completo durante todo o evento</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              
              <div className="mt-16 pt-8 border-t border-gray-200">
                <h2 className="text-2xl font-bold mb-6 text-center">Perguntas Frequentes</h2>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Como a AmeUp seleciona os fornecedores parceiros?</h3>
                    <p className="text-muted-foreground">
                      Todos os fornecedores passam por um processo rigoroso de verificação que inclui análise de documentação, histórico de serviços, avaliações de clientes anteriores e validação de qualidade
                    </p>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Preciso pagar para usar a plataforma?</h3>
                    <p className="text-muted-foreground">
                      Não, o uso da plataforma é totalmente gratuito para clientes. Nossa receita vem de uma pequena comissão sobre os serviços contratados através da plataforma
                    </p>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Os valores do simulador são exatos?</h3>
                    <p className="text-muted-foreground">
                      Sim, os valores apresentados no simulador são exatamente iguais aos que serão cobrados. Trabalhamos com transparência total para que você possa planejar seu evento sem surpresas
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default HowItWorksPage;
