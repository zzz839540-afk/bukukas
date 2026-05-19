import { useState, useMemo } from "react";

const KATEGORI_PENGELUARAN = ["Bahan Baku", "Operasional", "Gaji", "Transport", "Sewa", "Lainnya"];
const KATEGORI_PEMASUKAN = ["Penjualan", "Jasa", "Lainnya"];

const formatRp = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n || 0);

const parseRp = (s) => parseInt((s || "0").replace(/\D/g, ""), 10) || 0;

const todayStr = () => new Date().toISOString().slice(0, 10);

const MONTHS = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"];

function Badge({ color, children }) {
  const colors = {
    green: { bg: "#d1fae5", text: "#065f46" },
    red: { bg: "#fee2e2", text: "#991b1b" },
    amber: { bg: "#fef3c7", text: "#92400e" },
    blue: { bg: "#dbeafe", text: "#1e40af" },
  };
  const c = colors[color] || colors.blue;
  return (
    <span style={{ background: c.bg, color: c.text, fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20, letterSpacing: "0.03em" }}>
      {children}
    </span>
  );
}

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [transaksi, setTransaksi] = useState([
    { id: 1, tanggal: "2025-05-01", jenis: "pemasukan", kategori: "Penjualan", keterangan: "Penjualan gorengan pagi", jumlah: 150000 },
    { id: 2, tanggal: "2025-05-01", jenis: "pengeluaran", kategori: "Bahan Baku", keterangan: "Beli tepung & minyak", jumlah: 60000 },
    { id: 3, tanggal: "2025-05-03", jenis: "pemasukan", kategori: "Penjualan", keterangan: "Penjualan siang", jumlah: 120000 },
    { id: 4, tanggal: "2025-05-05", jenis: "pengeluaran", kategori: "Operasional", keterangan: "Token listrik", jumlah: 50000 },
    { id: 5, tanggal: "2025-05-07", jenis: "pemasukan", kategori: "Jasa", keterangan: "Katering acara RT", jumlah: 500000 },
  ]);
  const [form, setForm] = useState({ tanggal: todayStr(), jenis: "pemasukan", kategori: "Penjualan", keterangan: "", jumlah: "" });
  const [filter, setFilter] = useState("semua");
  const [filterBulan, setFilterBulan] = useState("semua");
  const [editId, setEditId] = useState(null);
  const [namaUsaha, setNamaUsaha] = useState("Warung Bu Sari");

  const totalPemasukan = useMemo(() => transaksi.filter(t => t.jenis === "pemasukan").reduce((a, b) => a + b.jumlah, 0), [transaksi]);
  const totalPengeluaran = useMemo(() => transaksi.filter(t => t.jenis === "pengeluaran").reduce((a, b) => a + b.jumlah, 0), [transaksi]);
  const labaRugi = totalPemasukan - totalPengeluaran;

  const filtered = useMemo(() => {
    return transaksi
      .filter(t => filter === "semua" || t.jenis === filter)
      .filter(t => {
        if (filterBulan === "semua") return true;
        return t.tanggal.slice(5, 7) === filterBulan;
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [transaksi, filter, filterBulan]);

  const chartData = useMemo(() => {
    const map = {};
    transaksi.forEach(t => {
      const bln = t.tanggal.slice(5, 7);
      if (!map[bln]) map[bln] = { in: 0, out: 0 };
      if (t.jenis === "pemasukan") map[bln].in += t.jumlah;
      else map[bln].out += t.jumlah;
    });
    return Object.entries(map).sort().map(([bln, v]) => ({ bln: MONTHS[parseInt(bln) - 1], ...v }));
  }, [transaksi]);

  const maxChart = useMemo(() => Math.max(...chartData.map(d => Math.max(d.in, d.out)), 1), [chartData]);

  const kategoryBreakdown = useMemo(() => {
    const map = {};
    transaksi.filter(t => t.jenis === "pengeluaran").forEach(t => {
      map[t.kategori] = (map[t.kategori] || 0) + t.jumlah;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [transaksi]);

  const handleSubmit = () => {
    if (!form.keterangan || !form.jumlah) return;
    const entry = { ...form, jumlah: parseRp(form.jumlah), id: editId || Date.now() };
    if (editId) {
      setTransaksi(prev => prev.map(t => t.id === editId ? entry : t));
      setEditId(null);
    } else {
      setTransaksi(prev => [entry, ...prev]);
    }
    setForm({ tanggal: todayStr(), jenis: "pemasukan", kategori: "Penjualan", keterangan: "", jumlah: "" });
  };

  const handleEdit = (t) => {
    setForm({ ...t, jumlah: String(t.jumlah) });
    setEditId(t.id);
    setTab("tambah");
  };

  const handleDelete = (id) => setTransaksi(prev => prev.filter(t => t.id !== id));

  const exportPDF = () => {
    const rows = filtered.map(t =>
      `<tr>
        <td>${t.tanggal}</td>
        <td>${t.keterangan}</td>
        <td>${t.kategori}</td>
        <td style="color:${t.jenis==='pemasukan'?'#065f46':'#991b1b'}">${t.jenis === "pemasukan" ? "+" : "-"}${formatRp(t.jumlah)}</td>
      </tr>`
    ).join("");

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
    <title>Laporan ${namaUsaha}</title>
    <style>
      body { font-family: 'Segoe UI', sans-serif; margin: 0; padding: 32px; color: #1a1a1a; }
      h1 { font-size: 22px; margin: 0 0 4px; color: #1a1a1a; }
      .sub { color: #555; font-size: 14px; margin-bottom: 24px; }
      .summary { display: flex; gap: 16px; margin-bottom: 28px; }
      .card { flex: 1; padding: 16px; border-radius: 10px; }
      .card.green { background: #d1fae5; }
      .card.red { background: #fee2e2; }
      .card.blue { background: #dbeafe; }
      .card label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #555; display: block; margin-bottom: 4px; }
      .card .val { font-size: 20px; font-weight: 700; }
      .card.green .val { color: #065f46; }
      .card.red .val { color: #991b1b; }
      .card.blue .val { color: ${labaRugi>=0?'#1e40af':'#991b1b'}; }
      table { width: 100%; border-collapse: collapse; font-size: 13px; }
      th { text-align: left; border-bottom: 2px solid #e5e7eb; padding: 10px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #555; }
      td { padding: 10px 8px; border-bottom: 1px solid #f3f4f6; }
      tr:hover td { background: #f9fafb; }
      .footer { margin-top: 32px; text-align: right; font-size: 12px; color: #999; }
    </style></head><body>
    <h1>${namaUsaha}</h1>
    <p class="sub">Laporan Keuangan — Dicetak ${new Date().toLocaleDateString("id-ID", {day:"numeric",month:"long",year:"numeric"})}</p>
    <div class="summary">
      <div class="card green"><label>Total Pemasukan</label><div class="val">${formatRp(totalPemasukan)}</div></div>
      <div class="card red"><label>Total Pengeluaran</label><div class="val">${formatRp(totalPengeluaran)}</div></div>
      <div class="card blue"><label>Laba / Rugi</label><div class="val">${labaRugi>=0?"+":""}${formatRp(labaRugi)}</div></div>
    </div>
    <table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Jumlah</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <div class="footer">Dibuat dengan Aplikasi Pembukuan UMKM</div>
    </body></html>`;

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-${namaUsaha.replace(/\s+/g,"-").toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const s = {
    app: { fontFamily: "'Plus Jakarta Sans', 'Nunito', sans-serif", minHeight: "100vh", background: "#f8fafc", color: "#1e293b" },
    header: { background: "#fff", borderBottom: "1px solid #e2e8f0", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60, position: "sticky", top: 0, zIndex: 10 },
    logo: { fontWeight: 800, fontSize: 17, color: "#1e293b", letterSpacing: "-0.03em" },
    logoAccent: { color: "#16a34a" },
    nav: { display: "flex", gap: 4 },
    navBtn: (active) => ({
      padding: "6px 14px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
      background: active ? "#16a34a" : "transparent", color: active ? "#fff" : "#64748b",
      transition: "all 0.15s",
    }),
    main: { maxWidth: 900, margin: "0 auto", padding: "24px 16px" },
    grid3: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 24 },
    statCard: (color) => ({
      background: "#fff", borderRadius: 14, padding: "18px 20px",
      borderLeft: `4px solid ${color}`, boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
    }),
    statLabel: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#94a3b8", marginBottom: 6 },
    statValue: (color) => ({ fontSize: 22, fontWeight: 800, color, letterSpacing: "-0.02em" }),
    card: { background: "#fff", borderRadius: 14, padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", marginBottom: 20 },
    cardTitle: { fontWeight: 700, fontSize: 15, marginBottom: 16, color: "#1e293b" },
    input: { width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 14, color: "#1e293b", outline: "none", background: "#f8fafc", boxSizing: "border-box" },
    select: { width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 14, color: "#1e293b", outline: "none", background: "#f8fafc", boxSizing: "border-box" },
    label: { fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 5, display: "block" },
    formGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 },
    btnPrimary: { background: "#16a34a", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer" },
    btnSecondary: { background: "#f1f5f9", color: "#475569", border: "none", borderRadius: 8, padding: "10px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
    btnDanger: { background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer" },
    btnEdit: { background: "#dbeafe", color: "#1d4ed8", border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer" },
    table: { width: "100%", borderCollapse: "collapse" },
    th: { textAlign: "left", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#94a3b8", padding: "8px 12px", borderBottom: "2px solid #f1f5f9" },
    td: { padding: "12px 12px", borderBottom: "1px solid #f8fafc", fontSize: 13 },
    filterBar: { display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center" },
    filterBtn: (active) => ({
      padding: "5px 14px", borderRadius: 20, border: "1px solid " + (active ? "#16a34a" : "#e2e8f0"),
      background: active ? "#dcfce7" : "#fff", color: active ? "#15803d" : "#64748b",
      fontSize: 13, fontWeight: 600, cursor: "pointer",
    }),
    barWrap: { display: "flex", gap: 12, alignItems: "flex-end", height: 120, marginTop: 8 },
    barGroup: { flex: 1, display: "flex", gap: 3, alignItems: "flex-end" },
    progressWrap: { marginBottom: 10 },
    progressTrack: { background: "#f1f5f9", borderRadius: 4, height: 8, overflow: "hidden", marginTop: 4 },
    progressFill: (pct, color) => ({ width: `${pct}%`, height: "100%", background: color, borderRadius: 4, transition: "width 0.5s" }),
  };

  return (
    <div style={s.app}>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" />

      <header style={s.header}>
        <div style={s.logo}>
          <span style={s.logoAccent}>Buku</span>Kas
          <span style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginLeft: 8, fontStyle: "italic" }}>{namaUsaha}</span>
        </div>
        <nav style={s.nav}>
          {[["dashboard","Dashboard"],["transaksi","Transaksi"],["tambah","+ Catat"]].map(([k,v]) => (
            <button key={k} style={s.navBtn(tab===k)} onClick={() => setTab(k)}>{v}</button>
          ))}
          <button style={{ ...s.navBtn(false), background: "#1e293b", color: "#fff" }} onClick={exportPDF}>⬇ Export PDF</button>
        </nav>
      </header>

      <main style={s.main}>

        {tab === "dashboard" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em" }}>Ringkasan Keuangan</h2>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#94a3b8" }}>Semua transaksi tercatat</p>
              </div>
              <input
                style={{ ...s.input, width: 200, fontSize: 13 }}
                value={namaUsaha}
                onChange={e => setNamaUsaha(e.target.value)}
                placeholder="Nama usaha"
              />
            </div>

            <div style={s.grid3}>
              <div style={s.statCard("#16a34a")}>
                <div style={s.statLabel}>Total Pemasukan</div>
                <div style={s.statValue("#16a34a")}>{formatRp(totalPemasukan)}</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{transaksi.filter(t=>t.jenis==="pemasukan").length} transaksi</div>
              </div>
              <div style={s.statCard("#dc2626")}>
                <div style={s.statLabel}>Total Modal / Biaya</div>
                <div style={s.statValue("#dc2626")}>{formatRp(totalPengeluaran)}</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{transaksi.filter(t=>t.jenis==="pengeluaran").length} transaksi</div>
              </div>
              <div style={s.statCard(labaRugi >= 0 ? "#2563eb" : "#dc2626")}>
                <div style={s.statLabel}>Laba / Rugi Bersih</div>
                <div style={s.statValue(labaRugi >= 0 ? "#2563eb" : "#dc2626")}>
                  {labaRugi >= 0 ? "+" : ""}{formatRp(labaRugi)}
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                  <Badge color={labaRugi >= 0 ? "green" : "red"}>{labaRugi >= 0 ? "Untung" : "Rugi"}</Badge>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div style={s.card}>
                <div style={s.cardTitle}>Grafik Bulanan</div>
                {chartData.length === 0 ? (
                  <p style={{ color: "#94a3b8", fontSize: 13 }}>Belum ada data</p>
                ) : (
                  <>
                    <div style={s.barWrap}>
                      {chartData.map((d, i) => (
                        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                          <div style={{ display: "flex", gap: 2, alignItems: "flex-end", height: 100 }}>
                            <div title={`Pemasukan: ${formatRp(d.in)}`} style={{ width: 14, height: Math.max(4, (d.in / maxChart) * 100), background: "#16a34a", borderRadius: "3px 3px 0 0", transition: "height 0.4s" }} />
                            <div title={`Pengeluaran: ${formatRp(d.out)}`} style={{ width: 14, height: Math.max(4, (d.out / maxChart) * 100), background: "#f87171", borderRadius: "3px 3px 0 0", transition: "height 0.4s" }} />
                          </div>
                          <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{d.bln}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
                      <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 700 }}>▮ Pemasukan</span>
                      <span style={{ fontSize: 11, color: "#f87171", fontWeight: 700 }}>▮ Pengeluaran</span>
                    </div>
                  </>
                )}
              </div>

              <div style={s.card}>
                <div style={s.cardTitle}>Breakdown Biaya</div>
                {kategoryBreakdown.length === 0 ? (
                  <p style={{ color: "#94a3b8", fontSize: 13 }}>Belum ada pengeluaran</p>
                ) : kategoryBreakdown.map(([kat, jml]) => (
                  <div key={kat} style={s.progressWrap}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600 }}>
                      <span style={{ color: "#475569" }}>{kat}</span>
                      <span style={{ color: "#dc2626" }}>{formatRp(jml)}</span>
                    </div>
                    <div style={s.progressTrack}>
                      <div style={s.progressFill(Math.round((jml / totalPengeluaran) * 100), "#fca5a5")} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={s.card}>
              <div style={s.cardTitle}>5 Transaksi Terakhir</div>
              <table style={s.table}>
                <thead>
                  <tr>
                    {["Tanggal","Keterangan","Kategori","Jumlah"].map(h => <th key={h} style={s.th}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[...transaksi].sort((a,b)=>b.tanggal.localeCompare(a.tanggal)).slice(0,5).map(t => (
                    <tr key={t.id}>
                      <td style={s.td}><span style={{ fontSize: 12, color: "#94a3b8" }}>{t.tanggal}</span></td>
                      <td style={{ ...s.td, fontWeight: 600 }}>{t.keterangan}</td>
                      <td style={s.td}><Badge color={t.jenis==="pemasukan"?"green":"amber"}>{t.kategori}</Badge></td>
                      <td style={{ ...s.td, fontWeight: 700, color: t.jenis==="pemasukan"?"#16a34a":"#dc2626" }}>
                        {t.jenis==="pemasukan"?"+":"-"}{formatRp(t.jumlah)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "transaksi" && (
          <div style={s.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={s.cardTitle}>Semua Transaksi</div>
              <button style={s.btnPrimary} onClick={exportPDF}>⬇ Export Laporan</button>
            </div>
            <div style={s.filterBar}>
              {[["semua","Semua"],["pemasukan","Pemasukan"],["pengeluaran","Pengeluaran"]].map(([k,v]) => (
                <button key={k} style={s.filterBtn(filter===k)} onClick={() => setFilter(k)}>{v}</button>
              ))}
              <select style={{ ...s.select, width: "auto", padding: "5px 10px", fontSize: 13 }} value={filterBulan} onChange={e => setFilterBulan(e.target.value)}>
                <option value="semua">Semua Bulan</option>
                {MONTHS.map((m,i) => <option key={i} value={String(i+1).padStart(2,"0")}>{m}</option>)}
              </select>
            </div>
            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#94a3b8" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                <p style={{ margin: 0, fontWeight: 600 }}>Belum ada transaksi</p>
              </div>
            ) : (
              <table style={s.table}>
                <thead>
                  <tr>{["Tanggal","Keterangan","Kategori","Jumlah",""].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {filtered.map(t => (
                    <tr key={t.id} style={{ transition: "background 0.1s" }}>
                      <td style={s.td}><span style={{ fontSize: 12, color: "#94a3b8" }}>{t.tanggal}</span></td>
                      <td style={{ ...s.td, fontWeight: 600 }}>{t.keterangan}</td>
                      <td style={s.td}><Badge color={t.jenis==="pemasukan"?"green":"amber"}>{t.kategori}</Badge></td>
                      <td style={{ ...s.td, fontWeight: 800, color: t.jenis==="pemasukan"?"#16a34a":"#dc2626" }}>
                        {t.jenis==="pemasukan"?"+":"-"}{formatRp(t.jumlah)}
                      </td>
                      <td style={{ ...s.td, display: "flex", gap: 6 }}>
                        <button style={s.btnEdit} onClick={() => handleEdit(t)}>Edit</button>
                        <button style={s.btnDanger} onClick={() => handleDelete(t.id)}>Hapus</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div style={{ marginTop: 16, padding: "12px 16px", background: "#f8fafc", borderRadius: 10, display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700 }}>
              <span style={{ color: "#16a34a" }}>Pemasukan: {formatRp(filtered.filter(t=>t.jenis==="pemasukan").reduce((a,b)=>a+b.jumlah,0))}</span>
              <span style={{ color: "#dc2626" }}>Pengeluaran: {formatRp(filtered.filter(t=>t.jenis==="pengeluaran").reduce((a,b)=>a+b.jumlah,0))}</span>
            </div>
          </div>
        )}

        {tab === "tambah" && (
          <div style={{ maxWidth: 520 }}>
            <h2 style={{ margin: "0 0 20px", fontSize: 20, fontWeight: 800 }}>
              {editId ? "Edit Transaksi" : "Catat Transaksi Baru"}
            </h2>
            <div style={s.card}>
              <div style={{ ...s.formGrid, gridTemplateColumns: "1fr 1fr" }}>
                <div>
                  <label style={s.label}>Jenis</label>
                  <select style={s.select} value={form.jenis} onChange={e => {
                    const j = e.target.value;
                    setForm(f => ({ ...f, jenis: j, kategori: j === "pemasukan" ? "Penjualan" : "Bahan Baku" }));
                  }}>
                    <option value="pemasukan">💰 Pemasukan</option>
                    <option value="pengeluaran">💸 Pengeluaran / Modal</option>
                  </select>
                </div>
                <div>
                  <label style={s.label}>Tanggal</label>
                  <input type="date" style={s.input} value={form.tanggal} onChange={e => setForm(f => ({...f, tanggal: e.target.value}))} />
                </div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={s.label}>Kategori</label>
                <select style={s.select} value={form.kategori} onChange={e => setForm(f => ({...f, kategori: e.target.value}))}>
                  {(form.jenis === "pemasukan" ? KATEGORI_PEMASUKAN : KATEGORI_PENGELUARAN).map(k => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={s.label}>Keterangan</label>
                <input style={s.input} placeholder="Contoh: Penjualan gorengan pagi" value={form.keterangan}
                  onChange={e => setForm(f => ({...f, keterangan: e.target.value}))} />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={s.label}>Jumlah (Rp)</label>
                <input style={{ ...s.input, fontSize: 16, fontWeight: 700 }}
                  placeholder="0"
                  value={form.jumlah ? formatRp(parseRp(form.jumlah)).replace("Rp\u00a0","Rp ") : ""}
                  onChange={e => setForm(f => ({...f, jumlah: e.target.value.replace(/\D/g,"")}))}
                />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button style={{ ...s.btnPrimary, flex: 1, padding: "12px" }} onClick={handleSubmit}>
                  {editId ? "Simpan Perubahan" : `+ Simpan ${form.jenis === "pemasukan" ? "Pemasukan" : "Pengeluaran"}`}
                </button>
                {editId && (
                  <button style={s.btnSecondary} onClick={() => { setEditId(null); setForm({ tanggal: todayStr(), jenis: "pemasukan", kategori: "Penjualan", keterangan: "", jumlah: "" }); }}>
                    Batal
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
