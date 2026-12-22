import { useEffect, useState } from "react";
import { IconCheck, IconSend, IconSparkles, IconWand } from "@tabler/icons-react";
import { Button } from "@/components/base/button";
import { Input } from "@/components/ui/input";
import { PlanetGlyph, planetKeyFromText } from "@/components/astro-glyphs";
import { formatWhen, signOf } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import type { Event } from "@/lib/study-planner-store";
import type { IsoDate } from "@/lib/week-utils";
import { cn } from "@/lib/utils";
import { auth as firebaseAuth } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { aiDailyLimit, consumeAiChatQuestion, getAiChatRemaining } from "@/lib/ai-quota";
import { getSubscriptionStatus } from "@/lib/subscription";
import { Paywall } from "@/components/tools/paywall";
import { Link } from "react-router-dom";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  suggestedTip?: string;
}

export interface AstrologerTopicContext {
  title: string;
  date: IsoDate;
  time: string;
  lines: string[];
}

export interface AstrologerChatProps {
  // Modo compromisso (sheet de evento) — campos opcionais quando topic é usado
  title?: string;
  date?: IsoDate;
  time?: string;
  isTest?: boolean;
  description?: string;
  // Modo tópico (mandala): foco numa seleção (planeta/aspecto)
  topic?: AstrologerTopicContext;
  defaultOpen?: boolean;
  astro?: DayAstro;
  dayEvents?: Event[];
  onApplyTip?: (tip: string) => void;
}

const QUICK_PROMPTS = [
  "Qual a melhor estratégia para este compromisso?",
  "Como os trânsitos de hoje influenciam esse horário?",
  "Me dê uma dica curta e exata para o cartão",
];

const TOPIC_QUICK_PROMPTS = [
  "O que isso significa para mim hoje?",
  "Como posso aproveitar essa energia na prática?",
  "O que devo observar ou evitar aqui?",
];

