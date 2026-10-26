import { useEffect, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { Button } from "@/components/base/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";

const schema = z.object({
  email: z.string().trim().email("E-mail inválido").max(255),
  password: z.string().min(6, "A senha precisa de pelo menos 6 caracteres").max(72),
});

export default function AuthPage() {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("up");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => { document.title = "Entrar — AstraPlan"; }, []);
  if (!loading && user) return <Navigate to="/plan" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setBusy(true);
    if (mode === "up") {
      const { error } = await supabase.auth.signUp({
        ...parsed.data,
        options: { emailRedirectTo: `${window.location.origin}/plan` },
      });
      if (error) toast.error(error.message); else setSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) toast.error("E-mail ou senha incorretos.");
    }
    setBusy(false);
  };

  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/entrar" });
    if (r.error) toast.error("Não foi possível entrar com Google.");
  };

  return (
    <CalcCanvas appName="AstraPlan" tint="galaxy" icon={<AppIcon bare icon={<NatalChartIcon size={22} />} className="size-6" />} className="max-w-md">
      <div className="card-tonal flex flex-col gap-5 rounded-3xl p-6">
        <div className="flex flex-col gap-1 text-center">
          <h1 className="text-2xl font-semibold">{mode === "up" ? "Crie sua conta" : "Bem-vinda de volta"}</h1>
          <p className="text-sm text-white/70">Seu planner astrológico fica salvo em qualquer aparelho.</p>
        </div>
        {sent ? (
          <p className="rounded-2xl bg-white/10 p-4 text-center text-sm">
            Enviamos um link de confirmação para <strong>{email}</strong>. Abra seu e-mail para ativar a conta.
          </p>
        ) : (
          <>
            <Button onClick={google} className="h-11 bg-white text-[color:var(--tint-pill-text)] hover:bg-white/90">Continuar com Google</Button>
            <div className="flex items-center gap-3 text-xs text-white/60"><span className="h-px flex-1 bg-white/20" />ou<span className="h-px flex-1 bg-white/20" /></div>
            <form onSubmit={submit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="border-white/30 bg-white/10 text-white placeholder:text-white/50" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password">Senha</Label>
                <Input id="password" type="password" autoComplete={mode === "up" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="border-white/30 bg-white/10 text-white" />
              </div>
              <Button type="submit" disabled={busy} variant="outline" className="h-11 border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white">
                {mode === "up" ? "Criar conta" : "Entrar"}
              </Button>
            </form>
            <button type="button" onClick={() => setMode(mode === "up" ? "in" : "up")} className="text-sm text-white/80 underline-offset-4 hover:underline">
              {mode === "up" ? "Já tenho conta — entrar" : "Não tenho conta — criar"}
            </button>
          </>
        )}
      </div>
    </CalcCanvas>
  );
}
