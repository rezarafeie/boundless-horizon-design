
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Index from "./pages/Index";
import Shop from "./pages/Shop";
import ShopOrder from "./pages/ShopOrder";
import TelegramConnect from "./pages/TelegramConnect";
import ShopServices from "./pages/ShopServices";
import NotFound from "./pages/NotFound";
import InstallApp from "./pages/InstallApp";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/subscription" element={<Shop />} />
              <Route path="/renewal" element={<ShopServices />} />
              <Route path="/shop/order/:token" element={<ShopOrder />} />
              <Route path="/telegram" element={<TelegramConnect />} />
              {/* Kept for people who installed the site as an app */}
              <Route path="/app" element={<Navigate to="/" replace />} />
              <Route path="/app/subscriptions" element={<Navigate to="/renewal" replace />} />
              <Route path="/install" element={<InstallApp />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
