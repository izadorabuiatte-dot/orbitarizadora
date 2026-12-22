/**
 * Limite diário gentil do chat de IA (camada local/dispositivo).
 *
 * - Conta autenticada no plano grátis: FREE_LOGGED_DAILY perguntas/dia
 * - Órbita Plus (entitlement ativo): sem limite
 *
 * É uma proteção de UX/custo no aparelho — NÃO é segurança: a
 * enforcement definitiva deve ser no servidor (contador por usuário
 * na Edge Function) quando o backend de IA for para produção.
 * Ver 12-monetizacao-implementacao.md.
 */

export const FREE_LOGGED_DAILY = 10;

export function aiDailyLimit(): number {
  return FREE_LOGGED_DAILY;
}

function todayKey(): string {
  // YYYY-MM-DD no fuso local do aparelho.
  return new Date().toLocaleDateString("sv-SE");
}

function storageKey(): string {
  return `orbita:ai-chat:logged:${todayKey()}`;
}

function readCount(): number {
  try {
    const n = Number.parseInt(localStorage.getItem(storageKey()) ?? "0", 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** Quantas perguntas ainda restam hoje (nunca negativo). */
export function getAiChatRemaining(): number {
  return Math.max(0, aiDailyLimit() - readCount());
}

/**
 * Tenta consumir uma pergunta de hoje.
 * Retorna true (e incrementa) se houver saldo; false se atingiu o limite.
 */
export function consumeAiChatQuestion(): boolean {
  if (getAiChatRemaining() <= 0) return false;
  try {
    localStorage.setItem(storageKey(), String(readCount() + 1));
  } catch {
    // localStorage indisponível: deixa passar (UX não trava por isso)
  }
  return true;
}
