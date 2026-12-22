import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { Button } from "@/components/base/button";
import { useAuth } from "@/lib/auth";

export default function AuthPage() {
  const { user, loading, signInWithGoogle, signInAsGuest } = useAuth();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Entrar — Órbita";
  }, []);

  if (!loading && user) return <Navigate to="/plan" replace />;

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      toast.success("Bem-vinda ao Órbita!");
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        toast.error("Não foi possível entrar com o Google. Tente novamente.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <CalcCanvas
      appName="Órbita"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={32} />} className="size-8" />}
      className="max-w-md"
    >
      <div className="flex flex-col gap-6 rounded-3xl border border-white/20 bg-white/10 p-7 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-2xl backdrop-saturate-150">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-inner">
            <NatalChartIcon size={28} />
          </div>
          <h1 className="font-headline text-2xl font-normal tracking-tight text-white">Entre no Órbita</h1>
          <p className="text-sm text-white/70">
            Seu mapa natal e seu planner semanal ficam sincronizados na sua conta.
          </p>
        </div>

        <Button
          type="button"
          disabled={busy || loading}
          onClick={handleGoogle}
          className="h-11 gap-2.5 rounded-2xl bg-white font-medium text-[color:var(--tint-pill-text)] shadow-lg transition hover:bg-white/90"
        >
          <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {busy ? "Conectando..." : "Continuar com Google"}
        </Button>

        <div className="border-t border-white/15 pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              signInAsGuest();
              toast.success("Bem-vinda ao Órbita!");
            }}
            className="text-xs text-white/65 transition-colors hover:text-white"
          >
            Ou explorar sem cadastro (modo demonstração)
          </button>
        </div>
      </div>
    </CalcCanvas>
  );
}
