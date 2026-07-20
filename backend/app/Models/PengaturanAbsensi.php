<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class PengaturanAbsensi extends Model
{
    protected $table = 'pengaturan_absensi';

    protected $fillable = [
        'jam_masuk_mulai',
        'jam_masuk_selesai',
        'jam_pulang_mulai',
        'jam_pulang_selesai',
        'diubah_oleh',
    ];

    public const CACHE_KEY = 'pengaturan_absensi';

    /**
     * Nilai cadangan kalau tabel belum dimigrasi atau barisnya terhapus.
     * Sistem tetap jalan pakai jam lama, tidak sampai error.
     */
    public const DEFAULT = [
        'jam_masuk_mulai'    => '06:00:00',
        'jam_masuk_selesai'  => '10:00:00',
        'jam_pulang_mulai'   => '15:00:00',
        'jam_pulang_selesai' => '20:00:00',
    ];

    /**
     * Ambil pengaturan yang sedang aktif. Hasilnya disimpan di cache
     * supaya tidak query database setiap kali ada mahasiswa absen.
     */
    public static function ambil(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, function () {
            try {
                $row = self::find(1);
            } catch (\Exception $e) {
                return self::DEFAULT;
            }

            if (!$row) {
                return self::DEFAULT;
            }

            return [
                'jam_masuk_mulai'    => self::rapikan($row->jam_masuk_mulai),
                'jam_masuk_selesai'  => self::rapikan($row->jam_masuk_selesai),
                'jam_pulang_mulai'   => self::rapikan($row->jam_pulang_mulai),
                'jam_pulang_selesai' => self::rapikan($row->jam_pulang_selesai),
            ];
        });
    }

    public static function bersihkanCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * Samakan format jadi H:i:s.
     *
     * Ini penting: <input type="time"> di React cuma mengirim "07:30",
     * sedangkan Carbon::now()->toTimeString() menghasilkan "07:30:00".
     * Perbandingan jam di controller dilakukan antar string, jadi kalau
     * panjangnya beda hasilnya bisa salah.
     */
    public static function rapikan($jam): string
    {
        if ($jam instanceof \DateTimeInterface) {
            return $jam->format('H:i:s');
        }

        return date('H:i:s', strtotime((string) $jam));
    }
}
