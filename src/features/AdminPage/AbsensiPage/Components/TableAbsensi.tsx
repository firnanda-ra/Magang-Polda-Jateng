import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronRight, Loader2, Search, Pencil, Trash2, Check, X } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

const PER_PAGE = 10;

interface AbsensiItem {
  id: number;
  tanggal: string;
  nama: string;
  divisi: string;
  jam_masuk: string | null;
  jam_pulang: string | null;
  status: string;
  mahasiswa_id: number;
  wajah_terdaftar: boolean | number;
}

interface Props {
  startDate?: string;
  endDate?: string;
}

const TableAbsensi = ({ startDate, endDate }: Props) => {
  const [dataAbsen, setDataAbsen] = useState<AbsensiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [resettingId, setResettingId] = useState<number | null>(null);

  // 🔥 State buat mode edit inline per baris (jam masuk / jam pulang)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editJamMasuk, setEditJamMasuk] = useState("");
  const [editJamPulang, setEditJamPulang] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchRiwayatAbsen = async () => {
    setLoading(true);
    const token = localStorage.getItem("auth_token");

    const params = new URLSearchParams();
    if (startDate && endDate) {
      params.append("start_date", startDate);
      params.append("end_date", endDate);
    }

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/admin/absensi?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      const result = await response.json();

      if (response.ok && result.status === "success") {
        setDataAbsen(result.data || []);
      } else {
        console.error("Gagal mengambil data:", result.message);
      }
    } catch (error) {
      console.error("Error koneksi:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiwayatAbsen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  const handleResetWajah = async (item: AbsensiItem) => {
    if (!confirm(`Reset wajah ${item.nama}? Peserta ini harus daftar ulang wajahnya sebelum bisa absen lagi.`)) {
      return;
    }

    setResettingId(item.mahasiswa_id);
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(
        `http://127.0.0.1:8000/api/admin/mahasiswa/${item.mahasiswa_id}/reset-wajah`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      const result = await res.json();

      if (res.ok) {
        toast.success(result.message || "Wajah berhasil direset");
        fetchRiwayatAbsen();
      } else {
        toast.error("Gagal mereset wajah");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setResettingId(null);
  };

  // 🔥 Buka mode edit inline buat baris ini, isi awalnya sesuai data yang ada
  const mulaiEdit = (item: AbsensiItem) => {
    setEditingId(item.id);
    setEditJamMasuk(item.jam_masuk || "");
    setEditJamPulang(item.jam_pulang || "");
  };

  const batalEdit = () => {
    setEditingId(null);
    setEditJamMasuk("");
    setEditJamPulang("");
  };

  const simpanEdit = async (id: number) => {
    setSaving(true);
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/absensi/${id}`, {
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
        fetchRiwayatAbsen();
      } else {
        toast.error("Gagal memperbarui data presensi");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setSaving(false);
  };

  const hapusAbsen = async (item: AbsensiItem) => {
    if (!confirm(`Hapus data presensi ${item.nama} tanggal ${item.tanggal}? Peserta bisa absen ulang setelah ini.`)) {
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
        fetchRiwayatAbsen();
      } else {
        toast.error("Gagal menghapus data presensi");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setDeletingId(null);
  };

  const filtered = dataAbsen.filter(
    (item) =>
      item.nama?.toLowerCase().includes(search.toLowerCase()) ||
      item.divisi?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const start = (page - 1) * PER_PAGE;
  const currentData = filtered.slice(start, start + PER_PAGE);

  const statusBadge = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "hadir") return "bg-green-100 text-green-700";
    if (s === "izin" || s === "sakit") return "bg-yellow-100 text-yellow-700";
    if (s === "alpha" || s === "tidak hadir") return "bg-red-100 text-red-700";
    return "bg-gray-100 text-gray-600";
  };

  return (
    <div className="p-6 bg-white border rounded-xl">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h2 className="text-lg font-semibold">Data Absensi Semua Mahasiswa</h2>

        <div className="relative w-full max-w-xs">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama / divisi..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-8 h-8 animate-spin text-abu" />
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>Nama Mahasiswa</TableHead>
                <TableHead>Divisi</TableHead>
                <TableHead>Jam Masuk</TableHead>
                <TableHead>Jam Pulang</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Wajah</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {currentData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-6 text-gray-500">
                    Belum ada data absensi.
                  </TableCell>
                </TableRow>
              ) : (
                currentData.map((item) => {
                  const isEditing = editingId === item.id;

                  return (
                    <TableRow key={item.id}>
                      <TableCell>{item.tanggal || "-"}</TableCell>
                      <TableCell>{item.nama || "-"}</TableCell>
                      <TableCell>{item.divisi || "-"}</TableCell>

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

                      <TableCell>
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded ${
                            item.wajah_terdaftar
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {item.wajah_terdaftar ? "Terdaftar" : "Belum"}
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
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-200 hover:bg-red-50"
                              disabled={resettingId === item.mahasiswa_id}
                              onClick={() => handleResetWajah(item)}
                            >
                              {resettingId === item.mahasiswa_id ? "..." : "Reset Wajah"}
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

          {totalPages > 1 && (
            <div className="flex justify-center mt-6">
              <Pagination>
                <PaginationContent>
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <PaginationItem key={i}>
                      <PaginationLink isActive={page === i + 1} onClick={() => setPage(i + 1)}>
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationLink onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
                      <ChevronRight size={16} />
                    </PaginationLink>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TableAbsensi;
