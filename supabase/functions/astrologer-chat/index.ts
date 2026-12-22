// astrologer-chat — Edge Function (Supabase)
// Chat autenticado por Firebase para a web e para o app Capacitor.
// Secrets necessárias no Supabase:
//   GEMINI_API_KEY (ou ASTRO_GEMINI_KEY) — IA
//   FIREBASE_PROJECT_ID — projeto que emitiu o ID token
//   SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY — enforcement do limite diário
//   REVENUECAT_SECRET_API_KEY (opcional) — p/ Plus ilimitado no servidor
// Autenticação: o login do app é Firebase (Google), então validamos o
// ID token do Firebase via JWKS do Google — nenhuma sessão Supabase é
// necessária no cliente. FIREBASE_PROJECT_ID é opcional (tem default).
// Limite diário (fail-closed): tabela public.ai_usage +
// increment_ai_usage() — ver migrations/20261214120000_ai_usage.sql.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@^5.9.6";
import { createClient } from "npm:@supabase/supabase-js@2";

const FIREBASE_PROJECT_ID = Deno.env.get("FIREBASE_PROJECT_ID");
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/serviceAccounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

interface FirebaseClaims {
  sub?: string;
  email_verified?: boolean;
  firebase?: {
    sign_in_provider?: string;
  };
}

async function verifyFirebaseUser(req: Request): Promise<FirebaseClaims | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    return payload as FirebaseClaims;
  } catch {
    return null;
  }
}

const AI_FEATURE = "astrologer-chat";
const FREE_LOGGED_DAILY = 10;

