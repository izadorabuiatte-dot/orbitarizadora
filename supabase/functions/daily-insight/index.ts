import { createClient } from "npm:@supabase/supabase-js@2";
import { createOpenAI } from "npm:@ai-sdk/openai";
import { streamText } from "npm:ai";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const INSTRUCTIONS = `Você é uma astróloga experiente e acolhedora. Escreva em português do Brasil uma dica para o dia, com base no mapa natal e nos trânsitos informados.
Regras: 3 a 4 frases curtas, tom prático e gentil, sem fatalismo, sem previsões médicas/financeiras. Cite no máximo 2 aspectos — dê preferência aos aspectos dos planetas rápidos (Sol, Lua, Mercúrio, Vênus, Marte), que movem o dia — e use SOMENTE aspectos das listas "Aspectos de planetas rápidos" e "Aspectos de planetas lentos" — nunca calcule nem invente outros. Ao citar, diga de qual lista o aspecto veio. Termine com uma sugestão concreta de foco para o dia. Sem títulos, sem listas, sem emojis.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const url = Deno.env.get("SUPABASE_URL")!;
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;
    if (!user) return json({ error: "Faça login para ver sua dica." }, 401);

    const body = await req.json().catch(() => ({}));
    const day = typeof body.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : null;
    const summary = typeof body.summary === "string" ? body.summary.slice(0, 3000) : "";
    if (!day || !summary) return json({ error: "Dados inválidos." }, 400);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: cached } = await admin
      .from("daily_insights").select("content").eq("user_id", user.id).eq("day", day).maybeSingle();
    if (cached) return json({ content: cached.content });

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return json({ error: "IA não configurada." }, 500);

    let gatewayStatus = 0;
    const provider = createOpenAI({
      baseURL: "https://ai.gateway.lovable.dev/v1",
      apiKey,
      headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      fetch: async (input, init) => {
        const r = await fetch(input, init);
        if (!r.ok) gatewayStatus = r.status;
        return r;
      },
    });
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system: INSTRUCTIONS,
      messages: [{ role: "user", content: `Dia: ${day}\n${summary}` }],
      abortSignal: req.signal,
      providerOptions: {
        openai: {
          store: false,
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    let content = "";
    try {
      content = (await result.text).trim();
    } catch (e) {
      console.error("gateway error", gatewayStatus, e);
      if (gatewayStatus === 429) return json({ error: "Muitas solicitações agora. Tente em instantes." }, 429);
      if (gatewayStatus === 402) return json({ error: "Os créditos de IA acabaram. Adicione créditos para continuar." }, 402);
      return json({ error: "Não foi possível gerar a dica agora." }, gatewayStatus || 500);
    }
    if (!content) return json({ error: "Não foi possível gerar a dica agora." }, 502);

    await admin.from("daily_insights").upsert({ user_id: user.id, day, content });
    return json({ content });
  } catch (e) {
    console.error(e);
    return json({ error: "Erro inesperado." }, 500);
  }
});
