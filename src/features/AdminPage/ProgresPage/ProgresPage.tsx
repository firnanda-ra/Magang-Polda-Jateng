import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2 } from "lucide-react";

type ProgresItem = {
  id: number;
  nama: string;
  divisi: string;
  kegiatan: string;
  dokumentasi: string | null;
  status: string;
  created_at: string;
};

const ProgresPage = () => {
  const [data, setData] = useState<ProgresItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchData = async () => {
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch("http://127.0.0.1:8000/api/admin/progres", {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setData(result.data);
      }
    } catch (error) {
      console.error("Gagal mengambil data progres:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUbahStatus = async (id: number, status: string) => {
    setUpdatingId(id);
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/progres/${id}/status`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        toast.success("Status berhasil diperbarui");
        setData((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
      } else {
        toast.error("Gagal memperbarui status");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setUpdatingId(null);
  };

  // 🔥 Hapus laporan progres -- dipakai kalau ada laporan yang keliru,
  // spam/duplikat, atau buat kebutuhan testing.
  const handleHapus = async (item: ProgresItem) => {
    if (!confirm(`Hapus laporan progres "${item.kegiatan}" dari ${item.nama}?`)) {
      return;
    }

    setDeletingId(item.id);
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/admin/progres/${item.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });

      if (res.ok) {
        toast.success("Laporan progres berhasil dihapus");
        setData((prev) => prev.filter((p) => p.id !== item.id));
      } else {
        toast.error("Gagal menghapus laporan progres");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi");
    }

    setDeletingId(null);
  };

  const badgeClass = (status: string) => {
    if (status === "Done") return "bg-green-100 text-green-700";
    if (status === "On Progress") return "bg-blue-100 text-blue-700";
    if (status === "Ditolak") return "bg-red-100 text-red-700";
    return "bg-yellow-100 text-yellow-700";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Progres Magang</h1>
        <p className="text-sm text-gray-500">
          Tinjau laporan harian yang dikirim mahasiswa, lalu ubah status jadi
          "On Progress", "Done", atau "Ditolak" sesuai penilaian kamu.
        </p>
      </div>

      <div className="p-6 bg-white border rounded-xl">
        {loading ? (
          <div className="flex justify-center p-10">
            <Loader2 className="w-6 h-6 animate-spin text-abu" />
          </div>
        ) : data.length === 0 ? (
          <p className="text-sm text-center text-gray-400 py-10">
            Belum ada laporan progres yang masuk.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Divisi</TableHead>
                <TableHead>Kegiatan</TableHead>
                <TableHead>Berkas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.nama}</TableCell>
                  <TableCell>{item.divisi}</TableCell>
                  <TableCell className="max-w-xs truncate">{item.kegiatan}</TableCell>
                  <TableCell>
                    {item.dokumentasi ? (
                      <a
                        href={`http://127.0.0.1:8000/storage/progres/${item.dokumentasi}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline text-sm"
                      >
                        Lihat
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 italic">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge className={badgeClass(item.status)}>{item.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2 whitespace-nowrap">
                    <select
                      className="text-xs border rounded px-2 py-1"
                      value={item.status}
                      disabled={updatingId === item.id}
                      onChange={(e) => handleUbahStatus(item.id, e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="On Progress">On Progress</option>
                      <option value="Done">Done</option>
                      <option value="Ditolak">Ditolak</option>
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                      disabled={deletingId === item.id}
                      onClick={() => handleHapus(item)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default ProgresPage;
