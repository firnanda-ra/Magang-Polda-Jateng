import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DataDiriTab from "./Component/DataDiriTab";
import DataKampusTab from "./Component/DataKampusTab";
import DataMagangTab from "./Component/DataMagang";

const PendaftaranPage = () => {
  const navigate = useNavigate();

  // 🔥 Penjagaan: kalau user udah pernah daftar dan statusnya masih diproses
  // (bukan ditolak), jangan kasih akses ke form pendaftaran lagi -- ini
  // pelengkap dari sembunyiin link di sidebar, buat jaga-jaga kalau ada yang
  // buka /user/pendaftaran langsung lewat URL.
  const [cekStatus, setCekStatus] = useState<"loading" | "boleh" | "sudah">("loading");
  const [statusSekarang, setStatusSekarang] = useState<string | null>(null);

  useEffect(() => {
    const cek = async () => {
      try {
        const token = localStorage.getItem("auth_token");
        const res = await fetch("http://127.0.0.1:8000/api/profile", {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });
        const result = await res.json();

        if (res.ok && result.data) {
          const status = result.data.status;
          setStatusSekarang(status);

          if (status === "ditolak" || status === "pengumuman_tidak_lolos") {
            setCekStatus("boleh");
          } else {
            setCekStatus("sudah");
          }
        } else {
          setCekStatus("boleh");
        }
      } catch {
        setCekStatus("boleh");
      }
    };

    cek();
  }, []);

  // 🔥 Urutan tab sekarang: Data Magang (pilih divisi & cek kuota) -> Data Diri
  // (isi data + scan wajah) -> Data Kampus (submit akhir). Divisi/kuota dicek
  // PALING AWAL supaya user gak kadung scan wajah dulu baru ketauan kuota habis.
  const [activeTab, setActiveTab] = useState("data-magang");
  const [isLoading, setIsLoading] = useState(false);
  const [unlockedTabs, setUnlockedTabs] = useState({
    dataMagang: true,
    dataDiri: false,
    dataKampus: false,
  });

  const [globalData, setGlobalData] = useState<{
    photos: string[];
    dataMagang: any;
    dataDiri: any;
    dataKampus: any;
  }>({
    photos: [],
    dataMagang: null,
    dataDiri: null,
    dataKampus: null,
  });

  // 🔥 File berkas ketua dipindah ke sini (komponen induk yang gak pernah
  // di-unmount), bukan di dalam DataMagangTab lagi. Jadi walau DataMagangTab
  // sempat "mati" pas pindah tab, File-nya sendiri (objek JS-nya) tetap
  // hidup di sini dan gak perlu dipilih ulang.
  const [cv, setCv] = useState<File | null>(null);
  const [suratPengantar, setSuratPengantar] = useState<File | null>(null);
  const [proposal, setProposal] = useState<File | null>(null);

  // 🔥 Sama seperti cv/suratPengantar/proposal di atas -- data anggota
  // kelompok (termasuk berkas masing-masing anggota) juga dipindah ke sini
  // biar gak ke-reset kalau DataMagangTab sempat di-unmount pas pindah tab.
  const [anggota, setAnggota] = useState<any[]>([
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

  // Fungsi MAJU
  const handleNextFromDataMagang = (data: any) => {
    setGlobalData((prev) => ({ ...prev, dataMagang: data }));
    setUnlockedTabs((prev) => ({ ...prev, dataDiri: true }));
    setActiveTab("data-diri");
  };

  const handleNextFromDataDiri = (data: any, capturedPhotos: string[]) => {
    setGlobalData((prev) => ({
      ...prev,
      dataDiri: data,
      photos: capturedPhotos,
    }));
    setUnlockedTabs((prev) => ({ ...prev, dataKampus: true }));
    setActiveTab("data-kampus");
  };

  // Fungsi MUNDUR — sekarang ikut nyimpen data yang sedang diisi SEBELUM
  // pindah tab, bukan cuma pindah tab doang. Soalnya sebelumnya kalau user
  // klik "SEBELUMNYA" tanpa sempat klik "SELANJUTNYA" dulu, data yang udah
  // diketik gak sempat kesimpen ke sini -- jadi ilang begitu tab-nya remount.
  const handleBackToDataMagang = (currentDataDiri: any) => {
    setGlobalData((prev) => ({ ...prev, dataDiri: currentDataDiri }));
    setActiveTab("data-magang");
  };

  const handleBackToDataDiri = (currentDataKampus: any) => {
    setGlobalData((prev) => ({ ...prev, dataKampus: currentDataKampus }));
    setActiveTab("data-diri");
  };

  // Data Kampus adalah tab TERAKHIR sekarang — ini yang beneran kirim ke backend
  const handleSubmitAll = async (dataKampus: any) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("auth_token");

      const formData = new FormData();

      const allData = {
        ...globalData.dataMagang,
        ...globalData.dataDiri,
        ...dataKampus,
      };

      for (const key in allData) {
        if (key === "anggota" && Array.isArray(allData[key])) {
          allData[key].forEach((a: any, i: number) => {
            formData.append(`anggota[${i}][nama]`, a.nama);
            formData.append(`anggota[${i}][email]`, a.email);
            formData.append(`anggota[${i}][nim]`, a.nim);
            formData.append(`anggota[${i}][tgl_lahir]`, a.tgl_lahir);
            formData.append(`anggota[${i}][universitas]`, a.universitas);
            formData.append(`anggota[${i}][jurusan]`, a.jurusan);

            if (a.cv) formData.append(`anggota[${i}][cv]`, a.cv);
            if (a.surat_pengantar)
              formData.append(
                `anggota[${i}][surat_pengantar]`,
                a.surat_pengantar,
              );
            if (a.proposal)
              formData.append(`anggota[${i}][proposal]`, a.proposal);
          });
        } else {
          const value = allData[key];

          if (value instanceof File) {
            formData.append(key, value);
          } else if (value !== null && value !== undefined) {
            formData.append(key, value);
          }
        }
      }

      Object.entries(allData).forEach(([key, value]) => {
        if (key === "anggota" && Array.isArray(value)) {
          value.forEach((anggota: any, i: number) => {
            formData.append(`anggota[${i}][nama]`, anggota.nama);
            formData.append(`anggota[${i}][email]`, anggota.email);
            formData.append(`anggota[${i}][nim]`, anggota.nim);
            formData.append(`anggota[${i}][tgl_lahir]`, anggota.tgl_lahir);
            formData.append(`anggota[${i}][universitas]`, anggota.universitas);
            formData.append(`anggota[${i}][jurusan]`, anggota.jurusan);

            if (anggota.cv) formData.append(`anggota[${i}][cv]`, anggota.cv);

            if (anggota.surat_pengantar)
              formData.append(
                `anggota[${i}][surat_pengantar]`,
                anggota.surat_pengantar,
              );

            if (anggota.proposal)
              formData.append(`anggota[${i}][proposal]`, anggota.proposal);
          });
        } else if (value instanceof File) {
          formData.append(key, value);
        } else if (value !== null && value !== undefined) {
          formData.append(key, value as any);
        }
      });

      const response = await fetch(
        "http://127.0.0.1:8000/api/register-peserta",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: formData,
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        alert("Pendaftaran Berhasil! Data Anda telah tersimpan di Database.");
        window.location.href = "/user/dashboard";
      } else {
        let pesanError = result.message || "Terjadi kesalahan";

        if (result.errors) {
          const detail = Object.values(result.errors).flat().join("\n- ");
          pesanError += "\n\nDetail Kesalahan:\n- " + detail;
        }

        alert("Gagal mendaftar: " + pesanError);
      }
    } catch (error) {
      alert("Terjadi kesalahan jaringan saat menyimpan data.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (cekStatus === "loading") {
    return (
      <div className="p-6 text-center text-gray-500">Memeriksa status pendaftaran...</div>
    );
  }

  if (cekStatus === "sudah") {
    return (
      <div className="p-6">
        <div className="bg-white border rounded-md shadow border-abu p-10 text-center">
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            Kamu Sudah Pernah Mendaftar
          </h2>
          <p className="text-gray-500 max-w-md mx-auto mb-6">
            Status pendaftaran kamu saat ini: <b>{statusSekarang}</b>. Silakan pantau
            perkembangannya di halaman Dashboard.
          </p>
          <button
            onClick={() => navigate("/user/dashboard")}
            className="px-6 py-3 font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="bg-white border rounded-md shadow border-abu">
        <div className="p-6 border-b border-abu">
          <h1 className="text-2xl font-semibold">Pendaftaran Peserta Magang</h1>
        </div>

        <div className="p-6">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="data-magang" disabled>
                DATA MAGANG
              </TabsTrigger>
              <TabsTrigger value="data-diri" disabled>
                DATA DIRI
              </TabsTrigger>
              <TabsTrigger value="data-kampus" disabled>
                DATA KAMPUS
              </TabsTrigger>
            </TabsList>

            <TabsContent value="data-magang">
              <DataMagangTab
                onSubmit={handleNextFromDataMagang}
                nextLabel="LANJUT KE DATA DIRI"
                initialData={globalData.dataMagang}
                cv={cv}
                setCv={setCv}
                suratPengantar={suratPengantar}
                setSuratPengantar={setSuratPengantar}
                proposal={proposal}
                setProposal={setProposal}
                anggota={anggota}
                setAnggota={setAnggota}
              />
            </TabsContent>

            <TabsContent value="data-diri">
              <DataDiriTab
                onNext={handleNextFromDataDiri}
                onBack={handleBackToDataMagang}
                initialData={globalData.dataDiri}
                isKelompok={globalData.dataMagang?.tipe === "kelompok"}
              />
            </TabsContent>

            <TabsContent value="data-kampus">
              <div className="relative">
                <DataKampusTab
                  onNext={handleSubmitAll}
                  onBack={handleBackToDataDiri}
                  nextLabel="KIRIM PENDAFTARAN"
                  initialData={globalData.dataKampus}
                />
                {isLoading && (
                  <div className="absolute inset-0 bg-white/60 flex items-center justify-center font-bold text-blue-600">
                    Menyimpan data ke database...
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default PendaftaranPage;
