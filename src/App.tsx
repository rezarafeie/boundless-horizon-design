
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AppShell } from "@/components/app/AppShell";
import Home from "@/pages/Home";
import Help from "@/pages/Help";
import ShopOrder from "@/pages/ShopOrder";
import TelegramConnect from "@/pages/TelegramConnect";
import ShopService from "@/pages/ShopService";
import ShopServices from "@/pages/ShopServices";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/NotFound";
import InstallApp from "@/pages/InstallApp";

const queryClient = new QueryClient();

/** `basename` is the version's address: two designs of the shop are live side by side, see v2/README.md. */
const App = ({ basename }: { basename: string }) => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <Sonner />
        <BrowserRouter basename={basename}>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Home />} />
              <Route path="/renewal" element={<ShopServices />} />
              <Route path="/service/:invoiceId" element={<ShopService />} />
              <Route path="/shop/order/:token" element={<ShopOrder />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/help" element={<Help />} />
              <Route path="/install" element={<InstallApp />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/telegram" element={<TelegramConnect />} />
            {/* Addresses of earlier versions, kept for old links and installed apps */}
            <Route path="/subscription" element={<Navigate to="/" replace />} />
            <Route path="/app" element={<Navigate to="/" replace />} />
            <Route path="/app/subscriptions" element={<Navigate to="/renewal" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
