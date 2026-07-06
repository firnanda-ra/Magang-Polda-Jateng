<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            DivisiSeeder::class,
        ]);

        // 🔥 MahasiswaSeeder sengaja TIDAK dipanggil di sini lagi.
        // Isinya 20 mahasiswa contoh ("Mahasiswa Contoh 1" dst) yang dulunya
        // kepakai buat testing, tapi ikut nongol di halaman Laporan, Data
        // Pendaftar Baru, Notifikasi, dan grafik Analisis/Overview seolah data asli.
        // Kalau memang butuh data contoh lagi buat testing lokal, panggil manual:
        //   php artisan db:seed --class=MahasiswaSeeder
    }
    
}
