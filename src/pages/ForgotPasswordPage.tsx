
import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Mail, ArrowLeft } from "lucide-react";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const { resetPassword } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast.error("Por favor, informe seu e-mail");
      return;
    }

    setLoading(true);
    
    try {
      const { error } = await resetPassword(email);
      
      if (error) {
        toast.error("Erro ao enviar e-mail", {
          description: error.message || "Verifique o e-mail informado e tente novamente."
        });
      } else {
        setEmailSent(true);
        toast.success("E-mail enviado com sucesso", {
          description: "Verifique sua caixa de entrada para redefinir sua senha."
        });
      }
    } catch (error: any) {
      toast.error("Ocorreu um erro", {
        description: error.message || "Tente novamente mais tarde."
      });
    }
    
    setLoading(false);
  };

  if (emailSent) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        
        <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
          <div className="container-custom">
            <div className="max-w-md mx-auto">
              <Card className="border-none shadow-md">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl font-bold mb-2 text-green-600">
                    E-mail enviado!
                  </CardTitle>
                  <CardDescription>
                    Enviamos um link para redefinição de senha para o seu e-mail
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                      <Mail className="h-8 w-8 text-green-600" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Verifique sua caixa de entrada e clique no link para redefinir sua senha.
                      O link expira em 1 hora.
                    </p>
                    <div className="pt-4">
                      <Link to="/login">
                        <Button className="w-full">
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Voltar para login
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
        
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
        <div className="container-custom">
          <div className="max-w-md mx-auto">
            <Card className="border-none shadow-md">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold mb-2">
                  Esqueceu sua senha?
                </CardTitle>
                <CardDescription>
                  Informe seu e-mail e enviaremos um link para redefinir sua senha
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                      <Input 
                        id="email" 
                        type="email" 
                        placeholder="seu@email.com" 
                        required 
                        className="pl-10 focus:border-primary transition-colors"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={loading}
                  >
                    {loading ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Enviando...
                      </span>
                    ) : (
                      "Enviar link de redefinição"
                    )}
                  </Button>
                </form>
                
                <div className="mt-6 text-center">
                  <Link 
                    to="/login"
                    className="text-primary font-medium hover:text-primary/80 transition-colors flex items-center justify-center"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Voltar para login
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default ForgotPasswordPage;