function saoPauloDay(): string {
  // YYYY-MM-DD no fuso de Brasília — montado por partes porque o
  // formato localizado de en-CA varia entre runtimes (ICU).
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

async function hasActivePlus(uid: string): Promise<boolean> {
  const secretKey = Deno.env.get("REVENUECAT_SECRET_API_KEY")?.trim();
  if (!secretKey) return false;
  try {
    const res = await fetch(
      `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(uid)}`,
      { headers: { Authorization: `Bearer ${secretKey}` } },
    );
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    const ent = data?.subscriber?.entitlements?.orbita_plus;
    if (!ent) return false;
    if (!ent.expires_date) return true; // sem expiração = acesso vitalício
    return new Date(ent.expires_date).getTime() > Date.now();
  } catch {
    return false;
  }
}

/**
 * Conta +1 chamada no dia (Brasília) e diz se pode prosseguir.
 * Plus = sempre liberado, sem contar. Se a tabela/RPC ainda não existir
 * (migration não aplicada), falha aberta com log — o limite local do
 * app continua valendo até o deploy completo.
 */
async function consumeAiUsage(
  claims: FirebaseClaims,
): Promise<{ allowed: boolean; limit: number; plus: boolean; unavailable?: boolean }> {
  const limit = FREE_LOGGED_DAILY;
  const uid = claims.sub ?? "";
  if (!uid) return { allowed: false, limit, plus: false, unavailable: true };
  if (await hasActivePlus(uid)) return { allowed: true, limit, plus: true };

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return { allowed: false, limit, plus: false, unavailable: true };

  try {
    const admin = createClient(url, serviceKey);
    const { data, error } = await admin.rpc("increment_ai_usage", {
      p_uid: uid,
      p_day: saoPauloDay(),
      p_feature: AI_FEATURE,
      p_limit: limit,
    });
    if (error) throw error;
    const count = Number(data);
    if (!Number.isFinite(count) || count < 1) {
      throw new Error("increment_ai_usage returned an invalid count");
    }
    return { allowed: count <= limit, limit, plus: false };
  } catch (err) {
    console.error("ai_usage: falha ao contar; chat bloqueado:", err);
    return { allowed: false, limit, plus: false, unavailable: true };
  }
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

interface ChatTurn {
  role: "user" | "model";
  text: string;
}

interface AstrologerRequestBody {
  commitment?: {
    title?: string;
    date?: string;
    time?: string;
    isTest?: boolean;
    description?: string;
  };
  astroContext?: {
    moonPhase?: string;
    moonSign?: string;
    retrogrades?: string[];
    aspects?: Array<{
      transit: string;
      aspect: string;
      natal: string;
      orb: string;
      timing?: string;
    }>;
  };
  topic?: {
    title?: string;
    date?: string;
    time?: string;
    context?: string;
  };
  dayEvents?: Array<{
    title: string;
    time?: string;
    isTest?: boolean;
  }>;
  messages?: ChatTurn[];
}

function normalizeContents(messages: ChatTurn[]) {
  const cleaned = messages
    .map((m) => ({
      role: (m.role === "model" ? "model" : "user") as "user" | "model",
      text: String(m.text ?? "").trim().slice(0, 2000),
    }))
    .filter((m) => m.text.length > 0);

  // Gemini generateContent expects the conversation to start with a user turn and alternate roles.
  const merged: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  for (const item of cleaned) {
    if (merged.length === 0 && item.role === "model") continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${item.text}`;
    } else {
      merged.push({ role: item.role, parts: [{ text: item.text }] });
    }
  }
  return merged;
}

function parseAstrologerReply(rawText: string, commitmentTitle?: string): { reply: string; suggestedTip: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      reply: "Os trânsitos de hoje pedem atenção ao ritmo e clareza antes de agir.",
      suggestedTip: commitmentTitle
        ? `Foque em ${commitmentTitle} com presença e calma.`
        : "Mantenha o foco e observe o momento.",
    };
  }

  // If the model happened to emit JSON anyway, unwrap it gracefully.
  const jsonMatch = trimmed.match(/\{[\s\S]*"reply"\s*:[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const obj = JSON.parse(jsonMatch[0]) as { reply?: unknown; suggestedTip?: unknown };
      if (typeof obj.reply === "string" && obj.reply.trim()) {
        return {
          reply: obj.reply.trim(),
          suggestedTip: typeof obj.suggestedTip === "string" ? obj.suggestedTip.trim().slice(0, 260) : "",
        };
      }
    } catch {
      // Fall through to natural-text parsing
    }
  }

  // Extract optional [DICA]: ... line at the end while keeping conversation open.
  const tipMatch = trimmed.match(/(?:^|\n)\s*\[?DICA\]?\s*:\s*(.+)$/i);
  if (tipMatch) {
    const suggestedTip = tipMatch[1].trim().replace(/^["“]|["”]$/g, "").slice(0, 260);
    const reply = trimmed.slice(0, tipMatch.index).trim();
    return {
      reply: reply || trimmed,
      suggestedTip,
    };
  }

  return { reply: trimmed, suggestedTip: "" };
}

async function geminiGenerate(apiKey: string, model: string, contents: unknown, systemInstruction: string, useThinking: boolean): Promise<string> {
  const generationConfig: Record<string, unknown> = {};
  if (useThinking) generationConfig.thinkingConfig = { thinkingLevel: "LOW" };
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig,
      }),
    },
  );
  const raw = await res.text();
  if (!res.ok) {
    const err = new Error(`Gemini HTTP ${res.status}: ${raw.slice(0, 300)}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  const data = JSON.parse(raw) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    if (!FIREBASE_PROJECT_ID) {
      return json({ error: "Autenticação do chat não configurada no servidor." }, 500);
    }
    const claims = await verifyFirebaseUser(req);
    if (
      !claims ||
      claims.email_verified !== true ||
      claims.firebase?.sign_in_provider === "anonymous"
    ) {
      return json({ error: "Entre com uma conta Google verificada para usar o chat." }, 401);
    }

    const apiKey = (Deno.env.get("ASTRO_GEMINI_KEY") || Deno.env.get("GEMINI_API_KEY"))?.trim();
    if (!apiKey) return json({ error: "IA não configurada no servidor." }, 500);

    const body = ((await req.json().catch(() => ({}))) ?? {}) as AstrologerRequestBody;
    const commitment = body.commitment ?? {};
    const astro = body.astroContext ?? {};
    const dayEvents = Array.isArray(body.dayEvents) ? body.dayEvents.slice(0, 20) : [];
    const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];

    const contents = normalizeContents(messages);
    if (contents.length === 0) return json({ error: "Envie uma mensagem para consultar o astrólogo." }, 400);

    const aspectsSummary =
      astro.aspects && astro.aspects.length > 0
        ? astro.aspects
            .slice(0, 8)
            .map(
              (a) =>
                `- ${a.transit} em ${a.aspect} com ${a.natal} natal (orbe ${a.orb}${a.timing ? `, ${a.timing}` : ""})`,
            )
            .join("\n")
        : "- Sem aspectos individuais exatos listados; considere a fase lunar e os retrógrados.";

    const retroSummary =
      astro.retrogrades && astro.retrogrades.length > 0 ? astro.retrogrades.join(", ") : "Nenhum planeta retrógrado relevante";

    const scheduleSummary =
      dayEvents.length > 0
        ? dayEvents.map((e) => `- ${e.time ? `${e.time} ` : ""}${e.title}${e.isTest ? " [Prova/Avaliação]" : ""}`).join("\n")
        : "- Nenhum outro compromisso cadastrado neste dia ainda.";

    const systemInstruction = `Você é um astrólogo preditivo experiente, acolhedor e conversacional do Órbita, especialista em trânsitos individuais sobre o mapa natal, ciclos lunares e gestão de tempo consciente.
Responda sempre em português do Brasil, de forma livre, empática, direta, prática e personalizada — nunca genérica.
Você pode conversar abertamente sobre qualquer dúvida da pessoa (não só sobre o cartão, mas sobre os trânsitos do dia, energia emocional, estudos, trabalho, timing ou perguntas de acompanhamento).

CONTEXTO DO COMPROMISSO ATUAL:
- Título: ${commitment.title?.trim() || "(sem título ainda)"}
- Data: ${commitment.date || "não informada"}
- Horário: ${commitment.time || "não definido"}
- Tipo: ${commitment.isTest ? "Prova / Avaliação importante" : "Compromisso / Sessão de estudo ou rotina"}
- Observações do usuário: ${commitment.description?.trim() || "nenhuma"}

TRÂNSITOS ASTROLÓGICOS INDIVIDUAIS DO DIA:
- Fase da Lua: ${astro.moonPhase || "não informada"}${astro.moonSign ? ` em ${astro.moonSign}` : ""}
- Planetas retrógrados: ${retroSummary}
- Aspectos individuais (trânsito -> natal):
${aspectsSummary}

OUTROS COMPROMISSOS DA PESSOA NESTE DIA:
${scheduleSummary}

${body.topic ? `\nTÓPICO SELECIONADO NA MANDALA (foco principal da conversa — responda sobre ELE, usando o contexto abaixo e apenas os aspectos listados; não invente outros):\n- Título: ${body.topic.title || "(sem título)"}\n- Data/hora da mandala: ${body.topic.date || "não informada"} ${body.topic.time || ""}\n${body.topic.context || ""}\n` : ""}
COMO RESPONDER:
- Converse naturalmente em texto corrido (sem JSON, sem formatação rígida).
- Quando fizer sentido para o compromisso ou momento, cruze diretamente os trânsitos listados (citando o planeta, aspecto ou Lua relevante) e considere a agenda do dia.
- Se houver uma dica prática e curta que a pessoa possa salvar no cartão do compromisso, termine sua resposta com uma linha separada exatamente neste formato:
DICA: <texto curto de até 160 caracteres começando pelo astro principal, ex.: Lua em Virgem: divida a leitura em blocos curtos.>
- Se a pergunta for puramente conversacional e não pedir uma dica de cartão, não precisa incluir a linha DICA.`;

    // Enforcement no servidor: conta a chamada ANTES de gastar IA.
    // Falhas de configuração/contagem bloqueiam o chat em vez de liberar uso sem limite.
    const usage = await consumeAiUsage(claims);
    if (usage.unavailable) {
      return json(
        {
          error: "O limite de uso do chat está temporariamente indisponível. Tente novamente mais tarde.",
          code: "AI_USAGE_UNAVAILABLE",
        },
        503,
      );
    }
    if (!usage.allowed) {
      return json(
        {
          error: "Você atingiu o limite gratuito de perguntas de hoje. O Órbita Plus libera o chat sem limite diário.",
          code: "AI_LIMIT_REACHED",
          limit: usage.limit,
          remaining: 0,
        },
        429,
      );
    }

    const attempts = [
      { model: "gemini-4-hydrogen", useThinking: true, delayMs: 0 },
      { model: "gemini-3.1-flash-lite", useThinking: false, delayMs: 600 },
      { model: "gemini-4-hydrogen", useThinking: true, delayMs: 1200 },
    ];

    let reply = "";
    let lastErr: unknown;
    for (const attempt of attempts) {
      if (attempt.delayMs > 0) await new Promise((r) => setTimeout(r, attempt.delayMs));
      try {
        reply = await geminiGenerate(apiKey, attempt.model, contents, systemInstruction, attempt.useThinking);
        break;
      } catch (err) {
        lastErr = err;
        const status = (err as { status?: number })?.status;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient = status === 503 || status === 429 || msg.includes("UNAVAILABLE") || msg.includes("high demand");
        if (!isTransient) throw err;
        console.warn(`Tentativa (${attempt.model}) indisponível temporariamente:`, msg);
      }
    }
    if (!reply) throw lastErr;

    const parsed = parseAstrologerReply(reply, commitment.title);
    return json(parsed);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro ao consultar o astrólogo IA.";
    if (message.includes("API_KEY_INVALID") || message.includes("API key not valid")) {
      return json({ error: "Chave da API Gemini inválida ou não autorizada no servidor." }, 400);
    }
    if (message.includes("PERMISSION_DENIED")) {
      return json({ error: "Permissão negada na API Gemini. Verifique a chave no servidor." }, 403);
    }
    if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
      return json({ error: "Limite de consultas atingido no momento. Aguarde alguns segundos e tente novamente." }, 429);
    }
    if (message.includes("503") || message.includes("UNAVAILABLE")) {
      return json({ error: "O serviço do Gemini está com alta demanda no momento. Tente novamente em alguns segundos." }, 503);
    }
    console.error("astrologer-chat error:", message);
    return json({ error: "Não foi possível obter a resposta do astrólogo agora. Tente novamente." }, 500);
  }
});
