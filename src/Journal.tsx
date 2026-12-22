import { useState, useEffect } from "react";
import { database, type Measurement, type Workout } from "./db";
import { today, shift, dayIndex, moves, readWeek, dates } from "./Plan";
import { Body } from "./Visual";
export const prefixFor = (i: number) =>
  i === 0 ? "fittrack-" : i === 1 ? "fittrack-partner-" : "fittrack-" + i + "-";
function useStored<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(
    () => JSON.parse(localStorage.getItem(key) ?? "null") ?? init,
  );
  return [
    v,
    (x: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(x));
        set(x);
      } catch {
        alert("Depolama alanı yetersiz. Kaydedilemedi.");
      }
    },
  ];
}
type Session = { date: string; seconds: number };
type Clock = { start: number; end: number; sessions: Session[] };
const time = (s: number) =>
  [Math.floor(s / 60), s % 60].map((x) => String(x).padStart(2, "0")).join(":");
export function Timer({ prefix }: { prefix: string }) {
  const [c, set] = useStored<Clock>(prefix + "clock", {
    start: 0,
    end: 0,
    sessions: [],
  });
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!c.start && c.end <= Date.now()) return;
    const i = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(i);
  }, [c]);
  const remaining = Math.max(0, Math.ceil((c.end - now) / 1000));
  return (
    <section className="card form-card">
      <div className="pair">
        <strong>
          {c.start
            ? time(Math.max(0, Math.floor((now - c.start) / 1000)))
            : "Antrenman süresi"}
        </strong>
        <button
          onClick={() => {
            const t = Date.now();
            tick(t);
            set(
              c.start
                ? {
                    start: 0,
                    end: 0,
                    sessions: [
                      {
                        date: today(),
                        seconds: Math.round((t - c.start) / 1000),
                      },
                      ...c.sessions,
                    ],
                  }
                : { ...c, start: t },
            );
          }}
        >
          {c.start ? "Bitir" : "Başlat"}
        </button>
      </div>
      <p>
        Dinlenme {remaining ? time(remaining) : c.end ? "· Süre doldu" : ""}
      </p>
      <div className="filters">
        {[30, 60, 90, 120].map((n) => (
          <button
            key={n}
            onClick={() => {
              tick(Date.now());
              set({ ...c, end: Date.now() + 1000 * n });
            }}
          >
            {n} sn
          </button>
        ))}
        {c.end > 0 && (
          <button onClick={() => set({ ...c, end: 0 })}>Sıfırla</button>
        )}
      </div>
      {c.sessions.length > 0 && (
        <p>
          Son antrenman · {c.sessions[0].date} · {time(c.sessions[0].seconds)}
        </p>
      )}
    </section>
  );
}
type People = { id: number; names: string[] };
function PeopleSelect({
  id,
  names,
  value,
  set,
}: People & { value: number; set: (i: number) => void }) {
  return (
    <label>
      Partner
      <select value={value} onChange={(e) => set(+e.target.value)}>
        {names.map(
          (n, i) =>
            i !== id && (
              <option key={i} value={i}>
                {n}
              </option>
            ),
        )}
      </select>
    </label>
  );
}
export function Partner({
  id,
  names,
  date,
  refresh,
}: People & { date: string; refresh: () => Promise<void> }) {
  const [other, pick] = useState(id === 0 ? 1 : 0),
    [exercise, choose] = useState(""),
    [msg, say] = useState(""),
    [rev, bump] = useState(0);
  const [logs, show] = useState<Workout[][]>([]);
  useEffect(() => {
    let live = true;
    Promise.all(
      [id, other].map((i) =>
        database(i).workouts.where("date").equals(date).toArray(),
      ),
    ).then((r) => {
      if (live) show(r);
    });
    return () => {
      live = false;
    };
  }, [id, other, date, rev]);
  const p = prefixFor(id),
    plan = readWeek(p, date),
    opts = Array.from(
      new Set([...plan[dayIndex(date)].items, ...moves.map((m) => m[0])]),
    );
  const name = exercise || opts[0];
  return (
    <details className="card form-card">
      <summary>Partner modu · Haftayı kopyala</summary>
      <PeopleSelect
        {...{
          id,
          names,
          value: other,
          set: (i) => {
            pick(i);
            say("");
            show([]);
          },
        }}
      />
      <button
        className="text-btn"
        onClick={() => {
          const k = prefixFor(other) + "plan",
            copy = JSON.parse(localStorage.getItem(k) || "{}");
          if (
            !confirm(
              names[other] +
                " için " +
                dates(date)[0] +
                " haftasının planı değiştirilsin mi?",
            )
          )
            return;
          dates(date).forEach((d, i) => (copy[d] = plan[i]));
          localStorage.setItem(k, JSON.stringify(copy));
          say("Hafta kopyalandı.");
        }}
      >
        Bu haftayı {names[other]} profiline kopyala →
      </button>
      <label>
        {date} · Ortak hareket
        <select value={name} onChange={(e) => choose(e.target.value)}>
          {opts.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <div className="fields">
        {[id, other].map((i, j) => {
          const entries = (logs[j] || []).filter((w) => w.name === name);
          return (
            <form
              key={i + date + name}
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  d = new FormData(form),
                  btn = form.querySelector("button")!;
                btn.disabled = true;
                try {
                  await database(i).workouts.add({
                    name,
                    date,
                    weight: Number(d.get("kg")),
                    band: String(d.get("band") || ""),
                    sets: 1,
                    reps: Number(d.get("reps")),
                    minutes: Number(d.get("minutes")),
                  });
                  bump((x) => x + 1);
                  say(names[i] + " kaydedildi.");
                  await refresh();
                } catch {
                  say("Kayıt hatası. Geçmişi kontrol et.");
                } finally {
                  btn.disabled = false;
                }
              }}
            >
              <b>{names[i]}</b>
              <p>
                {entries.reduce((s, w) => s + (w.minutes ? 1 : w.sets), 0)}{" "}
                kayıtlı set / tur
              </p>
              {name === "Tempolu yürüyüş" ? (
                <label>
                  Dakika
                  <input name="minutes" type="number" min="1" required />
                </label>
              ) : (
                <>
                  {moves.find((m) => m[0] === name)?.[1] === "Direnç bandı" ? (
                    <label>
                      Bant
                      <input name="band" required />
                    </label>
                  ) : (
                    <label>
                      kg
                      <input name="kg" min="0" step="any" type="number" />
                    </label>
                  )}
                  <label>
                    Tekrar
                    <input name="reps" type="number" min="1" required />
                  </label>
                </>
              )}
              <button className="primary">+ Kaydet</button>
            </form>
          );
        })}
      </div>
      <span role="status">{msg}</span>
    </details>
  );
}
const labels = ["Kalori (kcal)", "Protein (g)", "Karbonhidrat (g)", "Yağ (g)"];
type Food = { name: string; values: number[]; grams: number };
type Diet = {
  goals: number[];
  water: Record<string, number>;
  foods: Record<string, Food[]>;
  fav: Food[];
};
export function Nutrition({ prefix }: { prefix: string }) {
  const [d, set] = useStored<Diet>(prefix + "diet", {
    goals: [1950, 160, 190, 60],
    foods: {},
    water: {},
    fav: [],
  });
  const [date, day] = useState(today),
    [fav, pick] = useState(-1),
    [grams, weigh] = useState("100");
  const list = d.foods[date] || [],
    water = d.water[date] || 0;
  const sum = labels.map((_, i) =>
    list.reduce((s, f) => s + (f.values[i] * f.grams) / 100, 0),
  );
  function drink(n: number) {
    set({ ...d, water: { ...d.water, [date]: Math.max(0, n) } });
  }
  return (
    <>
      <h1>Beslenme</h1>
      <section className="card form-card">
        <input
          aria-label="Beslenme tarihi"
          type="date"
          value={date}
          onChange={(e) => e.target.value && day(e.target.value)}
        />
        {labels.map((label, i) => (
          <div key={i}>
            <p>
              {label} · {+sum[i].toFixed(1)} / {d.goals[i]}
            </p>
            <progress aria-label={label} value={sum[i]} max={d.goals[i]} />
          </div>
        ))}
        <div className="pair">
          <h2>Su · {water} ml</h2>
          <button onClick={() => drink(water - 250)}>−250</button>
          <button onClick={() => drink(water + 250)}>+250</button>
        </div>
        <details>
          <summary>Günlük hedefleri düzenle</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              set({
                ...d,
                goals: Array.from(
                  new FormData(e.currentTarget).values(),
                  Number,
                ),
              });
            }}
          >
            {labels.map((l, i) => (
              <label key={i}>
                {l}
                <input
                  required
                  name={String(i)}
                  type="number"
                  min="1"
                  step="any"
                  defaultValue={d.goals[i]}
                />
              </label>
            ))}
            <button className="primary">Hedefleri kaydet</button>
          </form>
        </details>
      </section>
      <form
        key={fav}
        className="card form-card"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form),
            item = {
              name: String(f.get("name")).trim(),
              values: labels.map((_, i) => Number(f.get(String(i)))),
              grams: +grams,
            };
          if (!item.name) return;
          set({
            ...d,
            foods: { ...d.foods, [date]: [...list, item] },
            fav: f.has("favorite")
              ? [...d.fav.filter((x) => x.name !== item.name), item]
              : d.fav,
          });
          form.reset();
          pick(-1);
          weigh("100");
        }}
      >
        <h2>Öğün ekle</h2>
        <label>
          Favoriler
          <select
            value={fav}
            onChange={(e) => {
              pick(+e.target.value);
              weigh(String(d.fav[+e.target.value]?.grams || 100));
            }}
          >
            <option value="-1">Yeni yiyecek</option>
            {d.fav.map((f, i) => (
              <option value={i} key={i}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Yiyecek
          <input name="name" required defaultValue={d.fav[fav]?.name} />
        </label>
        <label>
          Porsiyon (g)
          <input
            type="number"
            step="any"
            min=".01"
            required
            value={grams}
            onChange={(e) => weigh(e.target.value)}
          />
        </label>
        <p>
          Etiketteki 100 gram değerlerini gir. Porsiyon otomatik hesaplanır.
        </p>
        <div className="fields">
          {labels.map((l, i) => (
            <label key={i}>
              {l}
              <input
                required
                type="number"
                step="any"
                min="0"
                name={String(i)}
                defaultValue={d.fav[fav]?.values[i]}
              />
            </label>
          ))}
        </div>
        <label className="repeat">
          <input type="checkbox" name="favorite" />
          Favorilere kaydet
        </label>
        <button className="primary">Öğünü kaydet</button>
      </form>
      {list.map((x, i) => (
        <div className="card record" key={i}>
          <div>
            {x.name} · {x.grams} g
            <span>
              {Math.round((x.values[0] * x.grams) / 100)} kcal ·{" "}
              {((x.values[1] * x.grams) / 100).toFixed(1)} g protein
            </span>
          </div>
          <button
            className="text-btn"
            onClick={() =>
              set({
                ...d,
                foods: { ...d.foods, [date]: list.filter((_, j) => i !== j) },
              })
            }
          >
            Sil
          </button>
        </div>
      ))}
    </>
  );
}
export function Reports({
  id,
  names,
  logs,
  rows,
}: People & { logs: Workout[]; rows: Measurement[] }) {
  const [n, weeks] = useState(3),
    [other, pick] = useState(id === 0 ? 1 : 0),
    [partner, set] = useState<Workout[]>([]),
    [month, change] = useState(today().slice(0, 7)),
    [end, until] = useState(today);
  useEffect(() => {
    let on = true;
    database(other)
      .workouts.toArray()
      .then((x) => {
        if (on) set(x);
      });
    return () => {
      on = false;
    };
  }, [other]);
  const start = shift(end, 1 - n * 7),
    between = (r: { date: string }) => r.date >= start && r.date <= end;
  const training = logs.filter(between),
    measure = rows.filter(between).sort((a, b) => a.date.localeCompare(b.date));
  const count = (ws: Workout[]) =>
    new Set(ws.filter(between).map((w) => w.date)).size;
  const [year, m] = month.split("-").map(Number),
    total = new Date(year, m, 0).getDate(),
    marked = new Set(logs.map((w) => w.date));
  const last = measure[measure.length - 1];
  const sessions: Session[] =
    JSON.parse(localStorage.getItem(prefixFor(id) + "clock") || "{}")
      .sessions || [];
  return (
    <div className="report">
      <h1>{names[id]} · Gelişim</h1>
      <section className="card form-card">
        <div className="filters">
          {[3, 6, 12].map((x) => (
            <button aria-pressed={x === n} key={x} onClick={() => weeks(x)}>
              {x} hafta
            </button>
          ))}
        </div>
        <label>
          Bitiş tarihi
          <input
            type="date"
            value={end}
            onChange={(e) => e.target.value && until(e.target.value)}
          />
        </label>
        <h2>{n} haftalık rapor</h2>
        <p>
          {start} — {end}
        </p>
        <b>
          {count(logs)} aktif gün · {training.reduce((a, w) => a + w.sets, 0)}{" "}
          set
        </b>
        <p>
          Sayaçla tamamlanan süre ·{" "}
          {time(sessions.filter(between).reduce((s, r) => s + r.seconds, 0))}
        </p>
        <div className="noPrint">
          <PeopleSelect {...{ id, names, value: other, set: pick }} />
        </div>
        {[id, other].map((v, i) => (
          <div key={v}>
            <p>
              {names[v]} · {count(i ? partner : logs)} / {n * 7} gün
            </p>
            <progress value={count(i ? partner : logs)} max={n * 7} />
          </div>
        ))}
        <h2>Ölçüm değişimi</h2>
        {!last ? (
          <p>Bu aralıkta ölçüm yok.</p>
        ) : (
          <>
            <Body row={last} />
            <p>İlk ve son dolu ölçüm · kilo kg, çevreler cm</p>
            {Object.entries({
              weight: "Kilo",
              waist: "Bel",
              belly: "Göbek",
              shoulders: "Omuz",
              chest: "Göğüs",
              hips: "Kalça",
              rightArm: "Sağ kol",
              leftArm: "Sol kol",
              rightLeg: "Sağ bacak",
              leftLeg: "Sol bacak",
            }).map(([k, l]) => {
              const a = measure
                .map((r) => r[k as keyof Measurement])
                .filter((x) => typeof x === "number") as number[];
              return (
                <p key={k}>
                  {l} ·{" "}
                  {a.length > 1
                    ? a[0] +
                      " → " +
                      a[a.length - 1] +
                      " (" +
                      (a[a.length - 1] - a[0]).toFixed(1) +
                      ")"
                    : (a[0] ?? "—")}
                </p>
              );
            })}
          </>
        )}
      </section>
      <section className="card form-card">
        <h2>Spor takvimi · {month}</h2>
        <input
          aria-label="Ay"
          type="month"
          value={month}
          onChange={(e) => e.target.value && change(e.target.value)}
        />
        <div className="calendar">
          {"Pzt Sal Çar Per Cum Cmt Paz".split(" ").map((x) => (
            <b key={x}>{x}</b>
          ))}
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              style={!i ? { gridColumnStart: dayIndex(month + "-01") + 1 } : {}}
              className={
                marked.has(month + "-" + String(i + 1).padStart(2, "0"))
                  ? "hit"
                  : ""
              }
            >
              {i + 1}
            </span>
          ))}
        </div>
        <p>Turuncu günlerde hareket kaydı var.</p>
      </section>
      <section className="card form-card">
        <h2>Kişisel rekorlar · tüm zamanlar</h2>
        {!logs.length && <p>Henüz hareket kaydı yok.</p>}
        {Array.from(new Set(logs.map((w) => w.name))).map((x) => {
          const a = logs.filter((w) => w.name === x);
          return (
            <p key={x}>
              <b>{x}</b> ·{" "}
              {[
                ["weight", "kg"],
                ["reps", "tekrar"],
                ["minutes", "dk"],
              ]
                .map(([k, l]) => {
                  const v = Math.max(
                    ...a.map((w) => Number(w[k as keyof Workout]) || 0),
                  );
                  return v ? v + " " + l : "";
                })
                .filter(Boolean)
                .join(" / ")}
            </p>
          );
        })}
      </section>
      <button className="primary" onClick={() => window.print()}>
        Yazdır / PDF olarak kaydet
      </button>
    </div>
  );
}
