import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Clock, Save, RotateCcw, Loader2 } from "lucide-react";

interface JadwalAbsensi {
  jam_masuk_mulai: string;
  jam_masuk_selesai: string;
  jam_pulang_mulai: string;
  jam_pulang_selesai: string;
}

const JADWAL_KOSONG: JadwalAbsensi = {
  jam_masuk_mulai: "",
  jam_masuk_selesai: "",
  jam_pulang_mulai: "",
  jam_pulang_selesai: "",
};

const API = "http://127.0.0.1:8000/api/admin/pengaturan-absensi";

const PengaturanAbsensiPage = () => {
  const [form, setForm] = useState<JadwalAbsensi>(JADWAL_KOSONG);
  const [awal, setAwal] = useState<JadwalAbsensi>(JADWAL_KOSONG);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const token = () => localStorage.getItem("auth_token");

  const fetchJadwal = async () => {
    try {
      const res = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token()}`,
          Accept: "application/json",
        },
      });

      const result = await res.json();

      if (res.ok && result.status === "success") {
        setForm(result.data);
        setAwal(result.data);
      } else {
        toast.error("Gagal memuat pengaturan jam absensi");
      }
    } catch {
      toast.error("Tidak bisa terhubung ke server");
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchJadwal();
  }, []);

  const ubah = (field: keyof JadwalAbsensi, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // Validasi ringan di sisi browser supaya admin dapat peringatan
  // sebelum request dikirim. Validasi sebenarnya tetap ada di Laravel,
  // ini cuma untuk kenyamanan.
  const validasi = (): string | null => {
    if (
      !form.jam_masuk_mulai ||
      !form.jam_masuk_selesai ||
      !form.jam_pulang_mulai ||
      !form.jam_pulang_selesai
    ) {
      return "Semua kolom jam wajib diisi";
    }

    if (form.jam_masuk_mulai >= form.jam_masuk_selesai) {
      return "Jam selesai absen masuk harus lebih besar daripada jam mulai";
    }

    if (form.jam_pulang_mulai >= form.jam_pulang_selesai) {
      return "Jam selesai absen pulang harus lebih besar daripada jam mulai";
    }

    if (form.jam_masuk_selesai > form.jam_pulang_mulai) {
      return "Jadwal absen pulang tidak boleh bertabrakan dengan jadwal absen masuk";
    }

    return null;
  };

  const handleSimpan = async () => {
    const pesanError = validasi();

    if (pesanError) {
      toast.error(pesanError);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(API, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify(form),
      });

      const result = await res.json();

      if (res.ok && result.status === "success") {
        toast.success(result.message || "Pengaturan berhasil disimpan");
        setAwal(result.data);
        setForm(result.data);
      } else {
        // Laravel mengirim error validasi di result.errors
        const pesan =
          result.errors
            ? (Object.values(result.errors)[0] as string[])[0]
            : result.message || "Gagal menyimpan pengaturan";
        toast.error(pesan);
      }
    } catch {
      toast.error("Tidak bisa terhubung ke server");
    }

    setSubmitting(false);
  };

  const handleReset = async () => {
    setSubmitting(true);

    try {
      const res = await fetch(`${API}/reset`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token()}`,
        },
      });

      const result = await res.json();

      if (res.ok && result.status === "success") {
        toast.success(result.message);
        await fetchJadwal();
      } else {
        toast.error(result.message || "Gagal mengembalikan pengaturan");
      }
    } catch {
      toast.error("Tidak bisa terhubung ke server");
    }

    setSubmitting(false);
  };

  const adaPerubahan = JSON.stringify(form) !== JSON.stringify(awal);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-slate-400" size={28} />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-xl font-semibold text-slate-800">
          <Clock size={22} />
          Pengaturan Jam Absensi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atur rentang waktu absen masuk dan pulang. Perubahan langsung
          berlaku untuk seluruh peserta magang.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Absen Masuk */}
        <div className="p-5 bg-white border rounded-lg">
          <h2 className="mb-4 font-semibold text-slate-700">Absen Masuk</h2>

          <div className="space-y-4">
            <div>
              <label className="block mb-1 text-sm text-slate-600">
                Mulai pukul
              </label>
              <Input
                type="time"
                value={form.jam_masuk_mulai}
                onChange={(e) => ubah("jam_masuk_mulai", e.target.value)}
              />
            </div>

            <div>
              <label className="block mb-1 text-sm text-slate-600">
                Sampai pukul
              </label>
              <Input
                type="time"
                value={form.jam_masuk_selesai}
                onChange={(e) => ubah("jam_masuk_selesai", e.target.value)}
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Di luar rentang ini mahasiswa tidak bisa absen masuk.
          </p>
        </div>

        {/* Absen Pulang */}
        <div className="p-5 bg-white border rounded-lg">
          <h2 className="mb-4 font-semibold text-slate-700">Absen Pulang</h2>

          <div className="space-y-4">
            <div>
              <label className="block mb-1 text-sm text-slate-600">
                Mulai pukul
              </label>
              <Input
                type="time"
                value={form.jam_pulang_mulai}
                onChange={(e) => ubah("jam_pulang_mulai", e.target.value)}
              />
            </div>

            <div>
              <label className="block mb-1 text-sm text-slate-600">
                Sampai pukul
              </label>
              <Input
                type="time"
                value={form.jam_pulang_selesai}
                onChange={(e) => ubah("jam_pulang_selesai", e.target.value)}
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Absen pulang hanya bisa setelah mahasiswa absen masuk.
          </p>
        </div>
      </div>

      <div className="p-4 mt-5 border rounded-lg bg-slate-50">
        <p className="text-sm text-slate-600">
          Jadwal yang sedang berlaku: masuk{" "}
          <span className="font-medium text-slate-800">
            {awal.jam_masuk_mulai} - {awal.jam_masuk_selesai}
          </span>
          , pulang{" "}
          <span className="font-medium text-slate-800">
            {awal.jam_pulang_mulai} - {awal.jam_pulang_selesai}
          </span>{" "}
          WIB
        </p>
      </div>

      <div className="flex gap-3 mt-6">
        <Button onClick={handleSimpan} disabled={submitting || !adaPerubahan}>
          {submitting ? (
            <Loader2 className="mr-2 animate-spin" size={16} />
          ) : (
            <Save className="mr-2" size={16} />
          )}
          Simpan Perubahan
        </Button>

        <Button variant="outline" onClick={handleReset} disabled={submitting}>
          <RotateCcw className="mr-2" size={16} />
          Kembalikan ke Bawaan
        </Button>
      </div>
    </div>
  );
};

export default PengaturanAbsensiPage;
