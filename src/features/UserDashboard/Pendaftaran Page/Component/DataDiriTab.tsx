import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useState, useEffect } from "react"

interface Props {
  onNext?: (data:any, photos:string[])=>void
  onBack?: (data:any)=>void
  initialData?: any
  isKelompok?: boolean
}

// 🔥 Sebelumnya tab ini juga ngurusin scan/registrasi wajah (kamera + panggil
// ai-service/face/register-realtime). Sekarang itu dipindah ke alur terpisah:
// wajah baru didaftarkan pas user pertama kali mau ABSEN (lewat halaman
// "Daftarkan Wajah"), bukan pas pendaftaran magang. Alasannya: pendaftaran
// bisa aja masih ditolak/gagal kuota, jadi gak masuk akal maksa orang scan
// wajah duluan sebelum jelas dia beneran keterima. Ini juga bikin alurnya
// SAMA persis buat pendaftar individu maupun anggota kelompok (yang emang
// dari awal wajahnya didaftarkan belakangan, bukan pas ini).
const DataDiriTab = ({onNext,onBack,initialData,isKelompok}:Props)=>{

  // initialData dipakai biar data gak reset kalau user balik dari tab lain
  // terus kembali lagi ke sini (komponennya di-unmount total pas ganti tab)
  const [formData,setFormData] = useState({
    nama: initialData?.nama || "",
    email: initialData?.email || "",
    tempat_lahir: initialData?.tempat_lahir || "",
    tanggal_lahir: initialData?.tanggal_lahir || "",
    no_hp: initialData?.no_hp || "",
    instagram: initialData?.instagram || "",
  })

  // 🔥 Auto-isi Email (dan Nama kalau masih kosong) dari akun yang lagi
  // login -- sebelumnya user diminta ketik ulang email yang sama persis
  // kayak yang dipakai daftar akun, padahal udah ketauan dari sesi login.
  // Cuma dijalankan kalau field-nya masih kosong (belum diisi/dipulihkan
  // dari initialData), biar gak nimpa yang udah diketik user.
  useEffect(() => {
    if (formData.email && formData.nama) return;

    const isiDariAkun = async () => {
      try {
        const token = localStorage.getItem("auth_token");
        const res = await fetch("http://127.0.0.1:8000/api/profile", {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });
        const result = await res.json();

        if (result.akun) {
          setFormData((prev) => ({
            ...prev,
            email: prev.email || result.akun.email || "",
            nama: prev.nama || result.akun.nama || "",
          }));
        }
      } catch (error) {
        console.error("Gagal ambil data akun:", error);
      }
    };

    isiDariAkun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isFormLengkap = Object.values(formData).every(v=>v!=="")

  return(

    <div className="max-w-xl mx-auto">

      <div className="flex flex-col gap-4">

        {/* 🔥 Klarifikasi buat isu "data diri ini punya siapa kalau kelompok" --
            ini SELALU data diri KAMU sendiri (yang login & ngisi form ini),
            sebagai ketua kelompok. Data anggota lain sudah diisi terpisah
            di tab Data Magang sebelumnya. */}
        {isKelompok && (
          <div className="p-3 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-md">
            ℹ️ Ini adalah <b>data diri kamu sendiri</b> (yang sedang login), sebagai
            <b> ketua kelompok</b>. Data anggota lain sudah kamu isi di tab
            "Data Magang" sebelumnya, jadi tidak perlu diisi ulang di sini.
          </div>
        )}

        <div className="space-y-1">
          <label className="text-sm font-medium">Nama Lengkap</label>
          <Input
            placeholder="Masukkan Nama Lengkap"
            value={formData.nama}
            onChange={(e)=>setFormData({...formData,nama:e.target.value})}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">Email</label>
          <Input
            placeholder="Masukkan Email"
            value={formData.email}
            onChange={(e)=>setFormData({...formData,email:e.target.value})}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium">Tempat Lahir</label>
            <Input
              placeholder="Masukkan Tempat Lahir"
              value={formData.tempat_lahir}
              onChange={(e)=>setFormData({...formData,tempat_lahir:e.target.value})}
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Tanggal Lahir</label>
            <Input
              type="date"
              value={formData.tanggal_lahir}
              onChange={(e)=>setFormData({...formData,tanggal_lahir:e.target.value})}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">No. WhatsApp</label>
          <Input
            placeholder="Masukkan Nomor WhatsApp"
            value={formData.no_hp}
            onChange={(e)=>setFormData({...formData,no_hp:e.target.value})}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">Instagram</label>
          <Input
            placeholder="Masukkan Username Instagram"
            value={formData.instagram}
            onChange={(e)=>setFormData({...formData,instagram:e.target.value})}
          />
        </div>

        <div className="flex justify-between pt-4">
          {onBack ? (
            <Button variant="outline" onClick={()=>onBack(formData)}>
              SEBELUMNYA
            </Button>
          ) : (
            <div />
          )}

          <Button
            disabled={!isFormLengkap}
            onClick={()=>onNext?.(formData, ["skip-face-scan"])}
          >
            SELANJUTNYA
          </Button>
        </div>

      </div>

    </div>

  )

}

export default DataDiriTab
