import { useState, useEffect } from "react";
import type { Measurement } from "./db";
export function Body({
  row,
  index = -1,
}: {
  row?: Measurement;
  index?: number;
}) {
  const zone = [1, 2, 2, 3, 4, 5, 1, 6, 7, 7, 5, 3, 8, 5, 5][index];
  const fill = (n: number) => (zone === n ? "#ff863e" : "#46505a");
  const back = [2, 4, 6, 7].includes(zone);
  return (
    <svg
      viewBox="0 0 310 236"
      width="100%"
      style={{ maxHeight: 245 }}
      role="img"
      aria-label={back ? "Arka kas görünümü" : "Ön vücut görünümü"}
    >
      <g fill="#46505a" stroke="#171a1d" strokeWidth="2">
        <ellipse cx="155" cy="21" rx="13" ry="17" />
        <path d="M146 33L145 40 119 49 135 100 130 126 155 139 180 126 175 100 191 49 165 40 164 33Z" />
        {[-1, 1].map((x) => (
          <g key={x} transform={"translate(155 0) scale(" + x + " 1)"}>
            <path
              d="M0 45L34 50 20 99 0 102Z"
              fill={back ? fill(2) : "#46505a"}
            />
            {!back && (
              <>
                <path d="M1 51Q25 46 30 61L24 73Q15 80 1 73Z" fill={fill(1)} />
                <rect
                  x="1"
                  y="77"
                  width="13"
                  height="32"
                  rx="5"
                  fill={fill(8)}
                />
              </>
            )}
            <path d="M26 49Q48 42 47 69L32 65Z" fill={fill(6)} />
            <path d="M32 65L47 67 52 97 39 96Z" fill={fill(back ? 4 : 3)} />
            <path d="M39 96L52 96 59 130 54 142 48 127Z" />
            <path d="M1 112L21 109Q32 136 18 178L6 178Z" fill={fill(5)} />
            {back && (
              <path d="M1 112L21 109 25 133Q10 141 1 132Z" fill={fill(7)} />
            )}
            <path d="M6 178L18 178Q24 188 16 218L24 227 7 227Z" />
          </g>
        ))}
      </g>
      {row &&
        [
          ["Omuz", row.shoulders],
          ["Göğüs", row.chest],
          ["Sağ kol", row.rightArm],
          ["Sol kol", row.leftArm],
          ["Bel", row.waist],
          ["Göbek", row.belly],
          ["Kalça", row.hips],
          ["Kilo", row.weight],
          ["Sağ bacak", row.rightLeg],
          ["Sol bacak", row.leftLeg],
        ].map(([label, v], i) => (
          <text
            key={i}
            x={i % 2 ? 307 : 3}
            y={40 + Math.floor(i / 2) * 37}
            textAnchor={i % 2 ? "end" : "start"}
            fontSize="11"
            fill="#fff"
          >
            {label} {v ?? "—"}
          </text>
        ))}
    </svg>
  );
}
export function Guide({ index, area }: { index: number; area: string }) {
  const [play, toggle] = useState(false),
    [t, set] = useState(0);
  useEffect(() => {
    if (!play) return;
    const i = setInterval(() => set((1 - Math.cos(Date.now() / 510)) / 2), 45);
    return () => clearInterval(i);
  }, [play]);
  const squat = [10, 13].includes(index),
    walk = index === 14,
    bridge = index === 8,
    dead = index === 12;
  const y = squat ? t * 26 : 0;
  const hand = [
    [26, 69, 75, 67],
    [37, 7, 35, 72],
    [72, 70, 20, 85],
    [31, 118, 28, 55],
    [32, 80, 26, 120],
    [25, 100, 25, 100],
    [59, 67, 5, 67],
    [12, 62, 70, 62],
    [25, 120, 25, 120],
    [32, 100, 32, 100],
    [45, 67, 45, 67],
    [32, 118, 28, 55],
    [16, 20, 43, 64],
    [42, 66, 42, 66],
    [20, 102, 41, 85],
  ][index];
  const [ax, ay, bx, by] = hand;
  const hx = ax + (bx - ax) * t,
    hy = ay + (by - ay) * t;
  return (
    <>
      <div className="figures">
        <Body index={index} />
        <svg
          viewBox="0 0 180 200"
          role="img"
          aria-label="Şematik hareket örneği"
        >
          <g stroke="#d8dfe4" strokeWidth="8" strokeLinecap="round" fill="none">
            {bridge || dead ? (
              <>
                <circle cx="19" cy="149" r="10" />
                <path
                  d={
                    "M34 155 L90 " +
                    (bridge ? 155 - 42 * t : 155) +
                    " L125 " +
                    (dead ? 90 : 102) +
                    " L154 " +
                    (dead ? 90 : 155)
                  }
                />
                {dead && (
                  <path
                    stroke="#ff843e"
                    d={
                      "M40 150L" +
                      (40 - 35 * t) +
                      " " +
                      (85 + 30 * t) +
                      " M90 155L" +
                      (95 + 34 * t) +
                      " " +
                      (99 + 23 * t) +
                      "L" +
                      (145 + 26 * t) +
                      " " +
                      (99 + 44 * t)
                    }
                  />
                )}
              </>
            ) : (
              <g transform={"translate(90 " + y + ")"}>
                <circle cy="34" r="11" />
                <path d="M0 50V110" />
                {[-1, 1].map((s) => (
                  <g key={s} transform={"scale(" + s + " 1)"}>
                    <path
                      d={
                        "M0 110 L" +
                        (index === 5 ? 33 : 12 + (squat ? 20 * t : 0)) +
                        " " +
                        (index === 5 ? 113 : 143 - y / 2) +
                        " L" +
                        (index === 5
                          ? 33 + t * 36
                          : 18 +
                            (index === 9 && s === 1
                              ? 36 * t
                              : walk
                                ? 24 * (s === 1 ? t : 1 - t)
                                : 0)) +
                        " " +
                        (index === 5 ? 151 - 36 * t : 182 - y)
                      }
                      stroke={
                        index === 5 || squat || walk || index === 9
                          ? "#ff843e"
                          : "#d8dfe4"
                      }
                    />
                    <path
                      stroke="#ff843e"
                      d={
                        "M0 57 L18 59 L" +
                        ([3, 4, 11].includes(index) ? 23 : (18 + hx) / 2) +
                        " " +
                        ([3, 4, 11].includes(index) ? 88 : (59 + hy) / 2 + 7) +
                        " L" +
                        hx +
                        " " +
                        hy
                      }
                    />
                  </g>
                ))}
                {[7, 9, 10, 11].includes(index) && (
                  <path
                    stroke="#ffbf80"
                    strokeWidth="3"
                    d={
                      index === 7
                        ? "M-" + hx + " " + hy + "H" + hx
                        : index === 11
                          ? "M-" +
                            hx +
                            " " +
                            hy +
                            "L-18 182H18L" +
                            hx +
                            " " +
                            hy
                          : "M-16 147H" + (16 + 30 * t)
                    }
                  />
                )}
              </g>
            )}
          </g>
        </svg>
      </div>
      <p>{area} · Şematik hareket ve ana kas bölgesi</p>
      <button className="text-btn" onClick={() => toggle(!play)}>
        {play ? "Duraklat" : "Hareketi oynat"}
      </button>
    </>
  );
}
type Picture = { label: string; src?: string; remote?: string };
function Frame({ pic }: { pic: Picture }) {
  const [url, set] = useState("");
  useEffect(() => {
    let active = true,
      u = "";
    if (pic.remote)
      import("./drive")
        .then((d) => d.image(pic.remote!))
        .then((v) => {
          u = v;
          if (active) set(v);
          else URL.revokeObjectURL(v);
        })
        .catch(() => set("error"));
    return () => {
      active = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [pic.remote]);
  return url === "error" ? (
    <p>Fotoğraf açılamadı.</p>
  ) : pic.src || url ? (
    <img alt={pic.label} src={pic.src || url} />
  ) : null;
}
export function Compare({ pics }: { pics: Picture[] }) {
  const [a, A] = useState(0),
    [b, B] = useState(pics.length - 1),
    [x, X] = useState(50);
  if (pics.length < 2)
    return <p>Karşılaştırmak için bu açıdan iki fotoğraf gerekli.</p>;
  const right = pics[b] || pics[pics.length - 1],
    left = pics[a] || pics[0];
  return (
    <section>
      <h2>Önce / Sonra</h2>
      <div className="fields">
        {[a, b].map((v, i) => (
          <label key={i}>
            {i ? "Sonra" : "Önce"}
            <select value={v} onChange={(e) => (i ? B : A)(+e.target.value)}>
              {pics.map((p, j) => (
                <option value={j} key={j}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="reveal">
        <Frame key={"b" + b + right.remote} pic={right} />
        <div style={{ clipPath: "inset(0 " + (100 - x) + "% 0 0)" }}>
          <Frame key={"a" + a + left.remote} pic={left} />
        </div>
        <i style={{ left: x + "%" }} />
      </div>
      <input
        aria-label="Fotoğraf karşılaştırma"
        type="range"
        value={x}
        onChange={(e) => X(+e.target.value)}
      />
    </section>
  );
}
