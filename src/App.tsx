import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ApplicationLayout from "./layouts/application-layout";
import Index from "./pages/landing/index";
import PlanPage from "./pages/plan/index";
import NotFound from "./pages/not-found";

/**
 * Study Planner is the calculator shape (cloudboard): a welcome page at `/` and
 * the planner at `/plan`, both public. No auth, no `/demo/*`, no protected routes, no
 * Supabase — `localStorage` is the save. The only chrome is the `Toaster` for
 * the "Week copied to clipboard" confirmation.
 */
const App = () => (
  <BrowserRouter>
    <Routes>
      <Route element={<ApplicationLayout />}>
        <Route path="/" element={<Index />} />
        <Route path="/plan" element={<PlanPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    <Toaster />
  </BrowserRouter>
);

export default App;
