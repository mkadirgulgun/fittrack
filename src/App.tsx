import { useEffect, useMemo, useState } from "react";
import Plan, { summary, today, readWeek, dayIndex } from "./Plan";
import { database, type Measurement, type Workout, type Photo } from "./db";
import {
  Activity,
  Camera,
  ChartNoAxesCombined,
  Dumbbell,
  Home,
  Plus,
  User,
  Trash2,
  Download,
  Scale,
  Target,
  CalendarDays,
  ChevronDown,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
type Tab = "home" | "measure" | "photos" | "workout" | "profile";
const fields: [keyof Measurement, string, string][] = [
  ["weight", "Kilo", "kg"],
  ["waist", "Bel çevresi", "cm"],
  ["belly", "Göbek çevresi", "cm"],
  ["chest", "Göğüs çevresi", "cm"],
  ["shoulders", "Omuz çevresi", "cm"],
  ["rightArm", "Sağ kol", "cm"],
  ["leftArm", "Sol kol", "cm"],
  ["rightLeg", "Sağ bacak", "cm"],
  ["leftLeg", "Sol bacak", "cm"],
  ["hips", "Kalça çevresi", "cm"],
];
export default function App() {
  const [id, pick] = useState(Number(localStorage.getItem("ft-active")) || 0),
    [tab, setTab] = useState<Tab>("home");
  const [names, rename] = useState(
    (): string[] =>
      JSON.parse(localStorage.getItem("ft-roster") || "null") ||
      ["Ben", "Arkadaşım"].map(
        (n, i) => localStorage.getItem("ft-name" + i) || n,
      ),
  );
  return <Tracker key={id} {...{ id, tab, setTab, names, rename, pick }} />;
}
function Tracker({
  id,
  tab,
  setTab,
  names,
  rename,
  pick,
}: {
  id: number;
  tab: Tab;
  setTab: (t: Tab) => void;
  names: string[];
  rename: (n: string[]) => void;
  pick: (i: number) => void;
}) {
  const db = database(id),
    prefix =
      id === 0
        ? "fittrack-"
        : id === 1
          ? "fittrack-partner-"
          : "fittrack-" + id + "-";
  const [manage, show] = useState(false);
  const active = readWeek(prefix, today())[dayIndex(today())];
  function select(i: number) {
    localStorage.setItem("ft-active", String(i));
    pick(i);
    show(false);
    window.scrollTo(0, 0);
  }
  function saveName(raw: string, i: number) {
    const n = raw.trim();
    if (
      !n ||
      names.some(
        (x, j) =>
          i !== j && x.toLocaleLowerCase("tr") === n.toLocaleLowerCase("tr"),
      )
    )
      return alert("Farklı bir isim gir.");
    const next = names.slice();
    next[i] = n;
    try {
      localStorage.setItem("ft-roster", JSON.stringify(next));
      rename(next);
      select(i);
    } catch {
      alert("Kişi kaydedilemedi. Tarayıcı depolamasını kontrol et.");
    }
  }
  const start = new Date(
    (localStorage.getItem(prefix + "start") || today()) + "T00:00:00Z",
  );
  localStorage.setItem(prefix + "start", start.toISOString().slice(0, 10));
  const weekNo = (d: string) =>
    Math.max(
      1,
      Math.floor((new Date(d).getTime() - start.getTime()) / (7 * 86400000)) +
        1,
    );
  const [rows, setRows] = useState<Measurement[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [goal, setGoal] = useState<number>(
    () => Number(localStorage.getItem(prefix + "goal")) || 0,
  );
  const [editing, setEditing] = useState<Measurement>({
    date: today(),
    week: 1,
  });
  const [angle, setAngle] = useState("Ön görünüş");
  const [notice, setNotice] = useState("");
  const refresh = async () => {
    setRows(await db.measurements.orderBy("week").toArray());
    setWorkouts(await db.workouts.orderBy("date").reverse().toArray());
    setPhotos(await db.photos.orderBy("date").reverse().toArray());
  };
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    localStorage.setItem(prefix + "goal", String(goal));
  }, [goal]);
  useEffect(() => {
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  const latest = rows[rows.length - 1];
  const first = rows[0];
  const lost =
    first?.weight && latest?.weight ? first.weight - latest.weight : 0;
  const currentWeek = weekNo(today());
  const chart = useMemo(
    () =>
      rows.map((r) => ({
        week: `H${r.week}`,
        weight: r.weight,
        waist: r.waist,
        belly: r.belly,
        chest: r.chest,
        arm: r.rightArm,
      })),
    [rows],
  );
  const saveMeasure = async () => {
    if (
      !editing.date ||
      !fields.some(([key]) => typeof editing[key] === "number")
    ) {
      setNotice("En az bir ölçüm ve tarih gir.");
      return;
    }
    if (
      fields.some(([key]) => editing[key] != null && Number(editing[key]) <= 0)
    ) {
      setNotice("Ölçüm değerleri pozitif olmalı.");
      return;
    }
    const clean = { ...editing, week: weekNo(editing.date) };
    if (rows.some((r) => r.week === clean.week && r.id !== clean.id)) {
      setNotice("Bu haftanın kaydı var. Geçmişten düzenleyebilirsin.");
      return;
    }
    if (clean.id) await db.measurements.put(clean);
    else await db.measurements.add(clean);
    setEditing({ date: today(), week: 1 });
    await refresh();
    setNotice("Ölçüm cihazında güvenle kaydedildi.");
  };
  const delMeasure = async (id?: number) => {
    if (id && confirm("Bu ölçüm silinsin mi?"))
      await db.measurements.delete(id);
    await refresh();
  };
  const addPhoto = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("Geçerli bir fotoğraf seç.");
      return;
    }
    if (
      !confirm(
        "Google Drive bağlı değil. Fotoğraf yalnızca bu tarayıcıda saklanacak. Devam edilsin mi?",
      )
    )
      return;
    const data = await new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.readAsDataURL(file);
    });
    await db.photos.add({
      date: today(),
      week: weekNo(today()),
      angle,
      name: file.name,
      data,
    });
    await refresh();
    setNotice(
      "Fotoğraf bu cihazda saklandı. Google Drive bağlantısı henüz yapılmadı.",
    );
  };
  const exportData = async () => {
    const data = {
      person: names[id],
      goal,
      start,
      plan: JSON.parse(localStorage.getItem(prefix + "plan") || "{}"),
      measurements: rows,
      workouts,
      photos: photos.map(({ data, ...p }) => p),
      exportedAt: new Date().toISOString(),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download = "fittrack-" + (id + 1) + "-yedek.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const nav: [Tab, string, any][] = [
    ["home", "Ana Sayfa", Home],
    ["measure", "Ölçümler", Scale],
    ["photos", "Fotoğraflar", Camera],
    ["workout", "Antrenman", Dumbbell],
    ["profile", "Profil", User],
  ];
  return (
    <div className="app">
      <header>
        <div className="brand">
          <Activity />
          FIT<span>TRACK</span>
        </div>
        <div className="switch">
          <select
            aria-label="Aktif kişi"
            value={id}
            onChange={(e) => select(+e.target.value)}
          >
            {names.map((n, i) => (
              <option value={i} key={i}>
                {n}
              </option>
            ))}
          </select>
          <button
            aria-label="Kişi ekle"
            onClick={() => {
              show(!manage);
              window.scrollTo(0, 0);
            }}
          >
            <Plus />
          </button>
        </div>
      </header>
      {manage && (
        <form
          className="card add"
          onSubmit={(e) => {
            e.preventDefault();
            saveName(
              String(new FormData(e.currentTarget).get("new")),
              names.length,
            );
          }}
        >
          <label>
            Yeni kişi
            <input
              autoFocus
              name="new"
              required
              maxLength={36}
              placeholder="Adı"
            />
          </label>
          <button className="primary">Kişi ekle</button>
          <button
            className="text-btn"
            type="button"
            onClick={() => show(false)}
          >
            Vazgeç
          </button>
        </form>
      )}
      <main>
        {tab === "home" && (
          <>
            <div className="eyebrow">
              GENEL BAKIŞ ·{" "}
              {new Date().toLocaleDateString("tr-TR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </div>
            <h1>Merhaba, {names[id]}</h1>
            <button className="today" onClick={() => setTab("workout")}>
              <span>BUGÜN · {active.items.length} HAREKET</span>
              <strong>{active.title}</strong>
              <span>Haftalık planı aç →</span>
              <Dumbbell />
            </button>
            <section className="hero-grid">
              <div className="card weight-card">
                <div className="card-label">
                  <Scale size={16} /> GÜNCEL KİLO
                </div>
                <div className="big-number">
                  {latest?.weight ?? "—"}
                  <small>kg</small>
                </div>
                <div className="muted">
                  Başlangıç: {first?.weight ?? "—"} kg
                </div>
                <div className="delta">
                  {lost > 0
                    ? `−${lost.toFixed(1)} kg`
                    : lost < 0
                      ? `+${Math.abs(lost).toFixed(1)} kg`
                      : "Henüz değişim verisi yok"}
                </div>
              </div>
              <div className="card target-card">
                <div className="card-label">
                  <Target size={16} /> HEDEF KİLO
                </div>
                <div className="big-number">
                  {goal || "—"}
                  <small>kg</small>
                </div>
                <div className="muted">Hedefe kalan</div>
                <div className="delta">
                  {latest?.weight && goal
                    ? `${Math.max(0, latest.weight - goal).toFixed(1)} kg`
                    : "—"}
                </div>
              </div>
            </section>
            <section className="stats-grid">
              <div className="stat">
                <span>GÜNCEL BEL</span>
                <b>
                  {latest?.waist ?? "—"} <small>cm</small>
                </b>
              </div>
              <div className="stat">
                <span>PROGRAM HAFTASI</span>
                <b>
                  {currentWeek}
                  <small>/12</small>
                </b>
              </div>
              <div className="stat">
                <span>ÖLÇÜM KAYDI</span>
                <b>
                  {rows.length}
                  <small> kayıt</small>
                </b>
              </div>
            </section>
            <section className="section-head">
              <div>
                <div className="eyebrow">İLERLEME</div>
                <h2>Vücut gelişimi</h2>
              </div>
              <button className="text-btn" onClick={() => setTab("measure")}>
                Tümünü gör ↗
              </button>
            </section>
            <div className="card chart-card">
              <div className="chart-title">
                Kilo değişimi <span>KG</span>
              </div>
              {chart.some((x) => x.weight) ? (
                <ResponsiveContainer width="100%" height={210}>
                  <LineChart data={chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#292b30" />
                    <XAxis
                      dataKey="week"
                      stroke="#777"
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      stroke="#777"
                      tick={{ fontSize: 11 }}
                      domain={["dataMin-2", "dataMax+2"]}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#1b1d22",
                        border: "1px solid #333",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      name="Kilo"
                      stroke="#ff8a24"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#ff8a24" }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty">
                  Grafiğin oluşması için ilk ölçümünü ekle.
                </div>
              )}
            </div>
            <div className="section-head">
              <div>
                <div className="eyebrow">SON KAYIT</div>
                <h2>Son antrenman</h2>
              </div>
              <button className="text-btn" onClick={() => setTab("workout")}>
                Antrenman ekle ↗
              </button>
            </div>
            <div className="card last-work">
              {workouts[0] ? (
                <>
                  <b>{workouts[0].name}</b>
                  <span>
                    {workouts[0].date} · {summary(workouts[0])}
                  </span>
                </>
              ) : (
                <div className="empty">Henüz antrenman kaydı yok.</div>
              )}
            </div>
          </>
        )}
        {tab === "measure" && (
          <>
            <div className="eyebrow">HAFTALIK TAKİP</div>
            <h1>
              Vücut <em>ölçümleri.</em>
            </h1>
            <p className="sub">Ölçmediğin alanları boş bırakabilirsin.</p>
            <div className="card form-card">
              <h2>Yeni ölçüm kaydı</h2>
              <label>
                Ölçüm tarihi
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) =>
                    setEditing({ ...editing, date: e.target.value })
                  }
                />
              </label>
              <div className="fields">
                {fields.map(([key, label, unit]) => (
                  <label key={key}>
                    {label}
                    <div className="input-wrap">
                      <input
                        type="number"
                        step="0.1"
                        placeholder="—"
                        value={(editing as any)[key] ?? ""}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            [key]:
                              e.target.value === ""
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                      />
                      <span>{unit}</span>
                    </div>
                  </label>
                ))}
              </div>
              <button className="primary" onClick={saveMeasure}>
                <Plus size={17} /> Ölçümü kaydet
              </button>
            </div>
            <div className="section-head">
              <div>
                <div className="eyebrow">GEÇMİŞ</div>
                <h2>Ölçüm geçmişi</h2>
              </div>
            </div>
            {rows
              .slice()
              .reverse()
              .map((r) => (
                <div className="card record" key={r.id}>
                  <div>
                    <b>Hafta {r.week}</b>
                    <span>
                      {r.date} · {r.weight ?? "—"} kg · Bel {r.waist ?? "—"} cm
                    </span>
                  </div>
                  <button
                    className="icon-btn"
                    onClick={() => {
                      setEditing(r);
                      window.scrollTo(0, 0);
                    }}
                    title="Düzenle"
                  >
                    <ChevronDown size={18} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => delMeasure(r.id)}
                    title="Sil"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
          </>
        )}
        {tab === "photos" && (
          <>
            <div className="eyebrow">HAFTALIK FOTOĞRAF GÜNLÜĞÜ</div>
            <h1>
              Değişimi <em>gör.</em>
            </h1>
            <p className="sub">
              Fotoğraflar şimdilik yalnızca bu cihazda saklanır.
            </p>
            <div className="card form-card">
              <h2>Fotoğraf ekle</h2>
              <div className="angle-row">
                {["Ön görünüş", "Yan görünüş", "Arka görünüş"].map((a) => (
                  <button
                    className={angle === a ? "selected" : ""}
                    onClick={() => setAngle(a)}
                    key={a}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <label className="upload">
                <Camera size={22} />
                <b>Kamerayı aç</b>
                <span>Fotoğraf seçtiğinde cihazına kaydedilir.</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={(e) => {
                    addPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <label className="upload">
                <Camera size={20} />
                <b>Galeriden seç</b>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    addPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <div className="section-head">
              <div>
                <div className="eyebrow">ARŞİV</div>
                <h2>Fotoğraf geçmişi</h2>
              </div>
            </div>
            <div className="photo-grid">
              {photos.map((p) => (
                <div className="photo-card card" key={p.id}>
                  <img src={p.data} alt={p.angle} />
                  <div>
                    <b>
                      Hafta {p.week} · {p.angle}
                    </b>
                    <small>{p.date}</small>
                    <button
                      className="text-btn"
                      onClick={async () => {
                        await db.photos.delete(p.id!);
                        refresh();
                      }}
                    >
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {photos.length === 0 && (
              <div className="empty">Henüz fotoğraf eklenmedi.</div>
            )}
            <p className="warning">
              Google Drive entegrasyonu henüz yapılandırılmadı. Bu nedenle
              fotoğrafların Drive'a yüklendiği iddia edilmez. Tarayıcı
              verilerini temizlemek yerel fotoğrafları silebilir.
            </p>
          </>
        )}
        {tab === "workout" && (
          <>
            <div className="eyebrow">ANTRENMAN GÜNLÜĞÜ</div>
            <h1>Haftalık plan</h1>
            <Plan
              prefix={prefix}
              person={names[id]}
              logs={workouts}
              save={async (w) => {
                await db.workouts.add(w);
                await refresh();
                setNotice(names[id] + " için kaydedildi.");
              }}
              remove={async (key) => {
                await db.workouts.delete(key);
                await refresh();
              }}
            />
          </>
        )}
        {tab === "profile" && (
          <>
            <div className="eyebrow">AYARLAR & VERİLER</div>
            <h1>
              Profil ve <em>hedefler.</em>
            </h1>
            <div className="card form-card">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveName(
                    String(new FormData(e.currentTarget).get("person")),
                    id,
                  );
                }}
              >
                <label>
                  Aktif kişinin adı
                  <input
                    name="person"
                    maxLength={36}
                    required
                    defaultValue={names[id]}
                  />
                </label>
                <button className="primary">Adı güncelle</button>
              </form>
              <button
                className="text-btn"
                onClick={() => {
                  show(true);
                  window.scrollTo(0, 0);
                }}
              >
                + Yeni kişi ekle
              </button>
              <p>
                Bu tarayıcıyı kullanan herkes profiller arasında geçiş
                yapabilir.
              </p>
              <h2>{names[id]} · Hedef kilo</h2>
              <label>
                Hedef (kg)
                <input
                  type="number"
                  value={goal || ""}
                  min={1}
                  placeholder="Hedef gir"
                  onChange={(e) => setGoal(Number(e.target.value))}
                />
              </label>
              <p className="muted">Hedef bu cihazda saklanır.</p>
            </div>
            <div className="card form-card">
              <h2>Veri yönetimi</h2>
              <p className="muted">
                Ölçüm ve antrenman kayıtlarını JSON olarak dışa aktarabilirsin.
                Fotoğraf dosyaları bu yedek dosyasına dahil edilmez.
              </p>
              <button className="primary" onClick={exportData}>
                <Download size={17} /> JSON yedeği indir
              </button>
            </div>
            <div className="card form-card">
              <h2>Google Drive</h2>
              <p className="muted">
                Henüz bağlı değil. OAuth istemci bilgileri ve güvenli sunucu
                yapılandırması olmadan bağlantı başlatılamaz.
              </p>
              <span className="status">● Bağlı değil</span>
            </div>
            <div className="card form-card">
              <h2>Programın</h2>
              <p className="muted">
                Başlangıç:{" "}
                {start.toLocaleDateString("tr-TR", { timeZone: "UTC" })} · 12
                hafta
              </p>
              <button className="text-btn" onClick={() => setTab("workout")}>
                Haftalık planı aç →
              </button>
            </div>
          </>
        )}
        {notice && (
          <div className="toast" onClick={() => setNotice("")}>
            {notice} ×
          </div>
        )}
      </main>
      <nav className="bottom-nav">
        {nav.map(([id, label, Icon]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => {
              setTab(id);
              window.scrollTo(0, 0);
            }}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
