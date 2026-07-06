<?php

namespace App\Listeners;

use App\Events\MahasiswaStatusUpdated;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use App\Mail\StatusMahasiswaMail;

class SendStatusNotification implements ShouldQueue
{
    use InteractsWithQueue;

    public function handle(MahasiswaStatusUpdated $event)
    {
        $mahasiswa = $event->mahasiswa;

        // 🔥 email tujuan: dari kolom email mahasiswa sendiri, atau dari
        // akun user-nya kalau ada. Kalau dua-duanya gak ada, jangan coba kirim
        // sama sekali (daripada error null->email).
        $tujuan = $mahasiswa->email ?? $mahasiswa->user?->email ?? null;

        if (!$tujuan) {
            Log::warning('Gagal kirim email status: tidak ada alamat email untuk mahasiswa id ' . $mahasiswa->id);
            return;
        }

        try {
            Mail::to($tujuan)->queue(new StatusMahasiswaMail($mahasiswa));
        } catch (\Exception $e) {
            // 🔥 Gagal kirim email (misal SMTP di .env belum diset/salah)
            // TIDAK BOLEH bikin proses approve/reject/dst ikut gagal.
            // Sebelumnya ini gak di-try-catch, jadi kalau Mail error, seluruh
            // request approve/reject ikut kena 500 "Server Error" dan
            // transaksinya di-rollback (kuota gak jadi kepotong, status gak
            // jadi berubah), padahal aksinya sendiri seharusnya tetap berhasil.
            Log::error('Gagal kirim email status ke ' . $tujuan . ': ' . $e->getMessage());
        }
    }
}