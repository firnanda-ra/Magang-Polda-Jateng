import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

const Tugas = () => {
  const [divisi, setDivisi] = useState<string | null>(null);
  const [tugasTersimpan, setTugasTersimpan] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);

  const fetchStatus = async () => {
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch("http://127.0.0.1:8000/api/tugas-akhir/saya", {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const result = await res.json();

      if (res.ok && result.status === "success") {
        setDivisi(result.divisi);
        setTugasTersimpan(result.tugas);
      }
    } catch (error) {
      console.error("Gagal mengambil status tugas akhir:", error);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleUpload = async () => {
    if (!file) {
      setPesan("❌ Pilih file dulu sebelum upload.");
      return;
    }

    setUploading(true);
    setPesan(null);

    const token = localStorage.getItem("auth_token");
    const formData = new FormData();
    formData.append("file_tugas", file);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/tugas-akhir", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        body: formData,
      });

      const result = await res.json();

      if (res.ok && result.status === "success") {
        setPesan("✅ Tugas akhir berhasil diupload.");
        setFile(null);
        fetchStatus();
      } else {
        const detail = result.errors
          ? Object.values(result.errors).flat().join(", ")
          : result.message;
        setPesan(`❌ ${detail || "Gagal upload"}`);
      }
    } catch (error) {
      console.error(error);
      setPesan("⚠️ Terjadi kesalahan koneksi ke server.");
    }

    setUploading(false);
  };

  if (loading) {
    return <div className="p-6 text-sm text-gray-500">Memuat...</div>;
  }

  return (
    <div className="p-6">
      <div className="p-6 bg-white border rounded-lg">
        <div className="flex justify-center mb-6">
          <div className="px-6 py-2 text-sm font-semibold text-white rounded-md bg-abu">
            TUGAS AKHIR
          </div>
        </div>

        {tugasTersimpan && (
          <div className="flex items-start gap-3 p-4 mb-6 border border-green-200 rounded-lg bg-green-50">
            <CheckCircle2 className="w-5 h-5 mt-0.5 text-green-600 shrink-0" />
            <div className="text-sm text-green-800">
              <p className="font-semibold">Tugas akhir sudah pernah diupload.</p>
              <p className="text-green-700">
                File:{" "}
                <a
                  href={`http://127.0.0.1:8000/storage/${tugasTersimpan.file_tugas}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-medium"
                >
                  Lihat file yang sudah diupload
                </a>
                {tugasTersimpan.created_at && (
                  <> — {new Date(tugasTersimpan.created_at).toLocaleString("id-ID")}</>
                )}
              </p>
              <p className="text-green-700 mt-1">
                Upload file baru di bawah ini kalau mau menggantinya.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 mb-10 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Divisi</label>

            <div className="flex items-center h-10 px-3 text-sm bg-gray-100 border rounded-md text-gray-700">
              {divisi || "Data divisi tidak ditemukan"}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">
              File Tugas Akhir (PDF/DOC/Gambar/ZIP) <span className="text-red-500">*</span>
            </label>

            <div className="p-2 border rounded-md">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.zip,.rar,.jpg,.jpeg,.png"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm bg-transparent border-none file:text-sm"
              />
            </div>
          </div>
        </div>

        {pesan && <p className="mb-4 text-sm text-center">{pesan}</p>}

        <div className="flex justify-end">
          <Button
            className="bg-slate-600 hover:bg-slate-700"
            onClick={handleUpload}
            disabled={uploading || !divisi}
          >
            {uploading ? "Mengupload..." : "Upload"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Tugas;
