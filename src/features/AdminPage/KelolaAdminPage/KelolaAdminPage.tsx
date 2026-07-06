import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UserPlus, Trash2, Eye, EyeOff } from "lucide-react";

interface AdminUser {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

const currentAdminId = () => {
  const id = localStorage.getItem("user_id");
  return id ? Number(id) : null;
};

const KelolaAdminPage = () => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const fetchAdmins = async () => {
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch("http://127.0.0.1:8000/api/admin/admin-users", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      const result = await res.json();

      if (res.ok && result.status === "success") {
        setAdmins(result.data);
      }
    } catch {
      toast.error("Gagal mengambil daftar admin");
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name || !form.email || !form.password) {
      toast.error("Semua kolom wajib diisi");
      return;
    }

    if (form.password.length < 6) {
      toast.error("Password minimal 6 karakter");
      return;
    }

    const token = localStorage.getItem("auth_token");
    setSubmitting(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/admin/admin-users", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await res.json();

      if (!res.ok) {
        const pesan =
          result.errors
            ? Object.values(result.errors).flat().join(", ")
            : result.message || "Gagal membuat akun admin";
        throw new Error(pesan);
      }

      toast.success("Akun admin baru berhasil dibuat");
      setForm({ name: "", email: "", password: "" });
      fetchAdmins();
    } catch (err: any) {
      toast.error(err.message);
    }

    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(
        `http://127.0.0.1:8000/api/admin/admin-users/${deleteId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      const result = await res.json();

      if (!res.ok) throw new Error(result.message);

      toast.success("Akun admin berhasil dihapus");
      fetchAdmins();
    } catch (err: any) {
      toast.error(err.message);
    }

    setDeleteId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Kelola Admin</h1>
        <p className="text-sm text-gray-500">
          Tambah akun admin baru di sini — tidak perlu input manual ke database.
        </p>
      </div>

      {/* FORM TAMBAH ADMIN */}
      <form
        onSubmit={handleSubmit}
        className="p-6 bg-white border rounded-xl space-y-4"
      >
        <h2 className="font-semibold flex items-center gap-2">
          <UserPlus size={18} />
          Tambah Admin Baru
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            placeholder="Nama"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          />
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Password (min. 6 karakter)"
              className="pr-10"
              value={form.password}
              onChange={(e) =>
                setForm((p) => ({ ...p, password: e.target.value }))
              }
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute -translate-y-1/2 right-3 top-1/2 text-gray-400 hover:text-gray-600"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <Button type="submit" disabled={submitting}>
          {submitting ? "Menyimpan..." : "Buat Akun Admin"}
        </Button>
      </form>

      {/* DAFTAR ADMIN */}
      <div className="p-6 bg-white border rounded-xl">
        <h2 className="font-semibold mb-4">Daftar Admin Aktif</h2>

        {loading ? (
          <p className="text-sm text-gray-500">Memuat data...</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => (
                <TableRow key={admin.id}>
                  <TableCell>
                    {admin.name}
                    {admin.id === currentAdminId() && (
                      <span className="ml-2 text-xs text-gray-400">
                        (Anda)
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{admin.email}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={admin.id === currentAdminId()}
                      onClick={() => setDeleteId(admin.id)}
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

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus akun admin ini?</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600" onClick={handleDelete}>
              Hapus
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default KelolaAdminPage;
