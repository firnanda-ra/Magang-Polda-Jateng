import { NavLink, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { LayoutDashboard, Users, LogOut, DockIcon, FilePlus } from "lucide-react";
import logo from "@/assets/img/logo.png";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-4 py-2 rounded-md text-sm transition
   ${isActive ? "bg-abu text-white" : "text-abu hover:bg-gray-100"}`;

const UserSidebar = () => {
  const navigate = useNavigate();

  // 🔥 Sebelumnya "sudahDaftar" cuma ngecek "ada data mahasiswa apa nggak",
  // jadi begitu status masih "pending" (baru submit, belum ditinjau admin)
  // pun menu "Magangmu" udah kebuka -- padahal isinya (absensi, progres,
  // tugas akhir) baru relevan kalau BENERAN udah diterima magang.
  const [sudahDaftar, setSudahDaftar] = useState(false);
  const [statusDiterima, setStatusDiterima] = useState(false);
  const [statusSaatIni, setStatusSaatIni] = useState<string | null>(null);

  useEffect(() => {
    const checkRegistration = async () => {
      try {
        const token = localStorage.getItem("auth_token");
        if (!token) return;

        const response = await fetch("http://127.0.0.1:8000/api/profile", {
          headers: { "Authorization": `Bearer ${token}` }
        });

        const result = await response.json();

        if (response.ok && result.data) {
          setSudahDaftar(true);
          setStatusSaatIni(result.data.status);
          setStatusDiterima(result.data.status === "diterima");
        } else {
          setSudahDaftar(false);
          setStatusSaatIni(null);
          setStatusDiterima(false);
        }
      } catch (error) {
        console.error("Gagal mengecek status", error);
      }
    };
    checkRegistration();
  }, []);

  // 🔥 Sebelumnya menu ini nongol terus selama status belum "diterima" --
  // jadi begitu udah submit (status "pending"), klik menu ini lagi ya balik
  // ke form KOSONG, kesannya kayak bisa "daftar lagi dari nol" padahal
  // seharusnya cuma boleh sekali sampai ada keputusan. Sekarang cuma
  // ditampilkan kalau: belum pernah daftar sama sekali, ATAU sempat
  // ditolak (biar bisa coba lagi).
  const bolehDaftarLagi =
    !sudahDaftar ||
    statusSaatIni === "ditolak" ||
    statusSaatIni === "pengumuman_tidak_lolos";

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_data");
    navigate("/auth/login");
  };

  return (
    <aside className="w-64 min-h-screen bg-white border-r flex flex-col">
      <div className="px-6 py-5">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Logo Polda Jateng" className="object-contain w-9 h-9" />
          <span className="text-lg font-semibold text-abu">Polda Jateng</span>
        </div>
        <div className="mt-4 border-b" />
      </div>

      <nav className="px-3 space-y-1 flex-1">
        <NavLink to="/user/dashboard" end className={navClass}>
          <LayoutDashboard size={18} /> Dashboard
        </NavLink>

        {/* Menu Pendaftaran: muncul kalau belum daftar SAMA SEKALI, atau
            sempat ditolak (biar bisa coba lagi). Kalau statusnya masih
            diproses (pending/lolos seleksi/berkas), menu ini disembunyikan
            -- status bisa dipantau lewat Dashboard, bukan isi form lagi. */}
        {bolehDaftarLagi && (
          <NavLink to="/user/pendaftaran" className={navClass}>
            <DockIcon size={18} /> Pendaftaran
          </NavLink>
        )}

        {/* Profile: muncul begitu ada data mahasiswa (gak perlu nunggu diterima,
            karena ini cuma soal liat/edit data yang udah pernah diisi) */}
        {sudahDaftar && (
          <NavLink to="/user/profile" className={navClass}>
            <Users size={18} /> Profile
          </NavLink>
        )}

        {/* Magangmu: BARU muncul kalau statusnya beneran "diterima".
            Isinya absensi/progres/tugas akhir, gak relevan buat yang
            masih pending atau belum daftar sama sekali. */}
        {statusDiterima && (
          <NavLink to="/user/magangmu" className={navClass}>
            <FilePlus size={18} /> Magangmu
          </NavLink>
        )}
      </nav>

      <div className="px-3 mt-6 border-t pt-4 pb-6">
        <button
          onClick={handleLogout}
          className="flex items-center w-full gap-3 px-4 py-2 text-sm text-red-600 rounded-md hover:bg-red-50 transition-colors font-semibold"
        >
          <LogOut size={18} /> Logout
        </button>
      </div>
    </aside>
  );
};

export default UserSidebar;