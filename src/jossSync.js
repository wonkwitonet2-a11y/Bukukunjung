// jossSync.js — Sinkron OPSIONAL Buku Kunjung (BK) <-> Joss.
// Bawaan MATI. Selama mati, BK tidak melakukan permintaan jaringan apa pun dan berjalan mandiri seperti biasa.
// Urutan sinkron: pull (ambil koreksi Joss, jadwal seragam, data master) -> terapkan ke BK -> baru push (kirim salinan BK + ringkasan Rekap).
// Pengaturan koneksi (alamat, kode YL, token) disimpan di kunci terpisah dan TIDAK ikut file backup.

export const JKEY = "bk-yakult-v3-joss";
export const JDEF = { on: false, url: "", yl: "", token: "", rev: 0, srvRev: 0, appliedOp: 0, seragamV: 0, masterRev: 0, lastHash: "", lastSync: 0, lastErr: "" };

export const loadJ = () => { try { return { ...JDEF, ...JSON.parse(localStorage.getItem(JKEY) || "{}") }; } catch (e) { return { ...JDEF }; } };
export const hashStr = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h + ":" + s.length; };
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** Alamat Joss yang diterima: https://... atau alamat lokal untuk uji coba. Mengembalikan "" kalau tidak valid. */
export const jossUrl = (u) => {
  const x = String(u || "").trim().replace(/\/+$/, "");
  return /^https:\/\/[^\s/]+/.test(x) || /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)(:\d+)?/.test(x) ? x : "";
};

const jossMsg = (st, b) =>
  st === 401 ? "Kode YL atau token salah" :
  st === 503 ? "Server Joss belum diatur untuk BK" :
  st === 429 ? "Terlalu banyak percobaan, coba lagi nanti" :
  st === 413 ? "Data BK terlalu besar untuk dikirim" :
  "Gagal terhubung (" + ((b && b.code) || st) + ")";

export async function jossCall(cfg, path, body) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetch(cfg.url + "/api/bk/" + path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ yl: cfg.yl, token: cfg.token, ...body }), signal: ac.signal,
    });
    let j = null; try { j = await r.json(); } catch (e) { /* bukan JSON */ }
    return { status: r.status, body: j || { ok: false, code: "bad_response" } };
  } finally { clearTimeout(t); }
}

/** Salinan data BK yang dikirim: tanpa jejak GPS, foto, dan data yang berasal dari Joss. */
export const syncState = (S) => {
  const n = { ...S, days: {} };
  Object.keys(S.days || {}).forEach((d) => { const D = { ...S.days[d] }; delete D.track; n.days[d] = D; });
  delete n.bio; delete n.master; delete n.seragam;
  return n;
};

/** Terapkan koreksi dari Joss ke data BK (n = salinan data yang boleh diubah). Mengembalikan catatan riwayat. */
export const applyOps = (n, ops) => ops.map((o) => {
  const v = ((n.days[o.tgl] || {}).sv || {})[o.sesi];
  const tx = v && v.data && v.data.tx;
  let skip = "";
  if (!tx || !o.cust_id || !tx[o.cust_id]) skip = "data BK tanggal itu belum ada";
  else if (/^tx\.(OM|OS|YO|YT)$/.test(o.field)) {
    const x = Number(o.value);
    if (Number.isFinite(x) && x >= 0) tx[o.cust_id][o.field.slice(3)] = x; else skip = "nilai tidak valid";
  } else if (o.field === "st") tx[o.cust_id].st = o.value == null ? "" : String(o.value);
  else skip = "jenis koreksi belum didukung";
  return { id: o.id, tgl: o.tgl, sesi: o.sesi, cust: o.cust_id, field: o.field, old: o.old_value, val: o.value, oleh: o.oleh || "admin", skip, at: Date.now() };
});

/**
 * Mesin sinkron. Semua akses ke BK lewat parameter supaya bisa dites:
 *  getJ/patchJ: baca/ubah pengaturan koneksi; getS: data BK terbaru; updS(fn): ubah data BK (fn menerima salinan);
 *  rekapRows(S): ringkasan Rekap per bulan; schedule(fn, ms): jadwalkan sinkron ulang.
 */
