
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { Lock, Eye, EyeOff, AlertCircle, Mail, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface PasswordRequirement {
  text: string;
  met: boolean;
}

const NovaSenhaPage = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [sessionReady, setSessionReady] = useState(false);
  const [hasValidTokens, setHasValidTokens] = useState(false);
  const [resendEmail, setResendEmail] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Password strength validation
  const getPasswordRequirements = (password: string): PasswordRequirement[] => {
    return [
      {
        text: "Pelo menos 8 caracteres",
        met: password.length >= 8
      },
      {
        text: "Uma letra maiúscula",
        met: /[A-Z]/.test(password)
      },
      {
        text: "Uma letra minúscula",
        met: /[a-z]/.test(password)
      },
      {
        text: "Um número",
        met: /\d/.test(password)
      },
      {
        text: "Um caractere especial",
        met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
      }
    ];
  };

  const passwordRequirements = getPasswordRequirements(password);
  const allRequirementsMet = passwordRequirements.every(req => req.met);
  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const canSubmit = allRequirementsMet && passwordsMatch;

  const getPasswordStrength = (): { level: string; color: string } => {
    const metCount = passwordRequirements.filter(req => req.met).length;
    if (metCount <= 1) return { level: "Muito fraca", color: "text-red-600" };
    if (metCount <= 2) return { level: "Fraca", color: "text-orange-600" };
    if (metCount <= 3) return { level: "Média", color: "text-yellow-600" };
    if (metCount <= 4) return { level: "Forte", color: "text-blue-600" };
    return { level: "Muito forte", color: "text-green-600" };
  };

  const extractTokensFromUrl = () => {
    // Extract from URL hash first (common for auth redirects)
    const hash = window.location.hash;
    if (hash) {
      const hashParams = new URLSearchParams(hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const type = hashParams.get('type');
      
      if (accessToken && refreshToken && type === 'recovery') {
        return { accessToken, refreshToken, type };
      }
    }

    // Fallback to search params
    const accessToken = searchParams.get('access_token');
    const refreshToken = searchParams.get('refresh_token');
    const type = searchParams.get('type');
    
    return { accessToken, refreshToken, type };
  };

  useEffect(() => {
    console.log("=== NovaSenhaPage Debug ===");
    console.log("Current URL:", window.location.href);
    console.log("Hash:", window.location.hash);
    console.log("Search params:", searchParams.toString());
    
    const initializeSession = async () => {
      const { accessToken, refreshToken, type } = extractTokensFromUrl();
      
      console.log("Extracted tokens:", {
        hasAccessToken: !!accessToken,
        hasRefreshToken: !!refreshToken,
        type
      });

      // Check for error parameters
      const error = searchParams.get('error');
      const errorDescription = searchParams.get('error_description');
      
      if (error) {
        console.error("Error in URL:", error, errorDescription);
        setHasValidTokens(false);
        setSessionReady(true);
        return;
      }

      // Check if we have recovery tokens
      if (accessToken && refreshToken && type === 'recovery') {
        console.log("Setting session with recovery tokens");
        try {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          console.log("SetSession result:", { data: !!data, error });
          
          if (error) {
            console.error("Error setting session:", error);
            setHasValidTokens(false);
          } else if (data.session?.user?.email) {
            setUserEmail(data.session.user.email);
            setHasValidTokens(true);
            toast.success("Link válido", {
              description: "Digite sua nova senha abaixo."
            });
            console.log("Session established successfully");
          }
        } catch (error) {
          console.error("Exception setting session:", error);
          setHasValidTokens(false);
        }
      } else {
        // Check if user already has a valid session
        console.log("Checking existing session");
        const { data: { session }, error } = await supabase.auth.getSession();
        
        console.log("Existing session check:", { 
          hasSession: !!session, 
          hasUser: !!session?.user,
          email: session?.user?.email,
          error 
        });
        
        if (session?.user) {
          setUserEmail(session.user.email || "");
          setHasValidTokens(true);
          console.log("Using existing session");
        } else {
          setHasValidTokens(false);
        }
      }
      
      setSessionReady(true);
    };

    initializeSession();
  }, [searchParams, navigate]);

  const handleResendEmail = async () => {
    if (!resendEmail || !/\S+@\S+\.\S+/.test(resendEmail)) {
      toast.error("Digite um email válido");
      return;
    }

    setResendLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resendEmail, {
        redirectTo: `${window.location.origin}/nova-senha`,
      });

      if (error) {
        toast.error("Erro ao enviar email", {
          description: error.message
        });
      } else {
        toast.success("Email enviado!", {
          description: "Verifique sua caixa de entrada e clique no novo link."
        });
      }
    } catch (error: any) {
      toast.error("Erro inesperado", {
        description: "Tente novamente mais tarde."
      });
    } finally {
      setResendLoading(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!canSubmit) {
      toast.error("Complete todos os requisitos da senha");
      return;
    }

    setLoading(true);
    console.log("Attempting to update password");
    
    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });
      
      console.log("Update password result:", { error });
      
      if (error) {
        console.error("Error updating password:", error);
        toast.error("Erro ao atualizar senha", {
          description: error.message
        });
      } else {
        console.log("Password updated successfully");
        toast.success("Senha redefinida com sucesso!", {
          description: "Redirecionando para o login..."
        });
        
        // Sign out to ensure user logs in with new password
        await supabase.auth.signOut();
        
        // Wait a moment and redirect to login
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (error: any) {
      console.error("Exception updating password:", error);
      toast.error("Ocorreu um erro", {
        description: "Tente novamente mais tarde."
      });
    }
    
    setLoading(false);
  };

  // Show loading state while session is being established
  if (!sessionReady) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
          <div className="container-custom">
            <div className="max-w-md mx-auto bg-white rounded-2xl shadow-lg p-8">
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-3 text-muted-foreground">Validando link...</span>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Show invalid link screen
  if (!hasValidTokens) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
          <div className="container-custom">
            <div className="max-w-md mx-auto bg-white rounded-2xl shadow-lg p-8">
              <div className="text-center space-y-6">
                <div className="flex justify-center">
                  <XCircle className="h-16 w-16 text-red-500" />
                </div>
                
                <h1 className="text-2xl font-bold text-center text-foreground">
                  Link inválido ou expirado
                </h1>
                
                <p className="text-muted-foreground text-center">
                  O link de redefinição de senha não é mais válido. Solicite um novo link abaixo.
                </p>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="resendEmail" className="text-foreground font-medium">
                      Digite seu email
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                      <Input 
                        id="resendEmail"
                        type="email"
                        placeholder="seu-email@exemplo.com"
                        value={resendEmail}
                        onChange={(e) => setResendEmail(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <Button 
                    onClick={handleResendEmail}
                    disabled={resendLoading}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                  >
                    {resendLoading ? "Enviando..." : "Reenviar email"}
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={() => navigate('/esqueci-senha')}
                    className="w-full"
                  >
                    Voltar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const strengthInfo = getPasswordStrength();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
        <div className="container-custom">
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-lg p-8">
            {/* Título principal */}
            <h1 className="text-2xl font-bold text-center text-foreground mb-6">
              Crie sua nova senha
            </h1>
            
            {/* E-mail do usuário */}
            {userEmail && (
              <div className="mb-6 p-3 bg-accent rounded-lg flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{userEmail}</span>
              </div>
            )}

            {/* Formulário */}
            <form onSubmit={handleSavePassword} className="space-y-6">
              {/* Campo Nova senha */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-foreground font-medium">
                  Nova senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                  <Input 
                    id="password" 
                    type={showPasswords ? "text" : "password"}
                    placeholder="Digite sua nova senha" 
                    required 
                    className="pl-10 pr-10 focus:border-primary transition-colors"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPasswords ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>

                {/* Password strength indicator */}
                {password && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Força da senha:</span>
                      <span className={`text-sm font-medium ${strengthInfo.color}`}>
                        {strengthInfo.level}
                      </span>
                    </div>
                    
                    {/* Progress bar */}
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all duration-300 ${
                          strengthInfo.level === "Muito fraca" ? "bg-red-500 w-1/5" :
                          strengthInfo.level === "Fraca" ? "bg-orange-500 w-2/5" :
                          strengthInfo.level === "Média" ? "bg-yellow-500 w-3/5" :
                          strengthInfo.level === "Forte" ? "bg-blue-500 w-4/5" :
                          "bg-green-500 w-full"
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Password requirements */}
              {password && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">
                    Requisitos da senha:
                  </Label>
                  <div className="space-y-1">
                    {passwordRequirements.map((req, index) => (
                      <div key={index} className="flex items-center gap-2">
                        {req.met ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-400" />
                        )}
                        <span className={`text-sm ${req.met ? 'text-green-600' : 'text-red-400'}`}>
                          {req.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Campo Confirmar senha */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-foreground font-medium">
                  Confirmar nova senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                  <Input 
                    id="confirmPassword" 
                    type={showPasswords ? "text" : "password"}
                    placeholder="Digite novamente sua senha" 
                    required 
                    className="pl-10 pr-10 focus:border-primary transition-colors"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPasswords ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>

                {/* Password match indicator */}
                {confirmPassword && (
                  <div className="flex items-center gap-2">
                    {passwordsMatch ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-400" />
                    )}
                    <span className={`text-sm ${passwordsMatch ? 'text-green-600' : 'text-red-400'}`}>
                      {passwordsMatch ? "As senhas coincidem" : "As senhas não coincidem"}
                    </span>
                  </div>
                )}
              </div>

              {/* Checkbox Mostrar senha */}
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="showPassword" 
                  checked={showPasswords}
                  onCheckedChange={(checked) => setShowPasswords(checked as boolean)}
                />
                <Label htmlFor="showPassword" className="text-sm text-muted-foreground">
                  Mostrar senhas
                </Label>
              </div>

              {/* Botão Salvar senha */}
              <Button 
                type="submit" 
                disabled={loading || !canSubmit}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Salvando...
                  </span>
                ) : (
                  "Salvar nova senha"
                )}
              </Button>

              {/* Botão Voltar */}
              <Button 
                type="button" 
                variant="outline"
                onClick={() => navigate('/esqueci-senha')}
                className="w-full"
                disabled={loading}
              >
                Voltar
              </Button>
            </form>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default NovaSenhaPage;
