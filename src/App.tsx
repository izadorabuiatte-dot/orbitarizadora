import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ApplicationLayout from "./layouts/application-layout";
import Index from "./pages/landing/index";
import PlanPage from "./pages/plan/index";
import AuthPage from "./pages/auth/index";
import ProfilePage from "./pages/profile/index";
import CalendarPage from "./pages/calendar/index";
import NotFound from "./pages/not-found";
import { AuthProvider } from "@/lib/auth";

/**
 * AstraPlan: welcome at `/`, sign-in at `/entrar`, birth data at `/perfil`,
 * and the astrological planner at `/plan` (needs an account + birth data).
 */
const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route element={<ApplicationLayout />}>
          <Route path="/" element={<Index />} />
          <Route path="/entrar" element={<AuthPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/plan" element={<PlanPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  </AuthProvider>
);

export default App;
