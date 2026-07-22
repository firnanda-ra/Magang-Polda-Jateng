import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Download,
  Calendar,
  ArrowLeft,
  Loader2,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// 🔥 Halaman ini dulunya masih dummy. Sekarang jadi tempat riwayat absen
// PER ORANG beneran -- 1 baris = 1 tanggal, khusus mahasiswa yang dipilih
// dari tabel rekap. Edit jam & hapus presensi juga pindah ke sini.

interface RiwayatItem {
  id: number;
  tanggal: string;
  jam_masuk: string | null;
  jam_pulang: string | null;
  status: string;
}

interface MahasiswaInfo {
  id: number;
  nama: string;
  divisi: string;
  wajah_terdaftar: boolean | number;
}

const DetailAbsensi = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [mahasiswa, setMahasiswa] = useState<MahasiswaInfo | null>(null);
  const [riwayat, setRiwayat] = useState<RiwayatItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter tanggal
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Edit inline per baris (jam masuk / jam pulang)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editJamMasuk, setEditJamMasuk] = useState("");
  const [editJamPulang, setEditJamPulang] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchRiwayat = async (start?: string, end?: string) => {
  setLoading(true);
  const token = localStorage.getItem("auth_token");

  const params = new URLSearchParams();
  if (start && end) {
    params.append("start_date", start);
    params.append("end_date", end);
  }

  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/admin/absensi?${params.toString()}`,
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }
    );

    const result = await res.json();

    if (res.ok && result.status === "success") {
      // 🔥 Saring cuma punya mahasiswa yang dibuka
      const milikDia = (result.data || []).filter(
        (row: any) => String(row.mahasiswa_id) === String(id)
      );

      if (milikDia.length > 0) {
        setMahasiswa({
          id: milikDia[0].mahasiswa_id,
          nama: milikDia[0].nama,
          divisi: milikDia[0].divisi,
          wajah_terdaftar: milikDia[0].wajah_terdaftar,
        });
      }

      setRiwayat(
        milikDia.map((row: any) => ({
          id: row.id,
          tanggal: row.tanggal,
          jam_masuk: row.jam_masuk,
          jam_pulang: row.jam_pulang,
          status: row.status,
        }))
      );
    } else {
      toast.error(result.message || "Gagal mengambil riwayat absensi");
    }
  } catch {
    toast.error("Terjadi kesalahan koneksi");
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchRiwayat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleApplyDate = () => {
    setShowDatePicker(false);
    fetchRiwayat(startDate, endDate);
  };

  const handleResetDate = () => {
    setStartDate("");
    setEndDate("");
    setShowDatePicker(false);
    fetchRiwayat();
  };

  const mulaiEdit = (item: RiwayatItem) => {
    setEditingId(item.id);
    setEditJamMasuk(item.jam_masuk || "");
    setEditJamPulang(item.jam_pulang || "");
  };

  const batalEdit = () => {
    setEditingId(null);
    setEditJamMasuk("");
    setEditJamPulang("");
  };

  const simpanEdit = async (absenId: number) => {
    setSaving(true);
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/absensi/${absenId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jam_masuk: editJamMasuk || null,
          jam_pulang: editJamPulang || null,
        }),
      });

      if (res.ok) {
        toast.success("Data presensi berhasil diperbarui");
        setEditingId(null);
        fetchRiwayat(startDate, endDate);
      } else {
        toast.error("Gagal memperbarui data presensi");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setSaving(false);
  };

  const hapusAbsen = async (item: RiwayatItem) => {
    if (!confirm(`Hapus data presensi tanggal ${item.tanggal}? Peserta bisa absen ulang setelah ini.`)) {
      return;
    }

    setDeletingId(item.id);
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/absensi/${item.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (res.ok) {
        toast.success("Data presensi berhasil dihapus");
        fetchRiwayat(startDate, endDate);
      } else {
        toast.error("Gagal menghapus data presensi");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setDeletingId(null);
  };

  // Download PDF riwayat khusus mahasiswa ini
  const handleDownloadPDF = () => {
    if (!mahasiswa) return;

    const doc = new jsPDF();
    let y = 20;

    doc.setFontSize(16);
    doc.text("Riwayat Absensi Magang Polda Jateng", 14, y);
    y += 8;

    doc.setFontSize(10);
    doc.text(`Nama: ${mahasiswa.nama}  |  Divisi: ${mahasiswa.divisi || "-"}`, 14, y);
    y += 6;

    if (startDate && endDate) {
      doc.text(`Periode: ${startDate} s/d ${endDate}`, 14, y);
      y += 6;
    }

    doc.text(`Dicetak: ${new Date().toLocaleDateString("id-ID")}`, 14, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [["No", "Tanggal", "Jam Masuk", "Jam Pulang", "Status"]],
      body: riwayat.map((item, i) => [
        i + 1,
        item.tanggal ?? "-",
        item.jam_masuk ?? "-",
        item.jam_pulang ?? "-",
        item.status ?? "-",
      ]),
      theme: "striped",
    });

    doc.save(`riwayat-absensi-${mahasiswa.nama.replace(/\s+/g, "-").toLowerCase()}.pdf`);
  };

  const statusBadge = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "hadir") return "bg-green-100 text-green-700";
    if (s === "izin" || s === "sakit") return "bg-yellow-100 text-yellow-700";
    if (s === "alpha" || s === "tidak hadir") return "bg-red-100 text-red-700";
    return "bg-gray-100 text-gray-600";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button size="sm" variant="outline" className="gap-2" onClick={() => navigate("/admin/absensi")}>
          <ArrowLeft size={14} />
          Kembali
        </Button>
        <h1 className="text-3xl font-bold">Riwayat Absensi</h1>
      </div>

      <div className="flex gap-2 items-start flex-wrap">
        <Button size="sm" className="gap-2 bg-abu hover:bg-abu/90" onClick={handleDownloadPDF}>
          <Download size={14} />
          Download
        </Button>

        <div className="flex flex-col gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => setShowDatePicker(!showDatePicker)}
          >
            <Calendar size={14} />
            {startDate && endDate ? `${startDate} s/d ${endDate}` : "Pilih Tgl"}
          </Button>

          {showDatePicker && (
            <div className="flex items-center gap-2 p-3 border rounded-xl bg-white shadow-md">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />
              <span className="text-sm text-gray-500">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />
              <Button size="sm" onClick={handleApplyDate} disabled={!startDate || !endDate}>
                Terapkan
              </Button>
              <Button size="sm" variant="ghost" onClick={handleResetDate}>
                <X size={14} />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Info mahasiswa */}
      <Card>
        <CardContent className="p-4">
          {loading && !mahasiswa ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin text-abu" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Nama</span>
                <p className="text-sm font-semibold">{mahasiswa?.nama || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Divisi</span>
                <p className="text-sm font-semibold">{mahasiswa?.divisi || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Total Kehadiran</span>
                <p className="text-sm font-semibold">{riwayat.length} hari</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabel riwayat per tanggal */}
      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="flex justify-center p-10">
              <Loader2 className="w-8 h-8 animate-spin text-abu" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">No</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Jam Masuk</TableHead>
                  <TableHead>Jam Pulang</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {riwayat.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-6 text-gray-500">
                      Belum ada riwayat absensi.
                    </TableCell>
                  </TableRow>
                ) : (
                  riwayat.map((item, index) => {
                    const isEditing = editingId === item.id;

                    return (
                      <TableRow key={item.id}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>{item.tanggal || "-"}</TableCell>

                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="time"
                              step="1"
                              className="w-28 h-8 text-xs"
                              value={editJamMasuk}
                              onChange={(e) => setEditJamMasuk(e.target.value)}
                            />
                          ) : (
                            item.jam_masuk || "-"
                          )}
                        </TableCell>

                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="time"
                              step="1"
                              className="w-28 h-8 text-xs"
                              value={editJamPulang}
                              onChange={(e) => setEditJamPulang(e.target.value)}
                            />
                          ) : (
                            item.jam_pulang || "-"
                          )}
                        </TableCell>

                        <TableCell>
                          <span className={`text-xs font-medium px-2 py-1 rounded ${statusBadge(item.status)}`}>
                            {item.status || "Hadir"}
                          </span>
                        </TableCell>

                        <TableCell className="text-right space-x-1 whitespace-nowrap">
                          {isEditing ? (
                            <>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white"
                                disabled={saving}
                                onClick={() => simpanEdit(item.id)}
                              >
                                <Check size={14} />
                              </Button>
                              <Button size="sm" variant="outline" disabled={saving} onClick={batalEdit}>
                                <X size={14} />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button size="sm" variant="outline" onClick={() => mulaiEdit(item)}>
                                <Pencil size={14} />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                disabled={deletingId === item.id}
                                onClick={() => hapusAbsen(item)}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DetailAbsensi;
