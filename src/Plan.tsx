import { Timer, Partner } from "./Journal";
import { Guide } from "./Visual";
import { useState } from "react";
import type { Workout } from "./db";
export function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
const machine = "Dynamic 1001",
  band = "Direnç bandı";
export const moves = [
  [
    "Göğüs presi",
    machine,
    "Göğüs",
    "Sırtını yasla. Tutacakları göğüs hizasından ileri it, kontrollü dön.",
  ],
  [
    "Üstten çekiş",
    machine,
    "Sırt",
    "Barı ensene indirmeden üst göğsüne doğru çek.",
  ],
  [
    "Oturarak kürek",
    machine,
    "Sırt",
    "Alt makarada tutacağı karnına çek. Gövdeni sallama.",
  ],
  [
    "Kabloyla kol bükme",
    machine,
    "Ön kol",
    "Alt makarada dirseklerini yanında tutarak barı kaldır.",
  ],
  [
    "Triceps itişi",
    machine,
    "Arka kol",
    "Üst makarada dirseklerini gövdene yakın tutup barı aşağı it.",
  ],
  [
    "Bacak açma",
    machine,
    "Ön bacak",
    "Dizlerini makinenin dönme eksenine hizala. Pedi kontrollü kaldır ve indir.",
  ],
  [
    "Butterfly",
    machine,
    "Göğüs",
    "Sırtını yasla, kolları önde birleştir. Omuzlarını geriye zorlama.",
  ],
  [
    "Bant açışı",
    band,
    "Arka omuz",
    "Uzun bandı göğüs hizasında iki elle tutup kollarını yanlara aç.",
  ],
  [
    "Bantlı köprü",
    band,
    "Kalça",
    "Mini bandı dizlerinin üstüne yerleştir. Sırtüstü yatıp kalçanı kaldır.",
  ],
  [
    "Yana adım",
    band,
    "Kalça",
    "Mini bandı dizlerinin üzerine tak. Dizlerini hafif büküp iki yöne küçük adımlar at. Tekrarı her yön için say.",
  ],
  [
    "Bantlı squat",
    band,
    "Bacak",
    "Mini bandı dizlerinin üzerine tak. Kalçanı geriye ver, dizlerini ayak yönünde tut.",
  ],
  [
    "Bantlı kol bükme",
    band,
    "Ön kol",
    "Uzun bandın ortasına bas. Uçları tutup dirsekleri sabit tutarak kaldır.",
  ],
  [
    "Dead bug",
    "Vücut ağırlığı",
    "Karın",
    "Sırtüstü yat. Belini sabit tutarak karşı kol ve bacağı sırayla uzat.",
  ],
  [
    "Sandalyeye squat",
    "Vücut ağırlığı",
    "Bacak",
    "Sabit bir sandalyeye kontrollü oturup kalk.",
  ],
  ["Tempolu yürüyüş", "Kardiyo", "Süre", "Konuşabileceğin bir tempoda yürü."],
];
const days = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
];
const split = [
  "Üst vücut A",
  "Alt vücut A + karın",
  "Kardiyo",
  "Üst vücut B",
  "Alt vücut B + karın",
  "Yürüyüş",
  "Dinlenme",
];
const plans = [
  [0, 1, 7, 4],
  [13, 5, 8, 12],
  [14],
  [2, 6, 3, 7],
  [10, 5, 9, 12],
  [14],
  [],
];
type Session = { title: string; items: string[] };
type Calendar = Record<string, Session>;
export const dayIndex = (d: string) =>
  (new Date(d + "T12:00").getDay() + 6) % 7;
export function shift(d: string, n: number) {
  return new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
}
export function dates(d: string) {
  return days.map((_, i) => shift(d, i - dayIndex(d)));
}
function calendar(prefix: string): Calendar {
  return JSON.parse(localStorage.getItem(prefix + "plan") || "{}");
}
export function readWeek(prefix: string, d: string) {
  const c = calendar(prefix);
  return dates(d).map(
    (k, i) =>
      c[k] ||
      c["day" + i] || {
        title: split[i],
        items: plans[i].map((j) => moves[j][0]),
      },
  );
}
const short = (d: string) =>
  new Date(d + "T12:00").toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
  });
