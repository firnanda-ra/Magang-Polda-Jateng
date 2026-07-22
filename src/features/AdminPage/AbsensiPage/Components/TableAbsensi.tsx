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
import { ChevronRight, Loader2, Search, Eye } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const PER_PAGE = 10;

// 🔥 Sekarang tabel utama isinya REKAP per mahasiswa (1 orang = 1 baris),
// bukan lagi semua tanggal digelar jadi banyak baris. Riwayat per
// tanggalnya dipindah ke halaman detail (/admin/absensi/:id).
interface RekapItem {
  mahasiswa_id: number;
  nama: string;
  divisi: string;
  wajah_terdaftar: boolean | number;
  total_absen: number;
  total_hadir: number | string | null;
  absen_terakhir: string | null;
}

interface Props {
  startDate?: string;
  endDate?: string;
}

const TableAbsensi = ({ startDate, endDate }: Props) => {
  const navigate = useNavigate();
  const [dataRekap, setDataRekap] = useState<RekapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [resettingId, setResettingId] = useState<number | null>(null);

  const fetchRekap = async () => {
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
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }
    );

    const result = await response.json();

    if (response.ok && result.status === "success") {
      // 🔥 Kelompokkan per mahasiswa: 1 orang = 1 baris
      const map = new Map<number, RekapItem>();

      (result.data || []).forEach((row: any) => {
        const existing = map.get(row.mahasiswa_id);

        if (!existing) {
          map.set(row.mahasiswa_id, {
            mahasiswa_id: row.mahasiswa_id,
            nama: row.nama,
            divisi: row.divisi,
            wajah_terdaftar: row.wajah_terdaftar,
            total_absen: 1,
            total_hadir: row.status === "Hadir" ? 1 : 0,
            absen_terakhir: row.tanggal,
          });
        } else {
          existing.total_absen += 1;
          if (row.status === "Hadir") existing.total_hadir = Number(existing.total_hadir) + 1;
          // ambil tanggal paling baru
          if (row.tanggal > (existing.absen_terakhir || "")) existing.absen_terakhir = row.tanggal;
        }
      });

      setDataRekap(Array.from(map.values()).sort((a, b) => a.nama.localeCompare(b.nama)));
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
    fetchRekap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  const handleResetWajah = async (item: RekapItem) => {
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
        fetchRekap();
      } else {
        toast.error("Gagal mereset wajah");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setResettingId(null);
  };

  const filtered = dataRekap.filter(
    (item) =>
      item.nama?.toLowerCase().includes(search.toLowerCase()) ||
      item.divisi?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const start = (page - 1) * PER_PAGE;
  const currentData = filtered.slice(start, start + PER_PAGE);

  return (
    <div className="p-6 bg-white border rounded-xl">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h2 className="text-lg font-semibold">Rekap Absensi Per Mahasiswa</h2>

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
                <TableHead>Nama Mahasiswa</TableHead>
                <TableHead>Divisi</TableHead>
                <TableHead>Total Hadir</TableHead>
                <TableHead>Absen Terakhir</TableHead>
                <TableHead>Wajah</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {currentData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-gray-500">
                    Belum ada data mahasiswa magang.
                  </TableCell>
                </TableRow>
              ) : (
                currentData.map((item) => (
                  <TableRow key={item.mahasiswa_id}>
                    <TableCell className="font-medium">{item.nama || "-"}</TableCell>
                    <TableCell>{item.divisi || "-"}</TableCell>

                    <TableCell>
                      <span className="text-xs font-medium px-2 py-1 rounded bg-green-100 text-green-700">
                        {Number(item.total_hadir || 0)} hari
                      </span>
                    </TableCell>

                    <TableCell>{item.absen_terakhir || "Belum pernah absen"}</TableCell>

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
                      <Button
                        size="sm"
                        className="gap-1 bg-abu hover:bg-abu/90"
                        onClick={() => navigate(`/admin/absensi/${item.mahasiswa_id}`)}
                      >
                        <Eye size={14} />
                        Detail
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
                    </TableCell>
                  </TableRow>
                ))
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
