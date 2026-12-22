import { Component, type ErrorInfo, type ReactNode } from "react";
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

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Órbita render error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0d0826] px-6 text-center text-white">
          <h1 className="text-xl font-semibold">Algo saiu do esperado</h1>
          <p className="max-w-sm text-sm text-white/70">
            Recarregue a página para restaurar seu mapa e sua agenda.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-white px-5 py-2 text-sm font-medium text-slate-950 transition hover:bg-white/90"
          >
            Recarregar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Órbita: welcome at `/`, sign-in at `/entrar`, birth data at `/perfil`,
 * and the astrological planner at `/plan` (needs an account + birth data).
 */
const App = () => (
  <AppErrorBoundary>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<ApplicationLayout />}>
            <Route path="/" element={<Index />} />
            <Route path="/bem-vindo" element={<Index />} />
            <Route path="/inicio" element={<Index />} />
            <Route path="/home" element={<Index />} />
            <Route path="/landing" element={<Index />} />
            <Route path="/welcome" element={<Index />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/planner" element={<PlanPage />} />
            <Route path="/entrar" element={<AuthPage />} />
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/calendario" element={<CalendarPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  </AppErrorBoundary>
);

export default App;
