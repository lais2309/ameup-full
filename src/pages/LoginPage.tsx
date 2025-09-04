import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Mail, Lock, User, Eye, EyeOff, Phone } from "lucide-react";

const LoginPage = () => {
  const [isLoginView, setIsLoginView] = useState(true);
  const [loading, setLoading] = useState(false);
  const { signIn, signUp, signInWithProvider, user, userRole } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Form fields
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  
  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Get redirect parameter and decode it
  const getRedirectUrl = () => {
    const redirectParam = searchParams.get('redirect');
    if (redirectParam) {
      try {
        return decodeURIComponent(redirectParam);
      } catch (error) {
        console.error('Error decoding redirect parameter:', error);
        return "/";
      }
    }
    return "/";
  };
  
  // If user is already logged in, redirect to appropriate page
  if (user && userRole) {
    const origin = searchParams.get('from') || 'home';
    let redirectUrl = '/';
    
    if (userRole === 'admin') {
      redirectUrl = '/admin';
    } else if (userRole === 'supplier') {
      redirectUrl = '/fornecedor/painel';
    } else if (userRole === 'client') {
      redirectUrl = origin === 'home' ? '/meus-eventos' : '/';
    }
    
    return <Navigate to={redirectUrl} />;
  }
  
  // Validation for registration
  const emailsMatch = email === confirmEmail;
  const passwordsMatch = password === confirmPassword;
  const isRegistrationValid = !isLoginView && emailsMatch && passwordsMatch && email && password && fullName.trim() && phone.trim();
  const isFormValid = isLoginView || isRegistrationValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (isLoginView) {
        // Handle login
        const origin = searchParams.get('from') || 'home';
        const { error } = await signIn(email, password, origin);
        
        if (error) {
          toast.error("Erro ao fazer login", {
            description: error.message || "Verifique suas credenciais e tente novamente."
          });
        }
        // Navigation will be handled by AuthContext after role is fetched
      } else {
        // Handle registration
        if (!fullName.trim()) {
          toast.error("Nome é obrigatório", {
            description: "Por favor, informe seu nome completo."
          });
          setLoading(false);
          return;
        }
        
        const { error } = await signUp(email, password, fullName, phone);
        
        if (error) {
          toast.error("Erro ao criar conta", {
            description: error.message || "Verifique suas informações e tente novamente."
          });
        } else {
          toast.success("Conta criada com sucesso", {
            description: "Verifique seu e-mail para confirmar sua conta."
          });
          setIsLoginView(true);
        }
      }
    } catch (error: any) {
      toast.error("Ocorreu um erro", {
        description: error.message || "Tente novamente mais tarde."
      });
    }
    
    setLoading(false);
  };

  const getProviderDisplayName = (provider: string) => {
    switch (provider) {
      case 'google': return 'Google';
      case 'facebook': return 'Facebook';
      default: return provider;
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    setLoading(true);
    try {
      const { error } = await signInWithProvider(provider);
      
      if (error) {
        toast.error(`Erro ao fazer login com ${getProviderDisplayName(provider)}`, {
          description: error.message || "Tente novamente mais tarde."
        });
      }
    } catch (error: any) {
      toast.error("Erro no login social", {
        description: error.message || "Tente novamente mais tarde."
      });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
        <div className="container-custom">
          <div className="max-w-md mx-auto">
            <Card className="border-none shadow-md">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold mb-2">
                  {isLoginView ? "Entre na sua conta" : "Crie sua conta"}
                </CardTitle>
                <CardDescription>
                  {isLoginView 
                    ? "Acesse sua conta para gerenciar seus eventos" 
                    : "Cadastre-se para organizar eventos incríveis"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {!isLoginView && (
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome completo</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                        <Input 
                          id="name" 
                          type="text" 
                          placeholder="Seu nome completo"
                          required 
                          className="pl-10 focus:border-primary transition-colors"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                  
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

                  {!isLoginView && (
                    <div className="space-y-2">
                      <Label htmlFor="phone">Telefone</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                        <Input 
                          id="phone" 
                          type="tel" 
                          placeholder="(11) 99999-9999"
                          required 
                          className="pl-10 focus:border-primary transition-colors"
                          value={phone}
                          onChange={(e) => {
                            const value = e.target.value.replace(/\D/g, '');
                            const formatted = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
                            if (value.length <= 11) {
                              setPhone(formatted);
                            }
                          }}
                          maxLength={15}
                        />
                      </div>
                    </div>
                  )}

                  {!isLoginView && (
                    <div className="space-y-2">
                      <Label htmlFor="confirmEmail">Confirmar e-mail</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                        <Input 
                          id="confirmEmail" 
                          type="email" 
                          placeholder="Confirme seu e-mail" 
                          required 
                          className={`pl-10 transition-colors ${
                            confirmEmail && !emailsMatch 
                              ? "border-red-500 focus:border-red-500" 
                              : "focus:border-primary"
                          }`}
                          value={confirmEmail}
                          onChange={(e) => setConfirmEmail(e.target.value)}
                        />
                      </div>
                      {confirmEmail && !emailsMatch && (
                        <p className="text-xs text-red-500">Os e-mails não coincidem</p>
                      )}
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Senha</Label>
                      {isLoginView && (
                        <Link to="/esqueci-senha" className="text-sm text-primary hover:text-primary/80">
                          Esqueceu a senha?
                        </Link>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                      <Input 
                        id="password" 
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••" 
                        required 
                        className="pl-10 pr-10 focus:border-primary transition-colors"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 h-5 w-5 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  {!isLoginView && (
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirmar senha</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                        <Input 
                          id="confirmPassword" 
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirme sua senha" 
                          required 
                          className={`pl-10 pr-10 transition-colors ${
                            confirmPassword && !passwordsMatch 
                              ? "border-red-500 focus:border-red-500" 
                              : "focus:border-primary"
                          }`}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-2.5 h-5 w-5 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                      {confirmPassword && !passwordsMatch && (
                        <p className="text-xs text-red-500">As senhas não coincidem</p>
                      )}
                    </div>
                  )}
                  
                  {isLoginView && (
                    <div className="flex items-center space-x-2">
                      <Checkbox id="remember" className="data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                      <label
                        htmlFor="remember"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Lembrar de mim
                      </label>
                    </div>
                  )}
                  
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={loading || (!isLoginView && !isFormValid)}
                  >
                    {loading ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {isLoginView ? "Entrando..." : "Criando conta..."}
                      </span>
                    ) : (
                      isLoginView ? "Entrar" : "Cadastrar"
                    )}
                  </Button>
                </form>
                
                <div className="mt-6 text-center">
                  <p className="text-sm">
                    {isLoginView ? "Não tem uma conta?" : "Já tem uma conta?"}{" "}
                    <button 
                      type="button"
                      onClick={() => setIsLoginView(!isLoginView)}
                      className="text-primary font-medium hover:text-primary/80 transition-colors"
                    >
                      {isLoginView ? "Cadastre-se" : "Entre"}
                    </button>
                  </p>
                </div>
                
                <div className="relative mt-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-muted-foreground">ou continue com</span>
                  </div>
                </div>
                
                <div className="mt-6 space-y-3">
                  <Button 
                    variant="outline" 
                    type="button" 
                    className="w-full flex items-center justify-center h-12"
                    onClick={() => handleSocialLogin('google')}
                    disabled={loading}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-5 w-5 mr-3">
                      <path fill="#EA4335" d="M5.266 9.804C5.932 7.847 7.263 6.177 9.105 5.077c2.615-1.591 5.956-1.591 8.571 0l2.04-2.04C16.242.105 11.758.105 8.284 3.038 6.027 4.432 4.342 6.513 3.477 8.996L5.266 9.804z"/>
                      <path fill="#4285F4" d="M17.676 5.077c1.818 1.102 3.15 2.772 3.817 4.727l-1.789.808C19.086 8.621 17.674 7.03 15.87 6.168L17.676 5.077z"/>
                      <path fill="#FBBC05" d="M3.475 8.996c-.864 2.484-.864 5.196 0 7.68l-1.789.808c-1.116-3.205-1.116-6.683 0-9.885l1.789 1.397z"/>
                      <path fill="#34A853" d="M20 17.996c-1.12 2.097-2.88 3.653-5.011 4.47A9.31 9.31 0 0112 23a9.31 9.31 0 01-2.989-.534c-2.131-.817-3.892-2.373-5.012-4.47l1.789-.808c.865 1.954 2.276 3.546 4.08 4.407a6.91 6.91 0 004.264 0c1.804-.861 3.216-2.453 4.08-4.407l1.788.808z"/>
                      <path fill="#EA4335" d="M20 17.996c.864-2.483.864-5.195 0-7.679l1.789-.808c1.116 3.202 1.116 6.68 0 9.885l-1.789-1.398z"/>
                    </svg>
                    Continuar com Google
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    type="button" 
                    className="w-full flex items-center justify-center h-12"
                    onClick={() => handleSocialLogin('facebook')}
                    disabled={loading}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-5 w-5 mr-3">
                      <path fill="#1877F2" d="M24 12c0-6.627-5.373-12-12-12S0 5.373 0 12c0 5.99 4.388 10.954 10.125 11.854V15.47H7.078V12h3.047V9.356c0-3.007 1.792-4.668 4.533-4.668 1.312 0 2.686.234 2.686.234v2.953H15.83c-1.491 0-1.956.925-1.956 1.874V12h3.328l-.532 3.47h-2.796v8.385C19.612 22.954 24 17.99 24 12z"/>
                    </svg>
                    Continuar com Facebook
                  </Button>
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

export default LoginPage;
