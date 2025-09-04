import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { runPaymentTest } from '@/utils/testPaymentFlow';
import { useToast } from '@/hooks/use-toast';

export default function TestPayment() {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<any>(null);
  const { toast } = useToast();

  const handleRunTest = async () => {
    setIsRunning(true);
    setResults(null);
    
    try {
      console.log('🚀 Iniciando teste do processo de pagamento...');
      const result = await runPaymentTest();
      
      setResults(result);
      
      if (result.success) {
        toast({
          title: "✅ Teste executado com sucesso!",
          description: "Verifique o console e sua caixa de email para os resultados",
        });
      } else {
        toast({
          title: "❌ Erro no teste",
          description: result.error || "Erro desconhecido",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Erro no teste:', error);
      toast({
        title: "❌ Erro no teste",
        description: "Erro ao executar o teste de pagamento",
        variant: "destructive",
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 p-4">
      <div className="max-w-4xl mx-auto pt-20">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-2xl">🧪 Teste do Sistema de Confirmação de Pagamento</CardTitle>
            <CardDescription>
              Este teste irá simular um pagamento e enviar um email de confirmação para <strong>lais.neves23@gmail.com</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-muted/50 rounded-lg">
                <h3 className="font-semibold mb-2">📋 Dados do Teste:</h3>
                <ul className="space-y-1 text-sm">
                  <li>• <strong>Event ID:</strong> d761800f-88c2-4d82-8414-c26bdd07b950</li>
                  <li>• <strong>User ID:</strong> bf310e18-8cbe-47f7-a59b-4adf7677bfb1 (LAIS)</li>
                  <li>• <strong>Email:</strong> lais.neves23@gmail.com</li>
                  <li>• <strong>Valor:</strong> R$ 9.155,31</li>
                  <li>• <strong>Método:</strong> Cartão de Crédito</li>
                </ul>
              </div>
              
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="font-semibold mb-2">🎯 Objetivos do Teste:</h3>
                <ol className="space-y-1 text-sm list-decimal list-inside">
                  <li>Chamar Edge Function <code>process-payment</code></li>
                  <li>Verificar se status muda para "programado"</li>
                  <li>Confirmar envio do email via <code>send-payment-confirmation</code></li>
                  <li>Validar recebimento do email na caixa de entrada</li>
                </ol>
              </div>

              <Button 
                onClick={handleRunTest} 
                disabled={isRunning}
                className="w-full"
                size="lg"
              >
                {isRunning ? '🔄 Executando teste...' : '🚀 Executar Teste Completo'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {results && (
          <Card>
            <CardHeader>
              <CardTitle>📊 Resultados do Teste</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted/50 p-4 rounded-lg text-sm overflow-auto">
                {JSON.stringify(results, null, 2)}
              </pre>
              
              {results.success && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-800 font-semibold">
                    ✅ Teste executado com sucesso! 
                  </p>
                  <p className="text-green-700 text-sm mt-1">
                    Verifique sua caixa de email (e pasta de spam) para o email de confirmação.
                  </p>
                </div>
              )}
              
              {results.error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 font-semibold">
                    ❌ Erro no teste: {results.error}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>📝 Console Logs</CardTitle>
            <CardDescription>
              Abra o Console do navegador (F12) para ver logs detalhados do teste
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}