import { Compare } from "./Visual";
import { useEffect, useState } from "react";
import * as drive from "./drive";
import type { Photo } from "./db";
let email = "";
export function Cloud({ target }: { target: drive.Target }) {
  const [client, set] = useState(localStorage.getItem("ft-oauth") || ""),
    [ready, load] = useState(false),
    [busy, wait] = useState(false),
    [status, say] = useState("");
  const linked = drive.connected();
  useEffect(() => {
    if ((window as any).google?.accounts?.oauth2) {
      load(true);
      return;
    }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = () => load(true);
    s.onerror = () =>
      say("Google yüklenemedi. İnternet bağlantısını kontrol et.");
    document.head.append(s);
    return () => s.remove();
  }, []);
  async function run(connect: boolean) {
    wait(true);
    say(connect ? "Google izni bekleniyor…" : "Sürümler kontrol ediliyor…");
    try {
      if (connect) {
        email = await drive.login(client.trim());
        localStorage.setItem("ft-oauth", client.trim());
        say("Bağlandı. Şimdi eşitleyebilirsin.");
      } else {
        const result = await drive.sync(target);
        say(result);
        localStorage.setItem(
          target.prefix + "sync-time",
          new Date().toLocaleString("tr-TR"),
        );
        if (result === "Drive’dan alındı") {
          alert(
            "Kayıtlar alındı. Ekran yenilenecek. Fotoğraflar için yeniden bağlan.",
          );
          location.reload();
        }
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "İşlem tamamlanamadı.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="card form-card">
      <h2>Google Drive · {target.name}</h2>
      {linked ? (
        <>
          <p>{email}</p>
          <p>
            Ölçümler, hedef, plan ve antrenmanlar yalnızca düğmeye bastığında
            eşitlenir. Yeni cihazda ilk bağlantı adını kullan ·{" "}
            {JSON.parse(
              localStorage.getItem(target.prefix + "drive-link") || "null",
            )?.name || target.name}
            . Fotoğraflar ayrı yönetilir.
          </p>
          <button
            disabled={busy}
            className="primary"
            onClick={() => run(false)}
          >
            Şimdi eşitle
          </button>
          <button
            disabled={busy}
            className="text-btn"
            onClick={() => {
              drive.disconnect();
              say("Oturum kapatıldı.");
            }}
          >
            Oturumu kapat
          </button>
        </>
      ) : (
        <>
          <details>
            <summary>İlk bağlantı kurulumu</summary>
            <p>
              Google Cloud’da bir proje seç. Drive API’yi aç. Google Auth
              Platform’da uygulama bilgilerini doldur, test kullanıcısı olarak
              kendi e-postanı ekle. Web uygulaması türünde OAuth istemcisi
              oluştur. Yetkili JavaScript kaynağına {location.origin} gir. Her
              cihazda aynı istemci kimliğini kullan.
            </p>
            <a
              href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
              target="_blank"
              rel="noreferrer"
            >
              Drive API
            </a>{" "}
            ·{" "}
            <a
              href="https://console.cloud.google.com/auth/clients"
              target="_blank"
              rel="noreferrer"
            >
              OAuth istemcileri
            </a>
          </details>
          <label>
            Web Client ID · gizli anahtar girme
            <input
              value={client}
              onChange={(e) => set(e.target.value)}
              placeholder="…apps.googleusercontent.com"
            />
          </label>
          <button
            className="primary"
            disabled={
              busy ||
              !ready ||
              !/^\d+[-\w]*\.apps\.googleusercontent\.com$/.test(client.trim())
            }
            onClick={() => run(true)}
          >
            Google ile bağlan
          </button>
        </>
      )}
      <div role="status">{status}</div>
      <p>
        Son eşitleme ·{" "}
        {localStorage.getItem(target.prefix + "sync-time") || "Henüz yok"}
      </p>
      {localStorage.getItem(target.prefix + "before-sync") && (
        <a
          download="fittrack-onceki.json"
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(
              localStorage.getItem(target.prefix + "before-sync")!,
            )
          }
        >
          Önceki yerel sürümü indir
        </a>
      )}
    </section>
  );
}
type Pic = Awaited<ReturnType<typeof drive.pictures>>[number];
function View({ file, remove }: { file: Pic; remove: () => void }) {
  const [url, set] = useState(""),
    [error, msg] = useState("");
  useEffect(() => {
    let stop = false,
      src = "";
    drive
      .image(file.id)
      .then((v) => {
        src = v;
        if (stop) URL.revokeObjectURL(v);
        else set(v);
      })
      .catch(() => msg("Görüntü alınamadı."));
    return () => {
      stop = true;
      if (src) URL.revokeObjectURL(src);
    };
  }, [file.id]);
  const m = file.appProperties!;
  return (
    <div className="photo-card card">
      {url ? <img src={url} alt={m.angle} /> : error || "Yükleniyor…"}
      <div>
        Hafta {m.week} · {m.angle}
        <small>{m.date}</small>
        <button className="text-btn" onClick={remove}>
          Drive çöp kutusuna taşı
        </button>
      </div>
    </div>
  );
}
export function Album({
  target,
  angle,
  week,
  date,
  local,
  profile,
}: {
  target: drive.Target;
  angle: string;
  week: number;
  date: string;
  local: Photo[];
  profile: () => void;
}) {
  const [list, set] = useState<Pic[]>([]),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [filter, select] = useState("");
  async function run(
    action?: () => Promise<void>,
    done = "Arşiv güncellendi.",
  ) {
    wait(true);
    say(action ? "Drive işlemi sürüyor…" : "Arşiv alınıyor…");
    try {
      await action?.();
      set(await drive.pictures(target));
      say(done);
    } catch (e) {
      say(e instanceof Error ? e.message : "Drive işlemi doğrulanamadı.");
    } finally {
      wait(false);
    }
  }
  function add(file?: File) {
    if (
      file &&
      confirm(
        target.name + " · " + email + " hesabına " + angle + " yüklensin mi?",
      )
    )
      run(
        () => drive.uploadPhoto(target, file, week, date, angle),
        "Drive yüklemesi doğrulandı.",
      );
  }
  return (
    <>
      {drive.connected() ? (
        <>
          <p>
            {target.name} · {email} · Hafta {week} · {angle}
          </p>
          {["Kamerayı aç", "Galeriden seç"].map((label, i) => (
            <label className="upload" key={label}>
              {label}
              <input
                type="file"
                disabled={busy}
                accept="image/*"
                capture={i ? undefined : "user"}
                onChange={(e) => {
                  add(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          ))}
          <button className="primary" disabled={busy} onClick={() => run()}>
            Drive arşivini getir
          </button>
          {local.map((p) => (
            <button
              className="text-btn"
              key={p.id}
              disabled={busy}
              onClick={() => {
                if (confirm("Bu yerel fotoğraf Drive’a kopyalansın mı?"))
                  run(async () => {
                    const blob = await (await fetch(p.data)).blob();
                    await drive.uploadPhoto(
                      target,
                      blob,
                      p.week,
                      p.date,
                      p.angle,
                    );
                  }, "Kopyalandı. Yerel asıl dosya korunuyor.");
              }}
            >
              {p.date} · {p.angle} fotoğrafını kopyala
            </button>
          ))}
        </>
      ) : (
        <button className="primary" onClick={profile}>
          Profilde Drive’a bağlan
        </button>
      )}
      <div role="status">{status}</div>
      <Compare
        key={angle + list.length + local.length}
        pics={[
          ...local
            .filter((p) => p.angle === angle)
            .map((p) => ({
              src: p.data,
              label: p.date + " · H" + p.week + " · Yerel",
            })),
          ...list
            .filter((p) => p.appProperties?.angle === angle)
            .map((p) => ({
              remote: p.id,
              label:
                p.appProperties!.date +
                " · H" +
                p.appProperties!.week +
                " · Drive",
            })),
        ].sort((a, b) => a.label.localeCompare(b.label))}
      />
      {list.length > 0 && (
        <>
          <select
            aria-label="Açı filtresi"
            value={filter}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Tüm açılar</option>
            {Array.from(new Set(list.map((p) => p.appProperties!.angle))).map(
              (a) => (
                <option key={a}>{a}</option>
              ),
            )}
          </select>
          <div className="photo-grid">
            {list
              .filter((p) => !filter || p.appProperties!.angle === filter)
              .map((file) => (
                <View
                  file={file}
                  key={file.id}
                  remove={() => {
                    if (!busy && confirm("Drive çöp kutusuna taşınsın mı?"))
                      run(() => drive.trash(file.id));
                  }}
                />
              ))}
          </div>
        </>
      )}
    </>
  );
}