function Editor({
  session,
  save,
  cancel,
}: {
  session: Session;
  save: (s: Session, repeat: boolean) => void;
  cancel: () => void;
}) {
  const [items, put] = useState(session.items),
    [title, set] = useState(session.title),
    [repeat, apply] = useState(false),
    [custom, type] = useState("");
  function add(n: string) {
    if (!n.trim() || items.includes(n.trim())) return;
    put([...items, n.trim()]);
    type("");
  }
  return (
    <div className="editor">
      <label>
        Gün başlığı
        <input
          value={title}
          maxLength={60}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {items.map((n, i) => (
        <div className="line" key={i}>
          <input
            aria-label={"Hareket " + (i + 1)}
            value={n}
            maxLength={80}
            onChange={(e) =>
              put(items.map((x, j) => (i === j ? e.target.value : x)))
            }
          />
          <button
            disabled={!i}
            aria-label="Yukarı taşı"
            onClick={() => {
              const copy = items.slice();
              copy.splice(i, 1);
              copy.splice(i - 1, 0, n);
              put(copy);
            }}
          >
            ↑
          </button>
          <button
            aria-label="Hareketi çıkar"
            onClick={() => put(items.filter((_, j) => j !== i))}
          >
            ×
          </button>
        </div>
      ))}
      <label>
        Kütüphaneden ekle
        <select value="" onChange={(e) => add(e.target.value)}>
          <option value="">Hareket seç…</option>
          {moves.map(([n, g]) => (
            <option key={n} value={n} disabled={items.includes(n)}>
              {g} · {n}
            </option>
          ))}
        </select>
      </label>
      <div className="line">
        <input
          placeholder="Özel hareket"
          value={custom}
          maxLength={80}
          onChange={(e) => type(e.target.value)}
        />
        <button
          disabled={!custom.trim() || items.includes(custom.trim())}
          onClick={() => add(custom)}
        >
          Ekle
        </button>
      </div>
      <button
        className="text-btn"
        onClick={() => {
          put([]);
          set("Dinlenme");
          type("");
        }}
      >
        Dinlenme günü yap
      </button>
      <label className="repeat">
        <input
          type="checkbox"
          checked={repeat}
          onChange={(e) => apply(e.target.checked)}
        />
        Aynı gün için haftalık şablonu da güncelle
      </label>
      <p>
        Varsayılan olarak yalnızca seçili tarih değişir. Şablon, özel planı
        olmayan geçmiş ve gelecek haftalara uygulanır. Günlük kayıtlar korunur.
      </p>
      <button
        className="primary"
        onClick={() => {
          const list = items.map((x) => x.trim());
          if (custom.trim()) list.push(custom.trim());
          if (
            !title.trim() ||
            list.includes("") ||
            new Set(list).size !== list.length
          )
            return alert(
              "Başlığı ve hareket isimlerini kontrol et. Aynı hareketi iki kez ekleme.",
            );
          save({ title: title.trim(), items: list }, repeat);
        }}
      >
        Planı kaydet
      </button>
      <button className="text-btn" onClick={cancel}>
        Vazgeç
      </button>
    </div>
  );
}
export function summary(w: Workout) {
  return w.minutes
    ? w.minutes + " dk"
    : [w.band || (w.weight ? w.weight + " kg" : ""), w.sets + " × " + w.reps]
        .filter(Boolean)
        .join(" · ");
}
export default function Plan({
  id,
  names,
  refresh,
  prefix,
  logs,
  save,
  remove,
  person,
}: {
  id: number;
  names: string[];
  refresh: () => Promise<void>;
  prefix: string;
  logs: Workout[];
  save: (w: Workout) => Promise<void>;
  remove: (id: number) => Promise<void>;
  person: string;
}) {
  const [date, setDate] = useState(today),
    [filter, setFilter] = useState("Plan"),
    [name, choose] = useState(""),
    [busy, setBusy] = useState(false),
    [error, msg] = useState("");
  const day = dayIndex(date),
    week = readWeek(prefix, date),
    keys = dates(date);
  const [edit, editing] = useState(false);
  function go(d: string) {
    if (!d) return;
    setDate(d);
    choose("");
    setFilter("Plan");
    editing(false);
  }
  const options =
    filter === "Plan"
      ? week[day].items
      : moves
          .filter((m) => filter === "Tümü" || m[1] === filter)
          .map((m) => m[0]);
  const move = moves.find((m) => m[0] === name),
    last = logs.find((w) => w.name === name && w.date <= date);
  return (
    <>
      <Timer prefix={prefix} />
      <Partner key={"partner-"+date} {...{ id, names, date, refresh }} />
      <section className="card form-card">
        <div className="weeknav">
          <button
            disabled={edit}
            aria-label="Önceki hafta"
            onClick={() => go(shift(date, -7))}
          >
            ‹
          </button>
          <button disabled={edit} onClick={() => go(today())}>
            {short(keys[0])} – {short(keys[6])} · Bugüne dön
          </button>
          <button
            disabled={edit}
            aria-label="Sonraki hafta"
            onClick={() => go(shift(date, 7))}
          >
            ›
          </button>
        </div>
        {week.map((s, i) => (
          <button
            disabled={edit}
            key={keys[i]}
            className="day"
            aria-pressed={i === day}
            onClick={() => go(keys[i])}
          >
            <span>
              {days[i]}
              <small>{short(keys[i])}</small>
            </span>
            <b>{s.title}</b>
            <span>
              {s.items.length
                ? s.items.filter((n) =>
                    logs.some((l) => l.date === keys[i] && l.name === n),
                  ).length +
                  "/" +
                  s.items.length
                : "—"}
            </span>
          </button>
        ))}
        <label>
          Seçili tarih
          <input
            disabled={edit}
            type="date"
            value={date}
            onChange={(e) => go(e.target.value)}
          />
        </label>
        <h2>
          {days[day]} · {week[day].title}
        </h2>
        {edit ? (
          <Editor
            session={week[day]}
            cancel={() => editing(false)}
            save={(s, repeat) => {
              const c = calendar(prefix);
              if (repeat) {
                c["day" + day] = s;
                delete c[date];
              } else c[date] = s;
              try {
                localStorage.setItem(prefix + "plan", JSON.stringify(c));
                go(date);
              } catch {
                alert("Plan kaydedilemedi. Depolama alanını kontrol et.");
              }
            }}
          />
        ) : (
          <>
            <button className="primary" onClick={() => editing(true)}>
              Günü düzenle
            </button>
            <div className="filters">
              {["Plan", machine, band, "Tümü"].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            {!options.length && <p>Planlanan hareket yok.</p>}
            {options.map((n) => {
              const [, gear, area, tip] = moves.find((m) => m[0] === n) || [
                n,
                "Özel hareket",
                "",
                "",
              ];
              return (
                <details key={n}>
                  <summary>
                    {logs.some((l) => l.date === date && l.name === n)
                      ? "✓ "
                      : ""}
                    {n}
                    <small>
                      {gear} {area && "· " + area}
                    </small>
                  </summary>
                  {tip && (
                    <>
                      <p>{tip}</p>
                      <Guide
                        index={moves.findIndex((m) => m[0] === n)}
                        area={area}
                      />
                    </>
                  )}
                  <button
                    className="primary"
                    onClick={() => {
                      choose(n);
                      document.getElementById("log")?.scrollIntoView();
                    }}
                  >
                    Hareketi seç
                  </button>
                </details>
              );
            })}
          </>
        )}
      </section>
      <form
        id="log"
        key={name + date}
        className="card form-card"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            d = new FormData(form),
            n = String(d.get("exercise")).trim();
          if (!n || !date) {
            msg("Tarih ve hareket seç.");
            return;
          }
          setBusy(true);
          msg("");
          try {
            await save({
              date,
              name: n,
              weight: Number(d.get("kg")),
              sets: Number(d.get("sets")),
              reps: Number(d.get("reps")),
              band: String(d.get("band") || ""),
              minutes: Number(d.get("minutes")),
              note: String(d.get("note") || ""),
            });
            form.reset();
          } catch {
            msg("Kayıt yapılamadı. Depolama alanını kontrol et.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2>{person} · Hareket kaydı</h2>
        {name ? (
          <>
            <strong>{name}</strong>
            <input type="hidden" name="exercise" value={name} />
            <button
              type="button"
              className="text-btn"
              onClick={() => choose("")}
            >
              Özel hareket
            </button>
          </>
        ) : (
          <label>
            Hareket adı
            <input name="exercise" required />
          </label>
        )}
        {last && (
          <p>
            Son kayıt · {last.date} · {summary(last)}
          </p>
        )}
        {move?.[1] === "Kardiyo" ? (
          <label>
            Süre (dk)
            <input type="number" name="minutes" min="1" required />
          </label>
        ) : (
          <>
            {move?.[1] === band ? (
              <label>
                Bant rengi veya direnç
                <input name="band" placeholder="Örn. kırmızı, orta" required />
              </label>
            ) : (
              move?.[1] !== "Vücut ağırlığı" && (
                <label>
                  Ağırlık (kg)
                  <input type="number" min="0" step="any" name="kg" />
                </label>
              )
            )}
            <div className="fields">
              <label>
                Set
                <input type="number" name="sets" required min="1" />
              </label>
              <label>
                Tekrar
                <input type="number" name="reps" required min="1" />
              </label>
            </div>
          </>
        )}
        <label>
          Not
          <textarea name="note" />
        </label>
        {error}
        <button className="primary" disabled={busy || !date}>
          Antrenmanı kaydet
        </button>
      </form>
      <h2>Geçmiş kayıtlar</h2>
      {logs.map((w) => (
        <div className="card record" key={w.id}>
          <div>
            <b>{w.name}</b>
            <span>
              {w.date} · {summary(w)}
            </span>
            {w.note && <span>{w.note}</span>}
          </div>
          <button
            className="icon-btn danger"
            onClick={() =>
              confirm("Bu hareket kaydı silinsin mi?") && remove(w.id!)
            }
          >
            Sil
          </button>
        </div>
      ))}
    </>
  );
}
