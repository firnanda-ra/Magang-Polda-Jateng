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
import { ChevronRight, Loader2, Search } from "lucide-react";
import { useState, useEffect } from "react";

const PER_PAGE = 10;

interface AbsensiItem {
  id: number;
  tanggal: string;
  nama: string;
  divisi: string;
  jam_masuk: string | null;
  jam_pulang: string | null;
  status: string;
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

  // MENGAMBIL DATA ASLI SEMUA MAHASISWA DARI BACKEND LARAVEL
  useEffect(() => {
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

    fetchRiwayatAbsen();
  }, [startDate, endDate]);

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
              </TableRow>
            </TableHeader>

            <TableBody>
              {currentData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-gray-500">
                    Belum ada data absensi.
                  </TableCell>
                </TableRow>
              ) : (
                currentData.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.tanggal || "-"}</TableCell>
                    <TableCell>{item.nama || "-"}</TableCell>
                    <TableCell>{item.divisi || "-"}</TableCell>
                    <TableCell>{item.jam_masuk || "-"}</TableCell>
                    <TableCell>{item.jam_pulang || "-"}</TableCell>
                    <TableCell>
                      <span className={`text-xs font-medium px-2 py-1 rounded ${statusBadge(item.status)}`}>
                        {item.status || "Hadir"}
                      </span>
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