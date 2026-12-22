import { useEffect, useState } from "react";
import { IconCheck } from "@tabler/icons-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/base/button";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { useAuth } from "@/lib/auth";
import {
  getOrbitaPackages,
  purchaseOrbitaPackage,
  restoreOrbitaPurchases,
  type OrbitaPackage,
} from "@/lib/subscription";
import { cn } from "@/lib/utils";

export interface PaywallProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Chamado após compra/restauração com o Plus ativo. */
  onPurchased?: () => void;
}

const PERKS = [
  "Trânsitos pessoais do dia sobre o seu mapa",
  "Alertas de Mercúrio retrógrado, Lua cheia e aspectos exatos",
  "Calendário lunar completo",
  "Compatibilidade detalhada",
  "Astrólogo IA sem limite diário",
];

/** Preços de prévia — substituídos pelos valores da loja assim que o
 *  RevenueCat estiver configurado (getOrbitaPackages). */
const PREVIEW_PACKAGES: OrbitaPackage[] = [
  { id: "preview-monthly", kind: "monthly", productId: "orbita_plus_monthly", title: "Órbita Plus mensal", priceString: "R$ 19,90/mês" },
  { id: "preview-annual", kind: "annual", productId: "orbita_plus_annual", title: "Órbita Plus anual", priceString: "R$ 119,90/ano" },
];

export function Paywall({ open, onOpenChange, onPurchased }: PaywallProps) {
  const { user } = useAuth();
  const rcUserId = user && user.id !== "guest-user" ? user.id : undefined;
  const [packages, setPackages] = useState<OrbitaPackage[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setError(null);
    getOrbitaPackages(rcUserId)
      .then((pkgs) => {
        if (alive) setPackages(pkgs.length > 0 ? pkgs : PREVIEW_PACKAGES);
      })
      .catch(() => {
        if (alive) setPackages(PREVIEW_PACKAGES);
      });
    return () => {
      alive = false;
    };
  }, [open, rcUserId]);

  const buy = async (pkg: OrbitaPackage) => {
    setBusyId(pkg.id);
    setError(null);
    const ok = await purchaseOrbitaPackage(pkg.id, rcUserId).catch(() => false);
    setBusyId(null);
    if (ok) {
      toast.success("Órbita Plus ativado. Bem-vinda ao seu céu completo! ✨");
      onOpenChange(false);
      onPurchased?.();
    } else {
      setError("As assinaturas estarão disponíveis no lançamento. Você entrou na lista — te avisaremos!");
    }
  };

  const restore = async () => {
    setRestoring(true);
    setError(null);
    const ok = await restoreOrbitaPurchases().catch(() => false);
    setRestoring(false);
    if (ok) {
      toast.success("Compras restauradas. Órbita Plus ativo! ✨");
      onOpenChange(false);
      onPurchased?.();
    } else {
      setError("Nenhuma assinatura anterior encontrada para restaurar.");
    }
  };

  const monthly = packages?.find((p) => p.kind === "monthly");
  const annual = packages?.find((p) => p.kind === "annual");
  const others = (packages ?? []).filter((p) => p.kind === "other");
  const ordered = [annual, monthly, ...others].filter((p): p is OrbitaPackage => Boolean(p));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto border-white/20 bg-[#171133] text-white sm:max-w-md">
        <DialogHeader className="items-center text-center">
          <NatalChartIcon size={44} />
          <DialogTitle className="font-headline text-[26px] font-normal leading-tight">
            Desbloqueie seu céu completo
          </DialogTitle>
          <DialogDescription className="text-white/70">
            Seus trânsitos pessoais, calendário lunar e compatibilidade detalhada — com 7 dias grátis.
          </DialogDescription>
        </DialogHeader>

        <ul className="mt-1 flex flex-col gap-2 text-sm text-white/85">
          {PERKS.map((perk) => (
            <li key={perk} className="flex items-start gap-2">
              <IconCheck size={17} className="mt-0.5 shrink-0 text-emerald-300" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="mt-2 flex flex-col gap-2.5">
          {packages === null ? (
            <p className="py-3 text-center text-sm text-white/60">Carregando planos…</p>
          ) : (
            ordered.map((pkg) => (
              <Button
                key={pkg.id}
                type="button"
                disabled={busyId !== null}
                onClick={() => void buy(pkg)}
                className={cn(
                  "relative h-auto w-full flex-col gap-0.5 rounded-2xl px-5 py-3.5 text-left",
                  pkg.kind === "annual"
                    ? "bg-gradient-to-r from-[#8d49f7] to-[#6b53ff] text-white shadow-[0_12px_28px_-8px_rgba(122,78,251,0.55)] hover:opacity-95"
                    : "border border-white/25 bg-white/10 text-white hover:bg-white/15",
                )}
              >
                {pkg.kind === "annual" ? (
                  <span className="absolute -top-2.5 right-4 rounded-full bg-[#e8c97a] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#241a05]">
                    Melhor oferta
                  </span>
                ) : null}
                <span className="text-[15px] font-semibold">
                  {busyId === pkg.id
                    ? "Processando…"
                    : pkg.kind === "annual"
                      ? "Assinar o anual"
                      : pkg.kind === "monthly"
                        ? "Começar 7 dias grátis"
                        : pkg.title}
                </span>
                <span className="text-[13px] opacity-80">
                  {pkg.priceString}
                  {pkg.kind === "annual" ? " · equivale a ~R$ 9,99/mês" : ""}
                </span>
              </Button>
            ))
          )}
        </div>

        {error ? (
          <p className="text-center text-[13px] text-rose-200" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => void restore()}
          disabled={restoring}
          className="mx-auto text-[13px] font-medium text-white/70 underline underline-offset-4 hover:text-white disabled:opacity-50"
        >
          {restoring ? "Restaurando…" : "Restaurar compras"}
        </button>

        <p className="text-center text-[11px] leading-relaxed text-white/50">
          Assinatura com renovação automática. 7 dias grátis para novos assinantes; depois, renova ao
          preço do plano escolhido até cancelar em Ajustes da loja.{" "}
          <a href="/termos-de-uso.html" target="_blank" rel="noreferrer" className="underline underline-offset-2">
            Termos de Uso
          </a>{" "}
          ·{" "}
          <a href="/politica-de-privacidade.html" target="_blank" rel="noreferrer" className="underline underline-offset-2">
            Privacidade
          </a>
        </p>
      </DialogContent>
    </Dialog>
  );
}
