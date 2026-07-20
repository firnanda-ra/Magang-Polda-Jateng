<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use App\Models\Mahasiswa;
use App\Models\PengaturanAbsensi;

class AbsensiController extends Controller
{
    // Batas jam absen TIDAK lagi ditulis di sini.
    // Sekarang diambil dari tabel `pengaturan_absensi` yang bisa
    // diubah admin lewat menu Pengaturan Absensi.
    // Lihat App\Models\PengaturanAbsensi.

    /**
     * Alamat service AI (FastAPI). Taruh di .env:
     * AI_SERVICE_URL=http://127.0.0.1:8001
     */
    private function aiServiceUrl(): string
    {
        return rtrim(env('AI_SERVICE_URL', 'http://127.0.0.1:8001'), '/');
    }

    private function checkStatusMagang($user)
    {
        $mahasiswa = Mahasiswa::where('user_id', $user->id)->first();

        if (!$mahasiswa || $mahasiswa->status !== 'diterima') {
            return response()->json([
                'success' => false,
                'message' => 'Anda belum resmi diterima sebagai peserta magang.'
            ], 403);
        }

        return null;
    }

    /**
     * INTI PERBAIKAN: panggil service AI dan WAJIB lolos sebelum absen dicatat.
     * Kalau AI mati / error / wajah tidak cocok -> absen DITOLAK (fail-closed).
     */
    private function verifikasiWajahKeAI(int $userId, string $image)
    {
        try {
            $res = Http::timeout(30)
                ->post($this->aiServiceUrl() . '/face/verify', [
                    'user_id' => $userId,
                    'image'   => $image,
                ]);
        } catch (\Exception $e) {
            Log::error('AI service tidak bisa dihubungi: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Server verifikasi wajah tidak aktif. Absen dibatalkan.'
            ], 503);
        }

        if (!$res->successful()) {
            Log::error('AI service balas status ' . $res->status() . ': ' . $res->body());
            return response()->json([
                'success' => false,
                'message' => 'Verifikasi wajah gagal diproses. Absen dibatalkan.'
            ], 503);
        }

        $body = $res->json();

        // HARUS true secara ketat. Jangan pakai truthy check.
        if (!is_array($body) || ($body['verified'] ?? false) !== true) {

            $reason = $body['reason'] ?? 'not_matched';

            $pesan = match ($reason) {
                'not_registered'    => 'Wajah Anda belum terdaftar. Silakan daftarkan wajah dulu.',
                'no_face_detected'  => 'Wajah tidak terdeteksi. Pastikan pencahayaan cukup dan wajah menghadap kamera.',
                'no_image',
                'decode_failed'     => 'Foto gagal diproses. Silakan ambil ulang.',
                default             => 'Wajah tidak cocok dengan data yang terdaftar. Absen ditolak.',
            };

            return response()->json([
                'success'    => false,
                'message'    => $pesan,
                'reason'     => $reason,
                'similarity' => $body['similarity'] ?? 0,
            ], 401);
        }

        return null; // lolos
    }

    public function verifyFace(Request $request)
    {
        $user = Auth::user();

        if ($response = $this->checkStatusMagang($user)) {
            return $response;
        }

        $request->validate([
            'image' => 'required|string'
        ]);

        // ==========================================================
        // VERIFIKASI WAJAH DULU, SEBELUM APAPUN DITULIS KE DATABASE
        // ==========================================================
        if ($response = $this->verifikasiWajahKeAI($user->id, $request->image)) {
            return $response;
        }

        try {
            $hariIni  = Carbon::today()->toDateString();
            $sekarang = Carbon::now()->toTimeString();

            // Jam operasional dibaca dari pengaturan admin
            $jam = PengaturanAbsensi::ambil();

            $absenHariIni = DB::table('absensi')
                ->where('user_id', $user->id)
                ->where('tanggal', $hariIni)
                ->first();

            if (!$absenHariIni) {

                if ($sekarang < $jam['jam_masuk_mulai'] || $sekarang > $jam['jam_masuk_selesai']) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Absen masuk hanya bisa dilakukan pukul '
                            . substr($jam['jam_masuk_mulai'], 0, 5) . ' - '
                            . substr($jam['jam_masuk_selesai'], 0, 5) . ' WIB.'
                    ], 400);
                }

                DB::table('absensi')->insert([
                    'user_id'    => $user->id,
                    'tanggal'    => $hariIni,
                    'jam_masuk'  => $sekarang,
                    'status'     => 'Hadir',
                    'created_at' => now(),
                    'updated_at' => now()
                ]);

                $pesan = "Absen Masuk Berhasil pada $sekarang";

            } else if (null === $absenHariIni->jam_pulang) {

                if ($sekarang < $jam['jam_pulang_mulai'] || $sekarang > $jam['jam_pulang_selesai']) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Absen pulang hanya bisa dilakukan pukul '
                            . substr($jam['jam_pulang_mulai'], 0, 5) . ' - '
                            . substr($jam['jam_pulang_selesai'], 0, 5) . ' WIB.'
                    ], 400);
                }

                DB::table('absensi')
                    ->where('id', $absenHariIni->id)
                    ->update([
                        'jam_pulang' => $sekarang,
                        'updated_at' => now()
                    ]);

                $pesan = "Absen Pulang Berhasil pada $sekarang";

            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Anda sudah melakukan Absen Masuk dan Pulang hari ini.'
                ], 400);
            }

            return response()->json([
                'success' => true,
                'message' => $pesan
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan di server: ' . $e->getMessage()
            ], 500);
        }
    }

    public function cekAbsenHariIni(Request $request)
    {
        $user = Auth::user();

        if ($response = $this->checkStatusMagang($user)) {
            return $response;
        }

        $absen = DB::table('absensi')
            ->where('user_id', $user->id)
            ->where('tanggal', Carbon::today()->toDateString())
            ->first();

        $jam = PengaturanAbsensi::ambil();

        return response()->json([
            'success' => true,
            'data'    => $absen,
            // dikirim juga supaya halaman mahasiswa bisa menampilkan
            // jadwal yang berlaku tanpa perlu hardcode di React
            'jadwal'  => [
                'jam_masuk_mulai'    => substr($jam['jam_masuk_mulai'], 0, 5),
                'jam_masuk_selesai'  => substr($jam['jam_masuk_selesai'], 0, 5),
                'jam_pulang_mulai'   => substr($jam['jam_pulang_mulai'], 0, 5),
                'jam_pulang_selesai' => substr($jam['jam_pulang_selesai'], 0, 5),
            ],
        ]);
    }

    public function getRiwayat(Request $request)
    {
        $user = Auth::user();

        if ($response = $this->checkStatusMagang($user)) {
            return $response;
        }

        $riwayat = DB::table('absensi')
            ->where('user_id', $user->id)
            ->orderBy('tanggal', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => $riwayat
        ]);
    }
}