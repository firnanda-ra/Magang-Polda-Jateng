<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Kolom ini buat bedain baris Mahasiswa yang beneran hasil PENDAFTARAN
     * (ketua kelompok, atau individu) vs baris yang OTOMATIS dibuat sistem
     * buat tiap anggota kelompok pas admin klik "Terima" -- sebelumnya
     * kedua jenis ini gak dibedain sama sekali, jadi anggota ikut nongol
     * di tabel "Data Pendaftar Baru" seolah mereka daftar sendiri-sendiri,
     * padahal cuma "dititipkan" namanya oleh ketua.
     *
     * null    = individu (daftar sendiri)
     * ketua   = ketua kelompok (beneran ngisi form pendaftaran)
     * anggota = dibuat otomatis pas ketua diterima, BUKAN pendaftar baru
     */
    public function up(): void
    {
        Schema::table('mahasiswa', function (Blueprint $table) {
            if (!Schema::hasColumn('mahasiswa', 'peran')) {
                $table->string('peran')->nullable()->after('tipe');
            }
        });
    }

    public function down(): void
    {
        Schema::table('mahasiswa', function (Blueprint $table) {
            if (Schema::hasColumn('mahasiswa', 'peran')) {
                $table->dropColumn('peran');
            }
        });
    }
};