export function AstrologerChat({
  title,
  date,
  time,
  isTest,
  description,
  astro,
  dayEvents = [],
  onApplyTip,
  topic,
  defaultOpen = false,
}: AstrologerChatProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [isPlus, setIsPlus] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  const { user } = useAuth();
  const canUseChat = Boolean(
    user &&
      user.id !== "guest-user" &&
      user.emailVerified &&
      firebaseAuth.currentUser?.emailVerified,
  );
  const quotaLimit = aiDailyLimit();
  const quickPrompts = topic ? TOPIC_QUICK_PROMPTS : QUICK_PROMPTS;

  const refreshQuota = async () => {
    if (!canUseChat) {
      setIsPlus(false);
      setRemaining(null);
      return;
    }
    if (canUseChat && user) {
      const status = await getSubscriptionStatus(user.id).catch(() => null);
      if (status?.isPlus) {
        setIsPlus(true);
        setRemaining(null);
        return;
      }
    }
    setIsPlus(false);
    setRemaining(getAiChatRemaining());
  };

  useEffect(() => {
    void refreshQuota();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUseChat, user?.id]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    if (!canUseChat) {
      setError("Entre com sua conta Google para usar o chat.");
      return;
    }

    // Limite diário gentil (visitante/grátis). Plus = sem limite.
    // Sem RevenueCat configurado, getSubscriptionStatus retorna não-Plus.
    if (!isPlus) {
      if (user) {
        const status = await getSubscriptionStatus(user.id).catch(() => null);
        if (status?.isPlus) {
          setIsPlus(true);
        } else if (!consumeAiChatQuestion()) {
          setError("Você atingiu o limite gratuito de perguntas de hoje. O Órbita Plus libera o chat sem limite diário.");
          setPaywallOpen(true);
          return;
        }
      }
      setRemaining(getAiChatRemaining());
    }

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: "user",
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setError(null);
    setLoading(true);

    const moonPos = astro?.transits.find((t) => t.name === "Lua");
    const astroContext = astro
      ? {
          moonPhase: astro.phase.name,
          moonSign: moonPos ? signOf(moonPos.lon).sign : undefined,
          retrogrades: astro.transits.filter((t) => t.retro).map((t) => t.name),
          aspects: astro.aspects.slice(0, 8).map((a) => ({
            transit: a.transit.name,
            aspect: a.aspect.name,
            natal: a.natal.name,
            orb: `${a.orb.toFixed(1)}°`,
            timing: a.timing
              ? `Exato ${formatWhen(a.timing.exact)} (janela ${formatWhen(a.timing.start)} – ${formatWhen(a.timing.end)})`
              : undefined,
          })),
        }
      : undefined;

    try {
      const payload = {
        commitment: topic
          ? { title: topic.title, date: topic.date, time: topic.time, isTest: false, description: topic.lines.join("\n") }
          : { title, date, time, isTest, description },
        topic: topic
          ? { title: topic.title, date: topic.date, time: topic.time, context: topic.lines.join("\n") }
          : undefined,
        astroContext,
        dayEvents: dayEvents.map((e) => ({
          title: e.title,
          time: e.time,
          isTest: e.isTest,
        })),
        messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
      };

      let data: { reply?: string; suggestedTip?: string; error?: string } = {};

      const fbUser = firebaseAuth.currentUser;
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
      if (!fbUser) {
        throw new Error("Entre com sua conta Google para usar o chat.");
      }
      if (!supabaseUrl || !supabaseKey) {
        throw new Error("O chat está temporariamente indisponível. Tente novamente mais tarde.");
      }

      const token = await fbUser.getIdToken();
      const res = await fetch(`${supabaseUrl}/functions/v1/astrologer-chat`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const rawText = await res.text();
      if (rawText) {
        try {
          data = JSON.parse(rawText) as typeof data;
        } catch {
          if (!res.ok) {
            throw new Error(`Não foi possível consultar o astrólogo agora (HTTP ${res.status}).`);
          }
          throw new Error("A resposta do astrólogo veio em um formato inesperado. Tente novamente.");
        }
      }
      if (res.status === 429) {
        setPaywallOpen(true);
      }
      if (!res.ok || data.error) {
        throw new Error(data.error || "Não foi possível consultar o astrólogo agora.");
      }

      const modelMsg: ChatMessage = {
        id: `${Date.now()}-m`,
        role: "model",
        text: data.reply || "",
        suggestedTip: data.suggestedTip || undefined,
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      if (rawMsg.toLowerCase().includes("did not match the expected pattern")) {
        setError("Falha temporária na comunicação com o astrólogo. Tente enviar novamente.");
      } else {
        setError(rawMsg || "Erro ao conectar com o astrólogo IA.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-white/20 bg-white/[0.07] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-cyan-200 shadow-inner">
            <IconSparkles className="size-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-white">Astrólogo IA · Preditiva</p>
            <p className="text-[11px] text-white/60">
              {!canUseChat
                ? "Entre com sua conta Google para usar o chat"
                : isPlus
                ? "Órbita Plus · sem limite diário"
                : remaining !== null
                  ? `${remaining} de ${quotaLimit} perguntas grátis hoje · plano grátis`
                  : "Converse sobre seus trânsitos e compromissos do dia"}
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setOpen((v) => !v)}
          className="h-7 rounded-xl border border-white/20 bg-white/10 px-2.5 text-[11px] text-white hover:bg-white/20 hover:text-white"
        >
          {open ? "Recolher" : "Consultar"}
        </Button>
      </div>

      {open ? (
        <div className="flex flex-col gap-2.5 pt-1">
          {!canUseChat ? (
            <div className="flex flex-col gap-2 rounded-xl border border-white/15 bg-white/10 p-3 text-xs text-white/80">
              <p>Entre com sua conta Google para conversar com o astrólogo.</p>
              <Button asChild size="sm" className="self-start bg-white text-[color:var(--tint-pill-text)] hover:bg-white/90">
                <Link to="/entrar">Entrar</Link>
              </Button>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(prompt)}
                  className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-left text-[11px] text-white/85 transition hover:bg-white/20 hover:text-white"
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "flex flex-col gap-1.5 rounded-2xl px-3 py-2 text-xs leading-relaxed",
                    m.role === "user"
                      ? "ml-6 self-end border border-white/20 bg-white/20 text-white"
                      : "mr-4 self-start border border-cyan-300/20 bg-[#120b36]/55 text-white/95",
                  )}
                >
                  {m.role === "model" ? (
                    <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-cyan-200/80">
                      <PlanetGlyph planet={planetKeyFromText(m.text)} className="size-3" />
                      <span>Astrólogo</span>
                    </div>
                  ) : null}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.role === "model" && m.suggestedTip && onApplyTip ? (
                    <div className="mt-1 flex flex-col gap-1.5 rounded-xl border border-white/15 bg-white/10 p-2">
                      <p className="text-[11px] italic text-slate-200/90">“{m.suggestedTip}”</p>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyTip?.(m.suggestedTip!);
                          setAppliedId(m.id);
                        }}
                        className="inline-flex items-center gap-1 self-start rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[color:var(--tint-pill-text)] transition hover:bg-white/90"
                      >
                        {appliedId === m.id ? (
                          <>
                            <IconCheck className="size-3" />
                            <span>Aplicada no cartão</span>
                          </>
                        ) : (
                          <>
                            <IconWand className="size-3" />
                            <span>Aplicar dica no cartão</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
              {loading ? (
                <div className="mr-4 self-start rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white/70">
                  Lendo seus trânsitos individuais…
                </div>
              ) : null}
            </div>
          )}

          {error ? (
            <p className="text-[11px] text-rose-200" role="alert">
              {error}
            </p>
          ) : null}

          {canUseChat ? <div className="flex items-center gap-1.5">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void sendMessage(input);
                }
              }}
              placeholder={topic ? "Pergunte sobre este ponto da mandala…" : "Pergunte ao astrólogo sobre este compromisso…"}
              disabled={loading}
              className="field-tonal h-11 sm:h-9 flex-1 text-xs focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            <Button
              type="button"
              size="icon"
              disabled={loading || !input.trim()}
              onClick={() => void sendMessage(input)}
              aria-label="Enviar mensagem ao astrólogo"
              className="size-11 sm:size-9 shrink-0 rounded-xl bg-white text-[color:var(--tint-pill-text)] hover:bg-white/90 disabled:opacity-50"
            >
              <IconSend className="size-4" />
            </Button>
          </div> : null}
        </div>
      ) : null}

      <Paywall
        open={paywallOpen}
        onOpenChange={setPaywallOpen}
        onPurchased={() => {
          setIsPlus(true);
          setRemaining(null);
        }}
      />
    </div>
  );
}
