import { Capacitor } from "@capacitor/core";

/**
 * Órbita Plus — camada de assinaturas (RevenueCat).
 *
 * Pronta para plugar: basta cadastrar os produtos nas lojas (IDs em
 * 12-monetizacao-implementacao.md), criar o entitlement `orbita_plus`
 * no RevenueCat e informar as chaves PÚBLICAS do SDK via env:
 *   VITE_REVENUECAT_IOS_KEY / VITE_REVENUECAT_ANDROID_KEY
 *   (ou VITE_REVENUECAT_API_KEY_PUBLIC genérica)
 *
 * Segurança: nenhuma função aqui lança erro para a UI — sem chave ou
 * fora do app nativo, tudo degrada para "não configurado" e a paywall
 * mostra o estado de prévia. O import do SDK é dinâmico para não pesar
 * no bundle web.
 */

export const PLUS_ENTITLEMENT = "orbita_plus";

export interface OrbitaPackage {
  /** Package identifier do RevenueCat (ex.: $rc_monthly / $rc_annual). */
  id: string;
  kind: "monthly" | "annual" | "other";
  productId: string;
  title: string;
  /** Preço já formatado pela loja (ex.: "R$ 19,90"). */
  priceString: string;
}

export interface SubscriptionStatus {
  configured: boolean;
  isPlus: boolean;
  expirationDate: string | null;
}

interface RcStoreProduct {
  identifier?: string;
  title?: string;
  priceString?: string;
}
interface RcPackage {
  identifier: string;
  packageType?: string;
  product?: RcStoreProduct;
}
interface RcCustomerInfo {
  entitlements?: {
    active?: Record<string, { expirationDate?: string | null } | undefined>;
  };
}
interface PurchasesPluginLike {
  configure: (cfg: { apiKey: string; appUserID?: string }) => Promise<void>;
  logIn: (userId: string) => Promise<unknown>;
  getOfferings: () => Promise<{ current?: { availablePackages?: RcPackage[] } | null }>;
  purchasePackage: (opts: { aPackage: RcPackage }) => Promise<{ customerInfo: RcCustomerInfo }>;
  restorePurchases: () => Promise<RcCustomerInfo>;
  getCustomerInfo: () => Promise<RcCustomerInfo>;
}

let purchases: PurchasesPluginLike | null = null;
let configured = false;
let configuredKey: string | null = null;
const rawPackages = new Map<string, RcPackage>();

function apiKeyForPlatform(): string | null {
  const env = import.meta.env as Record<string, string | undefined>;
  const platform = Capacitor.getPlatform();
  const specific =
    platform === "ios"
      ? env.VITE_REVENUECAT_IOS_KEY
      : platform === "android"
        ? env.VITE_REVENUECAT_ANDROID_KEY
        : undefined;
  return (specific || env.VITE_REVENUECAT_API_KEY_PUBLIC || "").trim() || null;
}

async function loadPurchases(userId?: string): Promise<PurchasesPluginLike | null> {
  const apiKey = apiKeyForPlatform();
  if (!apiKey) return null;
  try {
    if (!purchases) {
      const mod = await import("@revenuecat/purchases-capacitor");
      purchases = mod.Purchases as unknown as PurchasesPluginLike;
    }
    if (!configured || configuredKey !== apiKey) {
      await purchases.configure({ apiKey, ...(userId ? { appUserID: userId } : {}) });
      configured = true;
      configuredKey = apiKey;
    } else if (userId) {
      await purchases.logIn(userId).catch(() => undefined);
    }
    return purchases;
  } catch (err) {
    console.warn("[subscription] falha ao inicializar RevenueCat:", err);
    return null;
  }
}

function statusFrom(info: RcCustomerInfo | null | undefined): SubscriptionStatus {
  const ent = info?.entitlements?.active?.[PLUS_ENTITLEMENT];
  return {
    configured: true,
    isPlus: Boolean(ent),
    expirationDate: ent?.expirationDate ?? null,
  };
}

/** Status atual do Órbita Plus. Nunca lança. */
export async function getSubscriptionStatus(userId?: string): Promise<SubscriptionStatus> {
  const rc = await loadPurchases(userId);
  if (!rc) return { configured: false, isPlus: false, expirationDate: null };
  try {
    return statusFrom(await rc.getCustomerInfo());
  } catch {
    return { configured: true, isPlus: false, expirationDate: null };
  }
}

function kindOf(pkg: RcPackage): OrbitaPackage["kind"] {
  const id = `${pkg.identifier} ${pkg.product?.identifier ?? ""} ${pkg.packageType ?? ""}`.toLowerCase();
  if (id.includes("annual") || id.includes("year") || id.includes("anual")) return "annual";
  if (id.includes("month") || id.includes("mensal")) return "monthly";
  return "other";
}

/** Pacotes da offering atual (monthly/annual do Órbita Plus). Nunca lança. */
export async function getOrbitaPackages(userId?: string): Promise<OrbitaPackage[]> {
  const rc = await loadPurchases(userId);
  if (!rc) return [];
  try {
    const offerings = await rc.getOfferings();
    const available = offerings.current?.availablePackages ?? [];
    rawPackages.clear();
    const out: OrbitaPackage[] = [];
    for (const pkg of available) {
      const productId = pkg.product?.identifier ?? "";
      if (productId && !productId.startsWith("orbita_plus")) continue;
      rawPackages.set(pkg.identifier, pkg);
      out.push({
        id: pkg.identifier,
        kind: kindOf(pkg),
        productId,
        title: pkg.product?.title ?? pkg.identifier,
        priceString: pkg.product?.priceString ?? "",
      });
    }
    return out;
  } catch {
    return [];
  }
}

/** Compra um pacote pelo identifier. Retorna true se o Plus ficou ativo.
 *  userId = UID do Firebase do app: mantém o MESMO id no RevenueCat para
 *  o servidor reconhecer o Plus (enforcement) sem pedir a chave ao cliente. */
export async function purchaseOrbitaPackage(packageId: string, userId?: string): Promise<boolean> {
  const rc = await loadPurchases(userId);
  if (!rc) return false;
  try {
    if (!rawPackages.has(packageId)) await getOrbitaPackages(userId);
    const pkg = rawPackages.get(packageId);
    if (!pkg) return false;
    const result = await rc.purchasePackage({ aPackage: pkg });
    return Boolean(result.customerInfo.entitlements?.active?.[PLUS_ENTITLEMENT]);
  } catch {
    return false;
  }
}

/** Restaura compras (obrigatório no iOS). Retorna true se o Plus estiver ativo. */
export async function restoreOrbitaPurchases(): Promise<boolean> {
  const rc = await loadPurchases();
  if (!rc) return false;
  try {
    const info = await rc.restorePurchases();
    return Boolean(info.entitlements?.active?.[PLUS_ENTITLEMENT]);
  } catch {
    return false;
  }
}
