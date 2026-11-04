import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { Button } from "@/components/base/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { cityLabel, searchCities, useProfile, type CityResult } from "@/lib/profile";

const schema = z.object({
  full_name: z.string().trim().min(1, "Informe seu nome").max(100),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de nascimento"),
  birth_time: z.string().regex(/^\d{2}:\d{2}/, "Informe a hora de nascimento"),
});

const field = "min-w-0 border-white/30 bg-white/10 text-white placeholder:text-white/50 [color-scheme:dark]";

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading } = useProfile(user?.id);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [city, setCity] = useState<{ label: string; lat: number; lon: number; tz: string } | null>(null);
  const [results, setResults] = useState<CityResult[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { document.title = "Seus dados de nascimento — AstraPlan"; }, []);
  useEffect(() => {
    if (!profile) return;
    setName(profile.full_name ?? "");
    setDate(profile.birth_date ?? "");
    setTime(profile.birth_time?.slice(0, 5) ?? "");
    if (profile.birth_place && profile.latitude != null && profile.longitude != null && profile.timezone) {
      setCity({ label: profile.birth_place, lat: profile.latitude, lon: profile.longitude, tz: profile.timezone });
      setCityQuery(profile.birth_place);
    }
  }, [profile]);

  useEffect(() => {
    if (city && cityQuery === city.label) { setResults([]); return; }
    const t = setTimeout(() => searchCities(cityQuery).then(setResults).catch(() => setResults([])), 300);
    return () => clearTimeout(t);
  }, [cityQuery, city]);

  if (!authLoading && !user) return <Navigate to="/entrar" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ full_name: name, birth_date: date, birth_time: time });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    if (!city) { toast.error("Escolha a cidade de nascimento na lista"); return; }
    setBusy(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user!.id, ...parsed.data,
      birth_place: city.label, latitude: city.lat, longitude: city.lon, timezone: city.tz,
      updated_at: new Date().toISOString(),
    });
    setBusy(false);
    if (error) { toast.error("Não foi possível salvar. Tente de novo."); return; }
    navigate("/plan");
  };

  return (
    <CalcCanvas appName="AstraPlan" tint="galaxy" icon={<AppIcon bare icon={<NatalChartIcon size={22} />} className="size-6" />} className="max-w-lg">
      <form onSubmit={submit} className="card-tonal flex flex-col gap-4 rounded-3xl p-6">
        <div className="flex flex-col gap-1 text-center">
          <h1 className="text-2xl font-semibold">Seus dados de nascimento</h1>
          <p className="text-sm text-white/70">Usamos para calcular seu mapa natal. Quanto mais exata a hora, mais preciso o ascendente.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className={field} disabled={loading} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="date">Data</Label>
            <Input id="date" type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className={field} />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="time">Hora</Label>
            <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="city">Cidade de nascimento</Label>
          <Input id="city" autoComplete="off" placeholder="Ex.: São Paulo" value={cityQuery}
            onChange={(e) => { setCityQuery(e.target.value); setCity(null); }} className={field} />
          {results.length > 0 ? (
            <ul className="max-h-48 w-full overflow-y-auto overscroll-contain rounded-2xl bg-[color:var(--tint-from)] py-1 shadow-xl ring-1 ring-white/20">

              {results.map((r) => (
                <li key={r.id}>
                  <button type="button" className="w-full px-4 py-2.5 text-left text-sm hover:bg-white/10"
                    onClick={() => { const label = cityLabel(r); setCity({ label, lat: r.latitude, lon: r.longitude, tz: r.timezone }); setCityQuery(label); }}>
                    {cityLabel(r)}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <Button type="submit" disabled={busy} className="mt-2 h-11 bg-white text-[color:var(--tint-pill-text)] hover:bg-white/90">
          Ver meu planner astrológico
        </Button>
      </form>
    </CalcCanvas>
  );
}
