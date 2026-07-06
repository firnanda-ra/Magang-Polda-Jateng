import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { UserPlus, Trash2 } from "lucide-react";

interface DataMagangTabProps {
  onSubmit?: (data: any) => void;
  onBack?: () => void;
  nextLabel?: string;
  initialData?: any;
  cv: File | null;
  setCv: (f: File | null) => void;
  suratPengantar: File | null;
  setSuratPengantar: (f: File | null) => void;
  proposal: File | null;
  setProposal: (f: File | null) => void;
  anggota: Anggota[];
  setAnggota: (value: Anggota[] | ((prev: Anggota[]) => Anggota[])) => void;
}

interface Divisi {
  id: number;
  nama_divisi: string;
  kuota_total: number;
  sisa_kuota: number;
  kebutuhan_skill: string;
}

interface Anggota {
  nama: string;
  email: string;
  nim: string;
  tgl_lahir: string;
  universitas: string;
  jurusan: string;

  cv?: File | null;
  surat_pengantar?: File | null;
  proposal?: File | null;
}

const DataMagangTab = ({
  onSubmit,
  onBack,
  nextLabel = "KIRIM PENDAFTARAN",
  initialData,
  cv,
  setCv,
  suratPengantar,
  setSuratPengantar,
  proposal,
  setProposal,
  anggota,
  setAnggota,
}: DataMagangTabProps) => {
  // 🔥 Kalau initialData ada (user balik lagi dari tab lain), pakai itu buat
  // ngisi ulang form -- soalnya komponen ini di-unmount total pas pindah tab,
  // jadi tanpa ini semua yang udah diisi bakal ke-reset kosong lagi.
  // Catatan: khusus file (cv/surat/proposal) TETAP gak bisa dipulihkan
  // otomatis -- itu batasan keamanan browser, file input gak bisa diisi
  // ulang lewat kode. User perlu pilih ulang filenya kalau sempat gonta-ganti tab.
  const [formData, setFormData] = useState({
    tgl_mulai: initialData?.tgl_mulai || "",
    tgl_selesai: initialData?.tgl_selesai || "",
    divisi: initialData?.divisi || "",
    rekomendasi: initialData?.rekomendasi || "",
    tipe: initialData?.tipe || "individu",
  });

  const [divisiOptions, setDivisiOptions] = useState<Divisi[]>([]);
  const [selectedKuota, setSelectedKuota] = useState<number | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(false);


  useEffect(() => {
    const fetchDivisi = async () => {
      try {
        const token = localStorage.getItem("auth_token");

        const response = await fetch("http://127.0.0.1:8000/api/kuota-magang", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        const result = await response.json();

        if (result.status === "success") {
          setDivisiOptions(result.data);
        }
      } catch (error) {
        console.error("Error fetch divisi:", error);
      }
    };

    fetchDivisi();
  }, []);

  useEffect(() => {
    if (!formData.tgl_mulai || !formData.tgl_selesai) {
      setIsValid(false);
      return;
    }

    const start = new Date(formData.tgl_mulai);
    const end = new Date(formData.tgl_selesai);

    const diffDays = (end.getTime() - start.getTime()) / (1000 * 3600 * 24);

    if (diffDays < 0) {
      setErrorMsg("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      setIsValid(false);
      return;
    }

    if (diffDays < 30) {
      setErrorMsg("Durasi minimal magang adalah 1 bulan (30 hari).");
      setIsValid(false);
      return;
    }

    setErrorMsg(null);

    if (!formData.divisi) {
      setIsValid(false);
      return;
    }

    if (!cv || !suratPengantar || !proposal) {
      setIsValid(false);
      return;
    }

    if (formData.tipe === "kelompok") {
      const anggotaValid = anggota.every(
        (a) =>
          a.nama &&
          a.email &&
          a.nim &&
          a.tgl_lahir &&
          a.universitas &&
          a.jurusan &&
          a.cv &&
          a.surat_pengantar &&
          a.proposal,
      );

      setIsValid(anggotaValid);
    } else {
      setIsValid(true);
    }
  }, [formData, anggota, cv, suratPengantar, proposal]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (name === "divisi") {
      const selected = divisiOptions.find((d) => d.nama_divisi === value);

      setSelectedKuota(selected?.sisa_kuota || 0);
    }
  };

  const handleAnggotaChange = (
    index: number,
    field: keyof Anggota,
    value: any,
  ) => {
    setAnggota((prev) =>
      prev.map((a, i) => (i === index ? { ...a, [field]: value } : a)),
    );
  };

  const handleTambahAnggota = () => {
    setAnggota((prev) => [
      ...prev,
      {
        nama: "",
        email: "",
        nim: "",
        tgl_lahir: "",
        universitas: "",
        jurusan: "",
        cv: null,
        surat_pengantar: null,
        proposal: null,
      },
    ]);
  };

  const handleHapusAnggota = (index: number) => {
    setAnggota((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    const payload = {
      ...formData,
      cv,
      surat_pengantar: suratPengantar,
      proposal,
      anggota: formData.tipe === "kelompok" ? anggota : [],
    };

    onSubmit?.(payload);
  };

  return (
    <div className="flex flex-col gap-6 py-4 pl-2">
      {/* TIPE PENDAFTARAN */}

      <div className="space-y-2">
        <label className="text-sm font-medium">Tipe Pendaftaran</label>

        <div className="flex gap-4">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="tipe"
              value="individu"
              checked={formData.tipe === "individu"}
              onChange={handleInputChange}
            />
            Individu
          </label>

          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="tipe"
              value="kelompok"
              checked={formData.tipe === "kelompok"}
              onChange={handleInputChange}
            />
            Kelompok
          </label>
        </div>
      </div>

      {/* DATA MAGANG */}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-sm font-medium">Divisi Tujuan</label>

          <select
            name="divisi"
            value={formData.divisi}
            onChange={handleInputChange}
            className="h-10 border rounded-md px-3"
          >
            <option value="">-- Pilih Divisi --</option>

            {divisiOptions.map((div) => (
              <option
                key={div.id}
                value={div.nama_divisi}
                disabled={div.sisa_kuota <= 0}
              >
                {div.nama_divisi}{" "}
                {div.sisa_kuota <= 0
                  ? "(Kuota Penuh)"
                  : `(Sisa ${div.sisa_kuota})`}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            Surat Rekomendasi Kampus
          </label>

          <Input
            name="rekomendasi"
            placeholder="Nama dosen / instansi"
            value={formData.rekomendasi}
            onChange={handleInputChange}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Mulai Magang</label>

          <Input
            type="date"
            name="tgl_mulai"
            value={formData.tgl_mulai}
            onChange={handleInputChange}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Selesai Magang</label>

          <Input
            type="date"
            name="tgl_selesai"
            value={formData.tgl_selesai}
            onChange={handleInputChange}
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 text-red-600 bg-red-50 border border-red-200 rounded text-sm">
          ⚠ {errorMsg}
        </div>
      )}

      {/* UPLOAD BERKAS PENDAFTAR UTAMA (KAMU) */}

      <div className="space-y-4 border-t pt-6">
        <div>
          <h3 className="font-semibold">
            Berkas Kamu {formData.tipe === "kelompok" ? "(Ketua Kelompok)" : ""}
          </h3>
          <p className="text-xs text-gray-500">
            Ini berkas milik akun yang sedang login sekarang, sebagai pendaftar utama.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium">CV (PDF)</label>
            <Input
              type="file"
              accept=".pdf"
              onChange={(e) => setCv(e.target.files?.[0] || null)}
            />
            {cv && (
              <p className="text-xs text-green-600 mt-1">✓ File terpilih: {cv.name}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium">
              Surat Pengantar Kampus (PDF)
            </label>
            <Input
              type="file"
              accept=".pdf"
              onChange={(e) => setSuratPengantar(e.target.files?.[0] || null)}
            />
            {suratPengantar && (
              <p className="text-xs text-green-600 mt-1">✓ File terpilih: {suratPengantar.name}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium">Proposal Magang (PDF)</label>
            <Input
              type="file"
              accept=".pdf"
              onChange={(e) => setProposal(e.target.files?.[0] || null)}
            />
            {proposal && (
              <p className="text-xs text-green-600 mt-1">✓ File terpilih: {proposal.name}</p>
            )}
          </div>
        </div>
      </div>

      {/* ANGGOTA KELOMPOK */}

      {formData.tipe === "kelompok" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-semibold">Anggota Kelompok</h3>
              <p className="text-xs text-gray-500">
                Selain kamu (ketua), tambahkan data anggota lain di kelompok ini.
              </p>
            </div>

            <Button size="sm" variant="outline" onClick={handleTambahAnggota}>
              <UserPlus size={14} /> Tambah
            </Button>
          </div>

          <div className="p-3 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-md">
            ℹ️ Akun SIMAGANG untuk tiap anggota akan otomatis dibuat begitu pendaftaran
            ini dikirim. Detail login (email &amp; password) akan dikirim otomatis ke
            email masing-masing anggota — pastikan email yang diisi di bawah ini aktif
            dan benar.
          </div>

          {anggota.map((a, index) => (
            <div key={index} className="p-4 border rounded space-y-3 bg-gray-50">
              <span className="inline-block text-sm font-semibold bg-white border px-2 py-1 rounded">
                Anggota {index + 1}
              </span>

              <div className="grid md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Nama</label>
                  <Input
                    placeholder="Nama lengkap anggota"
                    value={a.nama}
                    onChange={(e) =>
                      handleAnggotaChange(index, "nama", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Email</label>
                  <Input
                    placeholder="Email anggota"
                    value={a.email}
                    onChange={(e) =>
                      handleAnggotaChange(index, "email", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">NIM</label>
                  <Input
                    placeholder="NIM anggota"
                    value={a.nim}
                    onChange={(e) =>
                      handleAnggotaChange(index, "nim", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Tanggal Lahir</label>
                  <Input
                    type="date"
                    value={a.tgl_lahir}
                    onChange={(e) =>
                      handleAnggotaChange(index, "tgl_lahir", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Universitas</label>
                  <Input
                    placeholder="Universitas anggota"
                    value={a.universitas}
                    onChange={(e) =>
                      handleAnggotaChange(index, "universitas", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Jurusan</label>
                  <Input
                    placeholder="Jurusan anggota"
                    value={a.jurusan}
                    onChange={(e) =>
                      handleAnggotaChange(index, "jurusan", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="pt-2 border-t">
                <p className="text-xs font-medium text-gray-600 mb-2">
                  Berkas milik Anggota {index + 1} ini (bukan berkas kamu)
                </p>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm">CV (PDF)</label>
                    <Input
                      type="file"
                      accept=".pdf"
                      onChange={(e) =>
                        handleAnggotaChange(index, "cv", e.target.files?.[0])
                      }
                    />
                    {a.cv && (
                      <p className="text-xs text-green-600 mt-1">✓ File terpilih: {a.cv.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm">Surat Pengantar</label>
                    <Input
                      type="file"
                      accept=".pdf"
                      onChange={(e) =>
                        handleAnggotaChange(
                          index,
                          "surat_pengantar",
                          e.target.files?.[0],
                        )
                      }
                    />
                    {a.surat_pengantar && (
                      <p className="text-xs text-green-600 mt-1">✓ File terpilih: {a.surat_pengantar.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm">Proposal</label>
                    <Input
                      type="file"
                      accept=".pdf"
                      onChange={(e) =>
                        handleAnggotaChange(
                          index,
                          "proposal",
                          e.target.files?.[0],
                        )
                      }
                    />
                    {a.proposal && (
                      <p className="text-xs text-green-600 mt-1">✓ File terpilih: {a.proposal.name}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-between pt-4">
        {onBack ? (
          <Button variant="outline" onClick={onBack}>
            SEBELUMNYA
          </Button>
        ) : (
          <div />
        )}

        <Button disabled={!isValid} onClick={handleSubmit}>
          {nextLabel}
        </Button>
      </div>
    </div>
  );
};

export default DataMagangTab;