export function createJossSync({ getJ, patchJ, getS, updS, rekapRows, schedule = (f, ms) => setTimeout(f, ms) }) {
  let busy = false;

  async function pull() {
    const c = getJ();
    const r = await jossCall(c, "pull", { since_op: c.appliedOp, seragam_v: c.seragamV });
    if (r.status !== 200 || !r.body.ok) throw new Error(jossMsg(r.status, r.body));
    const b = r.body; const ops = Array.isArray(b.ops) ? b.ops : [];
    const newMaster = !!(b.master && b.master.rev !== c.masterRev);   // master hanya diterapkan kalau revisinya baru (supaya tidak berputar terus)
    const newSeragam = !!(b.seragam && isObj(b.seragam.items));
    if (ops.length || newSeragam || newMaster) {
      updS((n) => {
        if (ops.length) n.koreksiLog = [...(n.koreksiLog || []), ...applyOps(n, ops)].slice(-200);
        if (newSeragam) n.seragam = { v: b.seragam.v, items: b.seragam.items, src: "joss" };
        if (newMaster) n.master = { rev: b.master.rev, data: b.master.data };
      });
    }
    patchJ({
      appliedOp: ops.reduce((m, o) => Math.max(m, o.id), c.appliedOp),
      seragamV: newSeragam ? b.seragam.v : c.seragamV,
      masterRev: newMaster ? b.master.rev : c.masterRev,
      srvRev: Number(b.rev) || 0,
    });
    return { changed: ops.length > 0 || newSeragam || newMaster, more: !!b.more_ops };
  }

  async function sync(manual) {
    const c0 = getJ();
    if (!c0.on || !c0.url || !c0.yl || !c0.token || busy) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) { if (manual) patchJ({ lastErr: "Tidak ada sinyal internet" }); return; }
    busy = true;
    try {
      for (let round = 0; round < 3; round++) {
        const p = await pull();
        if (p.changed || p.more) { schedule(() => sync(false), 1500); return; }   // tunggu data BK selesai diperbarui, baru kirim
        const c = getJ(); const S = getS();
        if (c.rev === 0 && c.srvRev > 0) {
          patchJ({ lastErr: "Joss sudah menyimpan data YL ini dari perangkat lain. Tekan \"Timpa data di Joss\" jika data BK ini yang benar." });
          return;
        }
        const st = syncState(S); const js = JSON.stringify(st); const h = hashStr(js);
        if (h === c.lastHash && c.rev > 0) { patchJ({ lastSync: Date.now(), lastErr: "" }); return; }   // tidak ada perubahan sejak kiriman terakhir
        if (js.length > 2800000) { patchJ({ lastErr: "Data BK terlalu besar untuk dikirim" }); return; }
        const r = await jossCall(c, "push", { base_rev: c.rev, applied_through: c.appliedOp, state: st, rekap: rekapRows(S) });
        if (r.status === 200 && r.body.ok) { patchJ({ rev: r.body.rev, srvRev: r.body.rev, lastHash: h, lastSync: Date.now(), lastErr: "" }); return; }
        if (r.status === 409 && r.body.code === "need_pull") continue;                                   // ada koreksi baru: ambil dulu
        if (r.status === 409 && r.body.code === "stale") {
          const sr = Number(r.body.rev) || 0;
          if (c.rev > 0) { patchJ({ rev: sr, srvRev: sr }); continue; }                                     // perangkat lain sudah mengirim: sesuaikan nomor revisi lalu kirim ulang
          patchJ({ srvRev: sr, lastErr: "Joss sudah menyimpan data YL ini dari perangkat lain. Tekan \"Timpa data di Joss\" jika data BK ini yang benar." });
          return;                                                                                          // BK baru/kosong tidak boleh menimpa data Joss tanpa konfirmasi
        }
        throw new Error(jossMsg(r.status, r.body));
      }
      patchJ({ lastErr: "Sinkron belum selesai, coba lagi" });
    } catch (e) {
      patchJ({ lastErr: e && e.name === "AbortError" ? "Waktu habis, coba lagi" : e && e.name === "TypeError" ? "Tidak bisa menjangkau Joss (cek alamat dan sinyal)" : (e && e.message) || "Gagal terhubung" });
    } finally { busy = false; }
  }
  return { sync, isBusy: () => busy };
}
