
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AppShell } from "@/components/app/AppShell";
import Index from "./pages/Index";
import Shop from "./pages/Shop";
import ShopOrder from "./pages/ShopOrder";
import TelegramConnect from "./pages/TelegramConnect";
import ShopServices from "./pages/ShopServices";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import InstallApp from "./pages/InstallApp";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Index />} />
              <Route path="/subscription" element={<Shop />} />
              <Route path="/renewal" element={<ShopServices />} />
              <Route path="/shop/order/:token" element={<ShopOrder />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/install" element={<InstallApp />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/telegram" element={<TelegramConnect />} />
            {/* Kept for people who installed the site as an app */}
            <Route path="/app" element={<Navigate to="/" replace />} />
            <Route path="/app/subscriptions" element={<Navigate to="/renewal" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
