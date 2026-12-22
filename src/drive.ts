import { database, type Measurement, type Workout } from "./db";
const base = "https://www.googleapis.com/drive/v3/",
  folderType = "application/vnd.google-apps.folder";
type Meta = {
  id: string;
  name: string;
  shared?: boolean;
  mimeType: string;
  createdTime: string;
  appProperties?: Record<string, string>;
};
let token = "",
  expiry = 0,
  account = "";
export const connected = () => Boolean(token && Date.now() < expiry);
export function disconnect() {
  token = "";
  account = "";
  expiry = 0;
}
export function login(client_id: string) {
  return new Promise<string>((resolve, reject) => {
    const fail = () =>
      reject(
        Error(
          "Google izni alınamadı. Hesabı, istemci kimliğini ve açılır pencere iznini kontrol et.",
        ),
      );
    const api = (window as any).google?.accounts?.oauth2;
    if (!api) return fail();
    api
      .initTokenClient({
        client_id,
        scope: "https://www.googleapis.com/auth/drive.file",
        include_granted_scopes: false,
        error_callback: fail,
        callback: async (r: any) => {
          if (!r.access_token) return fail();
          token = r.access_token;
          expiry = Date.now() + Number(r.expires_in) * 1000 - 30000;
          try {
            const { user } = await (
              await request("about?fields=user(emailAddress,permissionId)")
            ).json();
            if (!user.permissionId) throw Error();
            account = user.permissionId;
            resolve(user.emailAddress || "Drive");
          } catch {
            disconnect();
            fail();
          }
        },
      })
      .requestAccessToken({ prompt: "select_account" });
  });
}
async function request(path: string, init: RequestInit = {}, upload = false) {
  if (!connected())
    throw Error("Profil bölümünden Google Drive’a tekrar bağlan.");
  const res = await fetch(
    (upload ? "https://www.googleapis.com/upload/drive/v3/" : base) + path,
    {
      ...init,
      cache: "no-store",
      headers: { ...init.headers, Authorization: "Bearer " + token },
    },
  );
  if (!res.ok) {
    if (res.status === 401) disconnect();
    throw Error(
      "Drive işlemi tamamlanamadı (" +
        res.status +
        "). Bağlantıyı, Drive API iznini ve boş alanı kontrol et.",
    );
  }
  return res;
}
async function list(q: string) {
  const result: Meta[] = [];
  let pageToken = "";
  do {
    const params = new URLSearchParams({
      q: "trashed=false and " + q,
      fields:
        "nextPageToken,files(id,name,shared,mimeType,createdTime,appProperties)",
      pageSize: "100",
      orderBy: "createdTime desc",
      ...(pageToken ? { pageToken } : {}),
    });
    const data = await (await request("files?" + params)).json();
    result.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken);
  return result;
}
async function folder(name: string, parent = "root") {
  const found = await list(
    "'" +
      parent +
      "' in parents and name='" +
      name +
      "' and mimeType='" +
      folderType +
      "'",
  );
  if (found.length > 1 || found[0]?.shared)
    throw Error(
      "Drive klasörü paylaşılıyor veya aynı isimde birden fazla klasör var. " +
        name +
        " klasörünü kontrol et.",
    );
  if (found.length) return found[0].id;
  return (
    await (
      await request("files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, mimeType: folderType, parents: [parent] }),
      })
    ).json()
  ).id as string;
}
async function send(
  parent: string,
  name: string,
  blob: Blob,
  appProperties: Record<string, string>,
) {
  const boundary = "fit" + crypto.randomUUID(),
    sep = "--" + boundary;
  const body = new Blob([
    sep + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n",
    JSON.stringify({
      parents: [parent],
      name,
      appProperties,
      mimeType: blob.type,
    }),
    "\r\n" + sep + "\r\nContent-Type: " + blob.type + "\r\n\r\n",
    blob,
    "\r\n" + sep + "--\r\n",
  ]);
  const file = await (
    await request(
      "files?uploadType=multipart&fields=id,size",
      {
        method: "POST",
        headers: { "Content-Type": "multipart/related; boundary=" + boundary },
        body,
      },
      true,
    )
  ).json();
  if (!file.id || Number(file.size) !== blob.size)
    throw Error("Dosya boyutu doğrulanamadı. Drive’ı kontrol et.");
  return file.id as string;
}
async function digest(s: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
}
export type Target = { id: number; prefix: string; name: string };
async function key(t: Target) {
  if (!connected() || !account) throw Error("Önce Google hesabını bağla.");
  const k = t.prefix + "drive-link";
  const prev = JSON.parse(localStorage.getItem(k) || "null");
  if (prev && prev.account !== account)
    throw Error("Profil başka bir Google hesabına bağlı. Önceki hesabı seç.");
  if (prev) return prev.key as string;
  const key = await digest(t.name.trim().normalize().toLocaleLowerCase("tr"));
  for (let i = 0; i < localStorage.length; i++) {
    const other = localStorage.key(i)!;
    if (
      !other.startsWith("fittrack-") ||
      !other.endsWith("-drive-link") ||
      other === k
    )
      continue;
    const link = JSON.parse(localStorage.getItem(other)!);
    if (link.account === account && link.key === key)
      throw Error("Bu isim başka bir profile bağlı. Farklı bir isim seç.");
  }
  if (
    !confirm(
      t.name +
        " profilini bu Google hesabına bağla? Diğer cihazda ilk bağlantı için aynı profil adını kullan.",
    )
  )
    throw Error("İptal edildi.");
  localStorage.setItem(k, JSON.stringify({ account, key, name: t.name }));
  return key;
}
async function records(k: string, kind: string) {
  return list(
    "appProperties has { key='profile' and value='" +
      k +
      "' } and appProperties has { key='kind' and value='" +
      kind +
      "' }",
  );
}
export async function uploadPhoto(
  t: Target,
  file: Blob,
  week: number,
  date: string,
  angle: string,
) {
  const k = await key(t);
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type))
    throw Error("JPG, PNG, WebP veya HEIC seç.");
  const parent = await folder(
    "Week " + String(week).padStart(2, "0"),
    await folder("Progress Photos", await folder("FitTrack")),
  );
  await send(
    parent,
    date + " " + angle + " " + k.slice(0, 8) + "." + file.type.split("/")[1],
    file,
    { kind: "photo", profile: k, date, week: String(week), angle },
  );
}
export async function pictures(t: Target) {
  return (await records(await key(t), "photo")).filter((x) => !x.shared);
}
export async function image(id: string) {
  return URL.createObjectURL(
    await (
      await request("files/" + encodeURIComponent(id) + "?alt=media")
    ).blob(),
  );
}
export async function trash(id: string) {
  await request("files/" + encodeURIComponent(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: '{"trashed":true}',
  });
}
async function snapshot(t: Target) {
  const db = database(t.id);
  return JSON.stringify({
    version: 1,
    start: localStorage.getItem(t.prefix + "start"),
    goal: localStorage.getItem(t.prefix + "goal"),
    plan: localStorage.getItem(t.prefix + "plan"),
    measurements: await db.measurements.toArray(),
    workouts: await db.workouts.toArray(),
  });
}
export async function sync(t: Target) {
  const k = await key(t),
    marker = t.prefix + "drive-base",
    last = localStorage.getItem(marker),
    local = await snapshot(t),
    hash = await digest(local);
  const files = await records(k, "data");
  if (files.some((f) => f.shared))
    throw Error(
      "Paylaşılan veri dosyası bulundu. Drive izinlerini kontrol et.",
    );
  const parents = new Set(
    files.flatMap((f) => f.appProperties?.parents?.split(",") || []),
  );
  const heads = files.filter((f) => !parents.has(f.id));
  if (heads.length > 1)
    throw Error(
      "İki cihaz aynı anda değişti. Drive’da iki sürüm de saklandı. Birini arşiv klasörüne indirip Drive çöp kutusuna taşıdıktan sonra tekrar dene.",
    );
  const remote = heads[0],
    rh = remote?.appProperties?.hash;
  if (remote && rh === hash) {
    localStorage.setItem(marker, hash);
    return "Kayıtlar güncel.";
  }
  let pull = !!remote && last === hash;
  if (remote && last !== hash && last !== rh) {
    const choice = prompt(
      "İki farklı kayıt var. Drive sürümü: " +
        new Date(remote.createdTime).toLocaleString("tr-TR") +
        ". Drive’dan almak için AL, bu cihazın sürümünü göndermek için GÖNDER yaz. Eski sürüm yedeklenir. İptal ile değişiklik yapılmaz.",
    );
    if (choice !== "AL" && choice !== "GÖNDER")
      throw Error("Eşitleme iptal edildi.");
    pull = choice === "AL";
  }
  if (pull) {
    const raw = await (
      await request("files/" + remote.id + "?alt=media")
    ).text();
    if ((await digest(raw)) !== rh)
      throw Error("Drive dosyası değişmiş. Yerel kayıtlar korundu.");
    const d = JSON.parse(raw);
    if (
      d.version !== 1 ||
      !Array.isArray(d.measurements) ||
      !Array.isArray(d.workouts) ||
      !Number.isFinite(Date.parse(d.start))
    )
      throw Error("Geçersiz yedek.");
    if (d.plan) JSON.parse(d.plan);
    if ((await snapshot(t)) !== local)
      throw Error("Kayıtlar değişti. Tekrar dene.");
    const db = database(t.id);
    localStorage.setItem(t.prefix + "before-sync", local);
    await db.transaction("rw", db.measurements, db.workouts, async () => {
      await db.measurements.clear();
      await db.workouts.clear();
      await db.measurements.bulkAdd(d.measurements as Measurement[]);
      await db.workouts.bulkAdd(d.workouts as Workout[]);
    });
    for (const field of ["start", "goal", "plan"])
      if (d[field] == null) localStorage.removeItem(t.prefix + field);
      else localStorage.setItem(t.prefix + field, d[field]);
    localStorage.setItem(marker, rh!);
    return "Drive’dan alındı";
  }
  const parent = await folder("Sync", await folder("FitTrack"));
  await send(
    parent,
    k.slice(0, 8) + "-" + Date.now() + ".json",
    new Blob([local], { type: "application/json" }),
    { kind: "data", profile: k, hash, parents: remote?.id || "" },
  );
  localStorage.setItem(marker, hash);
  return "Drive’a yeni sürüm gönderildi.";
}
