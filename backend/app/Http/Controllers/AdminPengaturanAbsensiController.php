<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use App\Models\PengaturanAbsensi;

class AdminPengaturanAbsensiController extends Controller
{
    /**
     * Tampilkan pengaturan jam absensi yang sedang berlaku.
     */
    public function index()
    {
        $jam = PengaturanAbsensi::ambil();

        return response()->json([
            'status' => 'success',
            'data'   => [
                // dipotong jadi H:i supaya langsung cocok dengan
                // <input type="time"> di frontend
                'jam_masuk_mulai'    => substr($jam['jam_masuk_mulai'], 0, 5),
                'jam_masuk_selesai'  => substr($jam['jam_masuk_selesai'], 0, 5),
                'jam_pulang_mulai'   => substr($jam['jam_pulang_mulai'], 0, 5),
                'jam_pulang_selesai' => substr($jam['jam_pulang_selesai'], 0, 5),
            ],
        ]);
    }

    /**
     * Simpan pengaturan baru.
     */
    public function update(Request $request)
    {
        // Terima "HH:MM" maupun "HH:MM:SS"
        $aturanJam = ['required', 'regex:/^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/'];

        $data = $request->validate([
            'jam_masuk_mulai'    => $aturanJam,
            'jam_masuk_selesai'  => $aturanJam,
            'jam_pulang_mulai'   => $aturanJam,
            'jam_pulang_selesai' => $aturanJam,
        ], [
            'regex' => 'Format jam harus HH:MM, contoh 07:30.',
        ]);

        // Samakan format dulu sebelum divalidasi logikanya
        foreach ($data as $key => $value) {
            $data[$key] = PengaturanAbsensi::rapikan($value);
        }

        // ---- Validasi logika urutan waktu ----
        // Tanpa ini admin bisa mengisi jam selesai lebih awal daripada
        // jam mulai, akibatnya tidak ada seorang pun bisa absen dan
        // kelihatannya seperti sistemnya rusak.
        if ($data['jam_masuk_mulai'] >= $data['jam_masuk_selesai']) {
            throw ValidationException::withMessages([
                'jam_masuk_selesai' => 'Jam selesai absen masuk harus lebih besar daripada jam mulai.',
            ]);
        }

        if ($data['jam_pulang_mulai'] >= $data['jam_pulang_selesai']) {
            throw ValidationException::withMessages([
                'jam_pulang_selesai' => 'Jam selesai absen pulang harus lebih besar daripada jam mulai.',
            ]);
        }

        // Sesi masuk tidak boleh menabrak sesi pulang. Kalau bertumpuk,
        // mahasiswa bisa absen masuk dan langsung absen pulang di menit
        // yang sama.
        if ($data['jam_masuk_selesai'] > $data['jam_pulang_mulai']) {
            throw ValidationException::withMessages([
                'jam_pulang_mulai' => 'Jadwal absen pulang tidak boleh bertabrakan dengan jadwal absen masuk.',
            ]);
        }

        $pengaturan = PengaturanAbsensi::find(1);

        if (!$pengaturan) {
            $pengaturan     = new PengaturanAbsensi();
            $pengaturan->id = 1;
        }

        $pengaturan->fill($data);
        $pengaturan->diubah_oleh = Auth::id();
        $pengaturan->save();

        // WAJIB. Kalau cache tidak dibersihkan, jam lama akan tetap
        // dipakai sampai cache kedaluwarsa dan admin mengira
        // perubahannya tidak tersimpan.
        PengaturanAbsensi::bersihkanCache();

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengaturan jam absensi berhasil disimpan.',
            'data'    => [
                'jam_masuk_mulai'    => substr($data['jam_masuk_mulai'], 0, 5),
                'jam_masuk_selesai'  => substr($data['jam_masuk_selesai'], 0, 5),
                'jam_pulang_mulai'   => substr($data['jam_pulang_mulai'], 0, 5),
                'jam_pulang_selesai' => substr($data['jam_pulang_selesai'], 0, 5),
            ],
        ]);
    }

    /**
     * Kembalikan ke jam bawaan.
     */
    public function reset()
    {
        $pengaturan = PengaturanAbsensi::find(1);

        if (!$pengaturan) {
            $pengaturan     = new PengaturanAbsensi();
            $pengaturan->id = 1;
        }

        $pengaturan->fill(PengaturanAbsensi::DEFAULT);
        $pengaturan->diubah_oleh = Auth::id();
        $pengaturan->save();

        PengaturanAbsensi::bersihkanCache();

        return response()->json([
            'status'  => 'success',
            'message' => 'Pengaturan dikembalikan ke jam bawaan.',
        ]);
    }
}
