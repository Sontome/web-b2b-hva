
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminDashboard } from "@/components/AdminDashboard";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import PendingTickets from "./pages/PendingTickets";
import HeldTickets from "./pages/HeldTickets";
import PriceMonitor from "./pages/PriceMonitor";
import KakaoNoti from "./pages/KakaoNoti";
import PnrDelay from "./pages/PnrDelay";
import DomainConfig from "./pages/DomainConfig";
import InboundEmail from "./pages/InboundEmail";
import AdminCart from "./pages/AdminCart";
import TicketRules from "./pages/TicketRules";
import MailCenter from "./pages/MailCenter";
import CustomerFlights from "./pages/CustomerFlights";
import Promocodes from "./pages/Promocodes";
import MailCare from "./pages/MailCare";
import Fix1A from "./pages/Fix1A";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/admin" element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/pending-tickets" element={
              <ProtectedRoute>
                <PendingTickets />
              </ProtectedRoute>
            } />
            <Route path="/admin/kakanoti" element={
              <ProtectedRoute>
                <KakaoNoti />
              </ProtectedRoute>
            } />
            <Route path="/admin/pnr-delay" element={
              <ProtectedRoute>
                <PnrDelay />
              </ProtectedRoute>
            } />
            <Route path="/admin/domain-config" element={
              <ProtectedRoute>
                <DomainConfig />
              </ProtectedRoute>
            } />
            <Route path="/admin/inbound-email" element={
              <ProtectedRoute>
                <InboundEmail />
              </ProtectedRoute>
            } />
            <Route path="/admin/cart" element={
              <ProtectedRoute>
                <AdminCart />
              </ProtectedRoute>
            } />
            <Route path="/admin/ticket-rules" element={
              <ProtectedRoute>
                <TicketRules />
              </ProtectedRoute>
            } />
            <Route path="/admin/mail-center" element={<ProtectedRoute><MailCenter /></ProtectedRoute>} />
            <Route path="/admin/customer-flights" element={<ProtectedRoute><CustomerFlights /></ProtectedRoute>} />
            <Route path="/admin/promocodes" element={<ProtectedRoute><Promocodes /></ProtectedRoute>} />
            <Route path="/admin/mail-care" element={<ProtectedRoute><MailCare /></ProtectedRoute>} />
            <Route path="/admin/fix-1a" element={<ProtectedRoute><Fix1A /></ProtectedRoute>} />
            <Route path="/cart" element={
              <ProtectedRoute>
                <HeldTickets />
              </ProtectedRoute>
            } />
            <Route path="/price-monitor" element={
              <ProtectedRoute>
                <PriceMonitor />
              </ProtectedRoute>
            } />
            <Route path="/" element={
              <ProtectedRoute>
                <Index />
              </ProtectedRoute>
            } />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
