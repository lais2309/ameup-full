import React, { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { createOptimizedQueryClient } from "@/lib/queryClient";
import { cacheService } from "@/services/cacheService";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAnalytics } from "@/hooks/useAnalytics";
import { AuthProvider } from "@/context/AuthContext";
import ScrollToTop from "@/components/ScrollToTop";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import SupplierRegistration from "./pages/SupplierRegistration";
import SuppliersPage from "./pages/SuppliersPage";
import HowItWorksPage from "./pages/HowItWorksPage";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import UpdatePasswordPage from "./pages/UpdatePasswordPage";
import NovaSenhaPage from "./pages/NovaSenhaPage";
import InfosFesta from "./pages/InfosFesta";
import ProfilePage from "./pages/ProfilePage";
import SobreNos from "./pages/SobreNos";
import ProblemaSolucao from "./pages/ProblemaSolucao";
import EventsPage from "./pages/EventsPage";
import JuntosSomosMelhores from "./pages/JuntosSomosMelhores";
import SupplierDashboard from "./pages/SupplierDashboard";
import EventDetailsPage from "./pages/EventDetailsPage";
import SearchResultsPage from "./pages/SearchResultsPage";
import SupplierProtectedRoute from "./components/SupplierProtectedRoute";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";
import TermosDeUso from "./pages/TermosDeUso";
import CheckoutPage from "./pages/CheckoutPage";
import CheckoutChangesPage from "./pages/CheckoutChangesPage";
import TestPayment from "./pages/TestPayment";

// Create optimized QueryClient instance with enhanced caching
const queryClient = createOptimizedQueryClient();

// Initialize cache service
cacheService.initialize(queryClient);

// Analytics tracking component
const AnalyticsTracker = () => {
  const location = useLocation();
  const { trackPageView, trackEvent } = useAnalytics();

  useEffect(() => {
    // Track page view on route change
    trackPageView(location.pathname, {
      referrer: document.referrer,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString()
    });
  }, [location.pathname, trackPageView]);

  // Track critical user actions
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      // Track button clicks
      if (target.tagName === 'BUTTON' || target.closest('button')) {
        const buttonText = target.textContent || target.closest('button')?.textContent || 'Unknown';
        trackEvent('user_action', {
          action: 'button_click',
          target: buttonText,
          page: location.pathname
        });
      }
      
      // Track link clicks
      if (target.tagName === 'A' || target.closest('a')) {
        const link = target.closest('a');
        trackEvent('user_action', {
          action: 'link_click',
          target: link?.href || 'Unknown',
          text: link?.textContent || 'Unknown',
          page: location.pathname
        });
      }
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [location.pathname, trackEvent]);

  return null;
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <BrowserRouter>
            <AnalyticsTracker />
            <ScrollToTop />
            <Toaster />
            <Sonner />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/cadastro-fornecedor" element={<SupplierRegistration />} />
              <Route path="/fornecedores" element={<SuppliersPage />} />
              <Route path="/como-funciona" element={<HowItWorksPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
              <Route path="/redefinir-senha" element={<UpdatePasswordPage />} />
              <Route path="/nova-senha" element={<NovaSenhaPage />} />
              <Route path="/infos-festa" element={<InfosFesta />} />
              <Route path="/checkout/:eventId" element={<CheckoutPage />} />
              <Route path="/checkout-changes/:eventId/:supplierId/:changeType" element={<CheckoutChangesPage />} />
              <Route path="/perfil" element={<ProfilePage />} />
              <Route path="/meus-eventos" element={<EventsPage />} />
              <Route path="/evento-detalhe" element={<EventDetailsPage />} />
              <Route path="/resultados-busca" element={<SearchResultsPage />} />
              <Route path="/sobre-nos" element={<SobreNos />} />
              <Route path="/problema-solucao" element={<ProblemaSolucao />} />
              <Route path="/juntos-somos-melhores" element={<JuntosSomosMelhores />} />
              <Route path="/termos-de-uso" element={<TermosDeUso />} />
              <Route path="/test-payment" element={<TestPayment />} />
              {/* Supplier portal routes */}
              <Route path="/fornecedor/login" element={<Navigate to="/login" replace />} />
              <Route path="/fornecedor/painel" element={
                <SupplierProtectedRoute>
                  <SupplierDashboard />
                </SupplierProtectedRoute>
              } />
              {/* Admin portal routes */}
              <Route path="/admin" element={
                <AdminProtectedRoute>
                  <AdminDashboard />
                </AdminProtectedRoute>
              } />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
