import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const DaftarWajahPage = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();

  const [status, setStatus] = useState(
    "Ketuk tombol di bawah untuk mulai mendaftarkan wajah kamu."
  );
  const [loading, setLoading] = useState(false);
  const [sukses, setSukses] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);

  // 🔥 Sebelumnya foto langsung diambil SAAT ITU JUGA pas tombol diklik --
  // kalau kamu masih gerak/belum siap, foto yang kesimpen jadi blur, dan
  // itu bikin pencocokan wajah nanti gak akurat. Sekarang ada hitung mundur
  // + foto hasil capture ditampilkan dulu buat dikonfirmasi (bisa ambil
  // ulang kalau ternyata blur), BARU dikirim ke server.
  const [hitungMundur, setHitungMundur] = useState<number | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string | null>(null);

  const userId = localStorage.getItem("user_id");

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(true);
      setStatus("Posisikan wajah kamu di tengah, lalu ketuk \"Ambil Foto\".");
    } catch {
      setStatus("❌ Tidak bisa mengakses kamera. Pastikan izin kamera sudah diaktifkan.");
    }
  };

  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const captureFrame = (): string | null => {
    if (!videoRef.current) return null;

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(videoRef.current, 0, 0);
    return canvas.toDataURL("image/jpeg");
  };

  // Hitung mundur 3-2-1 dulu sebelum foto beneran diambil, biar ada waktu
  // buat diam & pas ke kamera, gak keburu-buru
  const mulaiHitungMundur = () => {
    setStatus("Bersiap... jangan bergerak!");
    let hitungan = 3;
    setHitungMundur(hitungan);

    const interval = setInterval(() => {
      hitungan -= 1;

      if (hitungan <= 0) {
        clearInterval(interval);
        setHitungMundur(null);

        const foto = captureFrame();
        setPreviewFoto(foto);
        setStatus(foto ? "Ini foto yang bakal dipakai. Sudah jelas & gak blur?" : "❌ Gagal mengambil gambar.");
      } else {
        setHitungMundur(hitungan);
      }
    }, 1000);
  };

  const ambilUlang = () => {
    setPreviewFoto(null);
    setStatus("Posisikan wajah kamu di tengah, lalu ketuk \"Ambil Foto\".");
  };

  const handleDaftarkan = async () => {
    if (!userId) {
      setStatus("❌ User tidak terdeteksi, silakan login ulang.");
      return;
    }

    if (!previewFoto) {
      setStatus("❌ Belum ada foto yang diambil.");
      return;
    }

    setLoading(true);
    setStatus("🤖 Memproses wajah kamu...");

    try {
      const res = await fetch("http://127.0.0.1:8001/face/register-realtime", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: Number(userId), image: previewFoto }),
      });

      const data = await res.json();

      if (!data.success) {
        setStatus("❌ Wajah tidak terdeteksi di foto ini. Coba ambil ulang dengan pencahayaan lebih terang.");
        setLoading(false);
        return;
      }

      const token = localStorage.getItem("auth_token");

      await fetch("http://127.0.0.1:8000/api/wajah/tandai-terdaftar", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      setStatus("✅ Wajah berhasil didaftarkan! Sekarang kamu sudah bisa melakukan absensi.");
      setSukses(true);
    } catch (error) {
      console.error(error);
      setStatus("⚠️ Terjadi kesalahan. Pastikan server AI (ai-service) sedang aktif.");
    }

    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      <div className="p-6 bg-white border rounded-xl shadow-sm space-y-4">
        <div>
          <h1 className="text-xl font-bold">Daftarkan Wajah Kamu</h1>
          <p className="text-sm text-gray-500 mt-1">
            Sebelum bisa melakukan absensi, kamu perlu mendaftarkan wajah
            terlebih dahulu. Pastikan pencahayaan cukup dan wajah gak blur.
          </p>
        </div>

        <div className="relative mx-auto overflow-hidden bg-gray-100 border rounded-lg w-fit">
          {/* Kalau udah ada preview foto, tampilkan itu (gambar diam),
              bukan video kamera yang terus bergerak -- biar user beneran
              lihat hasil akhirnya sebelum dikirim */}
          {previewFoto ? (
            <img
              src={previewFoto}
              alt="Preview wajah"
              className="w-[320px] h-[240px] object-cover scale-x-[-1]"
            />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-[320px] h-[240px] object-cover scale-x-[-1] bg-black"
            />
          )}

          {hitungMundur !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="text-6xl font-bold text-white">{hitungMundur}</span>
            </div>
          )}
        </div>

        <p className="text-sm text-center text-gray-600">{status}</p>

        <div className="flex justify-center gap-3">
          {!cameraOn && !sukses && (
            <Button onClick={startCamera}>Nyalakan Kamera</Button>
          )}

          {cameraOn && !sukses && !previewFoto && hitungMundur === null && (
            <Button onClick={mulaiHitungMundur}>Ambil Foto</Button>
          )}

          {previewFoto && !sukses && (
            <>
              <Button variant="outline" onClick={ambilUlang} disabled={loading}>
                Ambil Ulang
              </Button>
              <Button onClick={handleDaftarkan} disabled={loading}>
                {loading ? "Memproses..." : "Pakai Foto Ini & Daftarkan"}
              </Button>
            </>
          )}

          {sukses && (
            <Button onClick={() => navigate("/user/magangmu")}>
              Lanjut ke Absensi
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DaftarWajahPage;
