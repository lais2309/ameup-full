import { createContext, useState, useContext, useEffect, ReactNode, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { useToast } from "@/hooks/use-toast";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  userRole: string | null;
  roleLoading: boolean;
  signIn: (email: string, password: string, origin?: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<{ error: any, data: any }>;
  signUpSupplier: (email: string, password: string, supplierData: any) => Promise<{ error: any, data: any }>;
  signInWithProvider: (provider: 'google' | 'facebook' | 'apple') => Promise<{ error: any }>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  getRedirectUrlByRole: (role: string, origin?: string, userId?: string) => Promise<string>;
  saveSimulationData: (data: any) => void;
  linkSimulationToUser: () => Promise<void>;
};

// Create context with default values to prevent undefined context error
const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  userRole: null,
  roleLoading: false,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null, data: null }),
  signUpSupplier: async () => ({ error: null, data: null }),
  signInWithProvider: async () => ({ error: null }),
  resetPassword: async () => ({ error: null }),
  signOut: async () => {},
  getRedirectUrlByRole: async () => "/",
  saveSimulationData: () => {},
  linkSimulationToUser: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const { toast } = useToast();
  
  // Flags to prevent unnecessary redirects
  const hasRedirectedRef = useRef(false);
  const isPageVisibleRef = useRef(true);

  useEffect(() => {
    let mounted = true;
    
    // Add visibility change listener to prevent redirects when page is not visible
    const handleVisibilityChange = () => {
      isPageVisibleRef.current = !document.hidden;
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Get initial session immediately
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (!mounted) return;
      
      console.log('Initial session check:', { session: !!session, userId: session?.user?.id, error });
      
      if (session) {
        setSession(session);
        setUser(session.user);
        // Use setTimeout to defer Supabase call
        setTimeout(() => {
          if (mounted) {
            fetchUserRole(session.user.id);
          }
        }, 0);
      } else {
        setSession(null);
        setUser(null);
        setUserRole(null);
      }
      setIsLoading(false);
    });

    // Set up auth state listener - MUST be synchronous
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        
        console.log('Auth state changed:', { event, session: !!session, userId: session?.user?.id });
        
        // Only synchronous state updates here
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);

        // Defer all Supabase calls using setTimeout
        if (session?.user && event !== 'SIGNED_OUT') {
          setTimeout(() => {
            if (mounted) {
              fetchUserRole(session.user.id);
            }
          }, 0);
        } else {
          setUserRole(null);
        }

        // Handle sign in event with deferred processing
        if (event === 'SIGNED_IN' && session?.user) {
          console.log('User signed in, processing...');
          
          setTimeout(() => {
            if (!mounted) return;
            
            try {
              const origin = localStorage.getItem('loginOrigin');
              localStorage.removeItem('loginOrigin');
              
              console.log('Attempting to link simulation for user:', session.user.id);
              
              // Defer the simulation linking
              linkSimulationToUser().catch(error => {
                console.error('Error linking simulation:', error);
              });
              
            } catch (error) {
              console.error('Error in post-login process:', error);
            }
          }, 100);

          // Show success toast
          toast({
            title: "Login bem-sucedido",
            description: "Você está conectado à sua conta.",
          });
        } else if (event === 'SIGNED_OUT') {
          console.log('User signed out');
          toast({
            title: "Desconectado",
            description: "Você saiu da sua conta.",
          });
        }
      }
    );

    return () => {
      mounted = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      subscription.unsubscribe();
    };
  }, [toast]);

  // Separate useEffect for handling redirections based on userRole changes
  useEffect(() => {
    // Only process redirects if page is visible, user is authenticated, and we haven't redirected yet
    if (user && userRole && !isLoading && isPageVisibleRef.current && !hasRedirectedRef.current) {
      const origin = localStorage.getItem('loginOrigin');
      
      if (origin) {
        hasRedirectedRef.current = true; // Set flag to prevent multiple redirects
        localStorage.removeItem('loginOrigin');
        
        // Handle redirection based on role and origin
        getRedirectUrlByRole(userRole, origin, user.id).then(redirectUrl => {
          // Only redirect if not already on simulation page and user is client
          if (!(origin === 'simulation' && userRole === 'client')) {
            // Use setTimeout to ensure this runs after current render cycle
            setTimeout(() => {
              if (isPageVisibleRef.current) {
                window.location.href = redirectUrl;
              }
            }, 100);
          }
        }).catch(error => {
          console.error('Error getting redirect URL:', error);
          hasRedirectedRef.current = false; // Reset flag on error
        });
      }
    }
  }, [user, userRole, isLoading]);

  const fetchUserRole = async (userId: string) => {
    if (roleLoading) return;
    
    setRoleLoading(true);
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching user role:', error);
        setUserRole('client');
      } else {
        setUserRole(profile?.role || 'client');
      }
    } catch (error) {
      console.error('Error in fetchUserRole:', error);
      setUserRole('client');
    } finally {
      setRoleLoading(false);
    }
  };

  const getRedirectUrlByRole = async (role: string, origin?: string, userId?: string) => {
    if (origin === 'simulation' && role === 'client') {
      return '/infos-festa';
    }
    
    switch (role) {
      case 'admin':
        return '/admin';
      case 'supplier':
        if (userId) {
          try {
            const { data: supplier } = await supabase
              .from('suppliers')
              .select('is_approved')
              .eq('user_id', userId)
              .single();
            
            if (!supplier?.is_approved) {
              await supabase.auth.signOut();
              return '/?message=awaiting-approval';
            }
          } catch (error) {
            console.error('Error checking supplier approval:', error);
            await supabase.auth.signOut();
            return '/?message=awaiting-approval';
          }
        }
        return '/fornecedor/painel';
      case 'client':
        return origin === 'home' ? '/meus-eventos' : '/';
      default:
        toast({
          title: "Acesso não autorizado",
          description: "Seu tipo de usuário não foi reconhecido. Entre em contato com o suporte.",
          variant: "destructive"
        });
        return '/';
    }
  };

  const saveSimulationData = (data: any) => {
    localStorage.setItem('simulationData', JSON.stringify(data));
  };

  const linkSimulationToUser = async () => {
    const sessionId = localStorage.getItem('simulation-session-id');
    const simulationData = localStorage.getItem('simulationData');
    
    // Only attempt linking if we have both sessionId and user, and there's actual simulation data
    if (sessionId && user && simulationData) {
      try {
        console.log('AuthContext: Attempting to link simulation session to user', { sessionId, userId: user.id });
        
        const { linkSessionToUser } = await import('@/services/simulationService');
        await linkSessionToUser(sessionId, user.id);
        
        console.log('AuthContext: Simulation linked successfully');
        
        // Clear simulation data after successful linking
        localStorage.removeItem('simulation-session-id');
        localStorage.removeItem('simulationData');
      } catch (error) {
        console.error('Error linking simulation to user:', error);
      }
    } else {
      // Only log if we actually have a sessionId (avoid spam logs)
      if (sessionId) {
        console.log('AuthContext: Skipping simulation link - no simulation data found');
      }
    }
  };

  const signIn = async (email: string, password: string, origin?: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (!error && origin) {
        localStorage.setItem('loginOrigin', origin);
      }

      return { error };
    } catch (error) {
      return { error };
    }
  };

  const signUp = async (email: string, password: string, fullName: string, phone?: string) => {
    try {
      const userData: any = {
        full_name: fullName,
      };
      
      if (phone) {
        userData.phone = phone.replace(/\D/g, ''); // Remove formatting for storage
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData,
          emailRedirectTo: `${window.location.origin}/`
        },
      });

      return { data, error };
    } catch (error) {
      return { error, data: null };
    }
  };

  const signInWithProvider = async (provider: 'google' | 'facebook' | 'apple') => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });

      return { error };
    } catch (error) {
      return { error };
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/nova-senha`,
      });

      return { error };
    } catch (error) {
      return { error };
    }
  };

  const signUpSupplier = async (email: string, password: string, supplierData: any) => {
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: supplierData.contactName,
            phone: supplierData.phone,
          },
          emailRedirectTo: `${window.location.origin}/fornecedor/painel`
        },
      });

      if (authError) return { error: authError, data: null };

      if (authData.user) {
        // Update profile with supplier role and phone
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ 
            role: 'supplier',
            phone: supplierData.phone,
            updated_by: authData.user.id,
          })
          .eq('id', authData.user.id);

        if (profileError) return { error: profileError, data: null };

        const serviceTypes = supplierData.categories.join(', ');
        
        // Create supplier record with all required fields
        const { error: supplierError } = await supabase
          .from('suppliers')
          .insert({
            user_id: authData.user.id,
            name: supplierData.companyName,
            document_number: supplierData.cnpj,
            legal_representative: supplierData.contactName,
            contact_email: email,
            contact_phone: supplierData.phone,
            address_name: supplierData.address,
            address_code: supplierData.zipCode,
            city: supplierData.city,
            state: supplierData.state,
            instagram: supplierData.instagram,
            description: supplierData.description,
            service_type: serviceTypes,
            created_by: authData.user.id,
            is_approved: false,
          });

        if (supplierError) return { error: supplierError, data: null };
      }

      return { data: authData, error: null };
    } catch (error) {
      return { error, data: null };
    }
  };

  const signOut = async () => {
    try {
      console.log('🚪 Starting logout process...');
      
      // PRIMEIRA - Realizar logout no Supabase (isso trigger o onAuthStateChange)
      console.log('📡 Calling supabase.auth.signOut...');
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      
      if (error) {
        console.error('❌ Supabase logout error:', error);
        throw error;
      }
      
      console.log('✅ Supabase logout successful');
      
      // SEGUNDA - Limpar completamente o localStorage
      console.log('🧹 Clearing localStorage...');
      localStorage.clear();
      
      // TERCEIRA - Forçar limpeza dos estados (garantia)
      console.log('🔄 Clearing local states...');
      setSession(null);
      setUser(null);
      setUserRole(null);
      setIsLoading(false);
      
      console.log('✅ Logout successful, redirecting to home...');
      
      // QUARTA - Redirecionar forçando reload completo da página
      console.log('🏠 Redirecting to home...');
      window.location.replace('/');
      
    } catch (error) {
      console.error('❌ Error during logout:', error);
      
      // Em caso de erro, forçar limpeza completa
      console.log('⚠️ Force clearing due to error...');
      localStorage.clear();
      setSession(null);
      setUser(null);
      setUserRole(null);
      setIsLoading(false);
      
      // Forçar redirecionamento mesmo com erro
      console.log('🏠 Force redirecting to home...');
      window.location.replace('/');
    }
  };

  const contextValue: AuthContextType = {
    user, 
    session, 
    isLoading, 
    userRole, 
    roleLoading, 
    signIn, 
    signUp, 
    signUpSupplier, 
    signInWithProvider,
    resetPassword,
    signOut,
    getRedirectUrlByRole,
    saveSimulationData,
    linkSimulationToUser
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}