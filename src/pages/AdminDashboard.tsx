import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings, Package, BarChart3, Users, LogOut, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

import MetricsDashboard from '@/components/admin/MetricsDashboard';
import CategorySupplierManager from '@/components/admin/CategorySupplierManager';
import TaxManagement from '@/components/admin/TaxManagement';
import { SecurityDashboard } from '@/components/admin/SecurityDashboard';
import AdvancedAnalyticsDashboard from '@/components/admin/AdvancedAnalyticsDashboard';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('security');
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold">Painel Administrativo</h1>
              <Badge variant="secondary" className="text-xs">
                ADMIN
              </Badge>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="security" className="flex items-center space-x-2">
              <Shield className="h-4 w-4" />
              <span>Segurança</span>
            </TabsTrigger>
            <TabsTrigger value="suppliers" className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span>Fornecedores</span>
            </TabsTrigger>
            <TabsTrigger value="metrics" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Métricas Básicas</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>Configurações</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle>Painel de Segurança</CardTitle>
                <CardDescription>
                  Monitore a segurança da aplicação, logs de auditoria e alertas em tempo real.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SecurityDashboard />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="metrics">
            <Card>
              <CardHeader>
                <CardTitle>Dashboard de Métricas Básicas</CardTitle>
                <CardDescription>
                  Visualize as estatísticas básicas de uso da plataforma.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MetricsDashboard />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <Card>
              <CardHeader>
                <CardTitle>Analytics Avançado</CardTitle>
                <CardDescription>
                  Analytics completo com tráfego, conversão, métricas financeiras e de clientes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AdvancedAnalyticsDashboard />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="suppliers">
            <Card>
              <CardHeader>
                <CardTitle>Gestão de Fornecedores</CardTitle>
                <CardDescription>
                  Gerencie fornecedores categorizados por tipo de serviço com formulários específicos.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CategorySupplierManager />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Configurações do Sistema</CardTitle>
                <CardDescription>
                  Configure parâmetros gerais da plataforma.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="taxes" className="space-y-4">
                  <TabsList className="grid w-full grid-cols-1">
                    <TabsTrigger value="taxes" className="flex items-center space-x-2">
                      <span>Taxas</span>
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="taxes">
                    <TaxManagement />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;