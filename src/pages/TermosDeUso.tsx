import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const TermosDeUso = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-gray-50">
        <div className="container mx-auto max-w-4xl px-4">
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5">
              <CardTitle className="text-3xl font-bold text-center text-gray-800">
                TERMO DE USO E POLÍTICA DE PRIVACIDADE DA PLATAFORMA AMEUP
              </CardTitle>
              <p className="text-center text-gray-600 mt-2 font-medium">
                Data de vigência: 05/08/2025
              </p>
              <div className="bg-white/80 p-4 rounded-lg mt-4">
                <p className="text-center text-gray-700">
                  Bem-vindo à AmeUp! Ao utilizar nosso site ou aplicativo, você concorda com os seguintes Termos de Uso e Política de Privacidade. Leia atentamente antes de utilizar nossos serviços.
                </p>
              </div>
            </CardHeader>
            
            <CardContent className="prose max-w-none p-8">
              <div className="space-y-8">
                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">1. OBJETO</h2>
                  <p className="text-gray-700 leading-relaxed">
                    O presente Termo regula o uso da plataforma AmeUp por usuários e fornecedores, definindo as regras para acesso, contratação de serviços e produtos e participação no quadro de fornecedores.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">2. DEFINIÇÕES</h2>
                  <ul className="list-disc pl-6 space-y-3 text-gray-700">
                    <li><strong>Plataforma AmeUp:</strong> aplicação e website utilizados para unificar produtos e serviços relacionados a festas e eventos.</li>
                    <li><strong>Usuário:</strong> pessoa física ou jurídica que utiliza a plataforma para contratar serviços e ou produtos.</li>
                    <li><strong>Fornecedor:</strong> prestador de serviços que oferta produtos e serviços na plataforma.</li>
                  </ul>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">3. CADASTRO</h2>
                  <ul className="list-disc pl-6 space-y-3 text-gray-700">
                    <li><strong>Usuário:</strong> é possível realização da simulação dos serviços e produtos sem realização de cadastro. Para a contratação final na AmeUp, é necessário realizar um cadastro com dados verídicos e atualizados. O usuário é responsável por manter a confidencialidade de sua senha e pelo uso da conta.</li>
                    <li><strong>Fornecedor:</strong> Para que o fornecedor tenha acesso ao painel de gestão, o mesmo deve realizar um cadastro com dados verídicos e atualizados, além de ser um fornecedor validado previamente pela plataforma.</li>
                  </ul>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">4. DIREITOS DO USUÁRIO</h2>
                  
                  <div className="mb-6 bg-blue-50 p-4 rounded-lg">
                    <h3 className="text-lg font-bold mb-3 text-blue-800">Cliente pode:</h3>
                    <ul className="list-disc pl-6 space-y-2 text-gray-700">
                      <li>Acessar seus dados</li>
                      <li>Corrigir ou atualizar informações</li>
                      <li>Solicitar exclusão de dados</li>
                      <li>Ter acesso aos dados do evento vigente e passado</li>
                      <li>Criar, Alterar ou Cancelar o evento</li>
                      <li>Falar com o atendimento da AmeUp e ou com os Fornecedores contratados</li>
                    </ul>
                  </div>

                  <div className="bg-green-50 p-4 rounded-lg">
                    <h3 className="text-lg font-bold mb-3 text-green-800">Fornecedor pode:</h3>
                    <ul className="list-disc pl-6 space-y-2 text-gray-700">
                      <li>Acessar seus dados</li>
                      <li>Corrigir ou atualizar informações</li>
                      <li>Solicitar exclusão de dados</li>
                      <li>Ter acesso ao Painel de Administrador que contém a gestão da sua loja, pedidos e dados analíticos</li>
                      <li>Falar com o atendimento da AmeUp e com os Clientes que contrataram o serviço do fornecedor</li>
                    </ul>
                  </div>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">5. ENCARREGADO DE DADOS (DPO)</h2>
                  <p className="text-gray-700 leading-relaxed">
                    Para dúvidas ou solicitações sobre dados pessoais, entre em contato com nosso atendimento no email{' '}
                    <a href="mailto:relacionamento@ameup.com.br" className="text-primary font-semibold underline hover:text-primary/80">
                      relacionamento@ameup.com.br
                    </a>.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">6. DADOS COLETADOS</h2>
                  <p className="mb-4 text-gray-700">Coletamos:</p>
                  <ul className="list-disc pl-6 space-y-2 mb-6 text-gray-700">
                    <li>Dados cadastrais (nome, e-mail, telefone, CPF/CNPJ, endereço)</li>
                    <li>Dados de navegação (cookies, IP, localização)</li>
                    <li>Dados de pagamento e transação</li>
                  </ul>

                  <h3 className="text-xl font-bold mb-3 text-gray-800">6.1. FINALIDADES</h3>
                  <p className="mb-3 text-gray-700">Seus dados são usados para:</p>
                  <ul className="list-disc pl-6 space-y-2 mb-6 text-gray-700">
                    <li>Criar e gerenciar contas</li>
                    <li>Facilitar contratação de serviços e pagamentos</li>
                    <li>Enviar comunicações, promoções e alertas</li>
                    <li>Personalizar experiências e melhorar a plataforma</li>
                  </ul>

                  <h3 className="text-xl font-bold mb-3 text-gray-800">6.2 COMPARTILHAMENTO DE DADOS</h3>
                  <p className="mb-3 text-gray-700">Podemos compartilhar seus dados com:</p>
                  <ul className="list-disc pl-6 space-y-2 text-gray-700">
                    <li>Fornecedores e parceiros logísticos</li>
                    <li>Processadores de pagamento</li>
                  </ul>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">7. USO DA PLATAFORMA</h2>
                  <p className="text-gray-700 leading-relaxed">
                    O usuário compromete-se a utilizar a plataforma de forma ética, responsável e segura, sendo vedada qualquer conduta que possa prejudicar terceiros ou a própria plataforma.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">8. CONTRATAÇÃO DE SERVIÇOS</h2>
                  <p className="text-gray-700 leading-relaxed">
                    A contratação de serviços é realizada diretamente na plataforma AmeUp, que atua como intermediadora repassando os pagamentos e pedidos. A AmeUp não é responsável por atrasos, cancelamentos ou falhas na execução do serviço contratado. Porém podemos apoiar na intermediação em cenários de grande sensibilidade junto aos fornecedores.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">9. PAGAMENTOS E REEMBOLSOS</h2>
                  <p className="text-gray-700 leading-relaxed">
                    Pagamentos são processados por meio de gateway seguro. Regras de reembolso estão descritas na política de cancelamento publicada no site.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">10. DIREITOS DE PROPRIEDADE</h2>
                  <p className="text-gray-700 leading-relaxed">
                    Todo o conteúdo da plataforma é protegido por direitos autorais. O usuário não está autorizado a copiar, reproduzir ou distribuir qualquer conteúdo sem autorização expressa.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">11. SEGURANÇA DA INFORMAÇÃO</h2>
                  <p className="text-gray-700 leading-relaxed">
                    Adotamos medidas de segurança para proteger seus dados contra acessos não autorizados, uso indevido ou divulgação indevida.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">12. RESPONSABILIDADES</h2>
                  <p className="text-gray-700 leading-relaxed">
                    A AmeUp não se responsabiliza por danos decorrentes de falhas de terceiros, interrupções no sistema ou eventos fora do controle da empresa.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">13. MODIFICAÇÕES</h2>
                  <p className="text-gray-700 leading-relaxed">
                    A AmeUp reserva-se o direito de modificar este termo a qualquer momento. As alterações entrarão em vigor a partir da publicação no site.
                  </p>
                </section>

                <section className="border-l-4 border-primary pl-4">
                  <h2 className="text-2xl font-bold mb-4 text-gray-800">14. LEI APLICÁVEL E FORO</h2>
                  <p className="text-gray-700 leading-relaxed">
                    Este Termo é regido pelas leis brasileiras. Qualquer controvérsia será dirimida no foro da comarca de São Paulo.
                  </p>
                </section>

                <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-6 rounded-lg mt-8 border border-primary/20">
                  <p className="text-center font-semibold text-gray-800 text-lg">
                    Ao continuar usando a plataforma AmeUp, você declara estar ciente e de acordo com os Termos de Uso e esta Política de Privacidade.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default TermosDeUso;
