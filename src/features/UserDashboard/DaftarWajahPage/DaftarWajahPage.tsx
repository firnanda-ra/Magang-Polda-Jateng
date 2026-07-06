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

  const userId = localStorage.getItem("user_id");

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(true);
      setStatus("Posisikan wajah kamu di tengah, lalu ketuk \"Ambil & Daftarkan\".");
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

  const handleDaftarkan = async () => {
    if (!userId) {
      setStatus("❌ User tidak terdeteksi, silakan login ulang.");
      return;
    }

    const image = captureFrame();
    if (!image) {
      setStatus("❌ Gagal mengambil gambar dari kamera.");
      return;
    }

    setLoading(true);
    setStatus("🤖 Memproses wajah kamu...");

    try {
      // 1. Daftarkan wajah ke ai-service (sama seperti alur pendaftaran biasa)
      const res = await fetch("http://127.0.0.1:8001/face/register-realtime", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: Number(userId), image }),
      });

      const data = await res.json();

      if (!data.success) {
        setStatus("❌ Wajah tidak terdeteksi. Pastikan pencahayaan cukup, coba lagi.");
        setLoading(false);
        return;
      }

      // 2. Tandai di Laravel bahwa wajah user ini sudah terdaftar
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
            terlebih dahulu. Proses ini cuma dilakukan sekali.
          </p>
        </div>

        <div className="relative mx-auto overflow-hidden bg-gray-100 border rounded-lg w-fit">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-[320px] h-[240px] object-cover scale-x-[-1] bg-black"
          />
        </div>

        <p className="text-sm text-center text-gray-600">{status}</p>

        <div className="flex justify-center gap-3">
          {!cameraOn && !sukses && (
            <Button onClick={startCamera}>Nyalakan Kamera</Button>
          )}

          {cameraOn && !sukses && (
            <Button onClick={handleDaftarkan} disabled={loading}>
              {loading ? "Memproses..." : "Ambil & Daftarkan"}
            </Button>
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
