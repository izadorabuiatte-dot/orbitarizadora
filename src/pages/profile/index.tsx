import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { Button } from "@/components/base/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cityLabel, searchCities, useProfile, type CityResult } from "@/lib/profile";
import { Paywall } from "@/components/tools/paywall";

const schema = z.object({
  full_name: z.string().trim().min(1, "Informe seu nome").max(100),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de nascimento"),
  birth_time: z.string().regex(/^\d{2}:\d{2}/, "Informe a hora de nascimento"),
});

const field = "min-w-0 border-white/30 bg-white/10 text-white placeholder:text-white/50 [color-scheme:dark]";

export default function ProfilePage() {
  const { user, loading: authLoading, deleteAccount } = useAuth();
  const { profile, loading } = useProfile(user?.id);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [city, setCity] = useState<{ label: string; lat: number; lon: number; tz: string } | null>(null);
  const [results, setResults] = useState<CityResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const isGuest = user?.id === "guest-user";

  useEffect(() => {
    document.title = "Seus dados de nascimento — Órbita";
  }, []);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name ?? user?.displayName ?? "");
      setDate(profile.birth_date ?? "");
      setTime(profile.birth_time?.slice(0, 5) ?? "");
      if (profile.birth_place && profile.latitude != null && profile.longitude != null && profile.timezone) {
        setCity({ label: profile.birth_place, lat: profile.latitude, lon: profile.longitude, tz: profile.timezone });
        setCityQuery(profile.birth_place);
      }
    } else if (user?.displayName && !name) {
      setName(user.displayName);
    }
  }, [profile, user?.displayName]);

  useEffect(() => {
    if (city && cityQuery === city.label) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => searchCities(cityQuery).then(setResults).catch(() => setResults([])), 300);
    return () => clearTimeout(t);
  }, [cityQuery, city]);

  if (!authLoading && !user) return <Navigate to="/entrar" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ full_name: name, birth_date: date, birth_time: time });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (!city) {
      toast.error("Escolha a cidade de nascimento na lista");
      return;
    }

    setBusy(true);
    const localPayload = {
      id: user!.id,
      full_name: parsed.data.full_name.slice(0, 100),
      birth_date: parsed.data.birth_date.slice(0, 10),
      birth_time: parsed.data.birth_time.slice(0, 8),
      birth_place: city.label.slice(0, 200),
      latitude: city.lat,
      longitude: city.lon,
      timezone: city.tz.slice(0, 100),
    };
    localStorage.setItem("astraplan_profile", JSON.stringify(localPayload));

    if (user && user.id !== "guest-user") {
      const path = `users/${user.id}`;
      try {
        const ref = doc(db, "users", user.id);
        const existingSnap = await getDoc(ref);
        const createdAt = existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp();
        await setDoc(ref, {
          ...localPayload,
          createdAt,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        setBusy(false);
        try {
          handleFirestoreError(err, OperationType.WRITE, path);
        } catch {
          toast.error("Não foi possível salvar seus dados na nuvem.");
          return;
        }
      }
    }

    setBusy(false);
    toast.success("Dados salvos com sucesso!");
    navigate("/plan");
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount();
      if (isGuest) return; // recarrega a página limpando o modo visitante
      toast.success("Sua conta e seus dados foram excluídos.");
      navigate("/entrar", { replace: true });
    } catch (err) {
      console.error("Erro ao excluir conta:", err);
      toast.error("Não foi possível excluir agora. Tente de novo ou fale com o suporte no WhatsApp.");
      setDeletingAccount(false);
    }
  };

  return (
    <CalcCanvas
      appName="Órbita"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={32} />} className="size-8" />}
      className="max-w-lg"
    >
      <form
        onSubmit={submit}
        className="flex flex-col gap-4 rounded-3xl border border-white/20 bg-white/10 p-6 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-2xl backdrop-saturate-150"
      >
        <div className="flex flex-col gap-1 text-center">
          <h1 className="font-headline text-2xl font-normal">Seus dados de nascimento</h1>
          <p className="text-sm text-white/70">
            Usamos para calcular seu mapa natal. Quanto mais exata a hora, mais preciso o ascendente.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nome</Label>
          <Input
            id="name"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            className={field}
            disabled={loading}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="date">Data</Label>
            <Input
              id="date"
              type="date"
              value={date}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setDate(e.target.value)}
              className={field}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="time">Hora</Label>
            <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="city">Cidade de nascimento</Label>
          <Input
            id="city"
            autoComplete="off"
            placeholder="Ex.: São Paulo"
            value={cityQuery}
            onChange={(e) => {
              setCityQuery(e.target.value);
              setCity(null);
            }}
            className={field}
          />
          {results.length > 0 ? (
            <ul className="max-h-48 w-full overflow-y-auto overscroll-contain rounded-2xl bg-[color:var(--tint-from)] py-1 shadow-xl ring-1 ring-white/20">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className="w-full px-4 py-2.5 text-left text-sm hover:bg-white/10"
                    onClick={() => {
                      const label = cityLabel(r);
                      setCity({ label, lat: r.latitude, lon: r.longitude, tz: r.timezone });
                      setCityQuery(label);
                    }}
                  >
                    {cityLabel(r)}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <Button
          type="submit"
          disabled={busy}
          className="mt-2 h-11 bg-white text-[color:var(--tint-pill-text)] hover:bg-white/90"
        >
          Ver meu planner astrológico
        </Button>
      </form>

      <section className="mt-5 flex flex-col gap-2 rounded-3xl border border-violet-300/30 bg-gradient-to-br from-[#8d49f7]/25 to-[#6b53ff]/15 p-6 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
        <h2 className="font-headline text-lg font-normal">Órbita Plus</h2>
        <p className="text-sm text-white/75">
          Trânsitos pessoais detalhados, alertas de céu, calendário lunar completo e Astrólogo IA sem
          limite diário.
        </p>
        <Button
          type="button"
          onClick={() => setPaywallOpen(true)}
          className="mt-2 h-11 self-start bg-gradient-to-r from-[#8d49f7] to-[#6b53ff] text-white shadow-[0_12px_28px_-8px_rgba(122,78,251,0.55)] hover:opacity-95"
        >
          Ver planos
        </Button>
      </section>

      <section className="mt-5 flex flex-col gap-2 rounded-3xl border border-rose-300/25 bg-rose-950/25 p-6 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
        <h2 className="font-headline text-lg font-normal text-rose-100">Zona de risco</h2>
        <p className="text-sm text-rose-100/70">
          {isGuest
            ? "Você está no modo visitante: seus dados ficam só neste aparelho. Apagar remove seu planner, perfil e preferências daqui."
            : "Excluir sua conta apaga permanentemente seu perfil, seu mapa e todo o seu planner da nuvem e deste aparelho. Esta ação não pode ser desfeita."}
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              className="mt-2 h-11 self-start bg-rose-600 text-white hover:bg-rose-500"
            >
              {isGuest ? "Apagar dados deste aparelho" : "Excluir minha conta"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {isGuest ? "Apagar os dados deste aparelho?" : "Excluir sua conta permanentemente?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {isGuest
                  ? "Seu planner, perfil e preferências salvos neste aparelho serão apagados."
                  : "Seu login, dados de nascimento, mapa e todo o planner serão apagados da nuvem e deste aparelho. Não há como recuperar depois."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingAccount}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                disabled={deletingAccount}
                className="bg-rose-600 text-white hover:bg-rose-500"
                onClick={(e) => {
                  e.preventDefault();
                  void handleDeleteAccount();
                }}
              >
                {deletingAccount
                  ? "Excluindo…"
                  : isGuest
                    ? "Apagar dados"
                    : "Excluir conta"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>

      <nav className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] text-white/60">
        <a href="/politica-de-privacidade.html" target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-white hover:underline">
          Política de Privacidade
        </a>
        <a href="/termos-de-uso.html" target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-white hover:underline">
          Termos de Uso
        </a>
        <a href="/excluir-conta.html" target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-white hover:underline">
          Excluir conta
        </a>
      </nav>

      <Paywall open={paywallOpen} onOpenChange={setPaywallOpen} />
    </CalcCanvas>
  );
}
