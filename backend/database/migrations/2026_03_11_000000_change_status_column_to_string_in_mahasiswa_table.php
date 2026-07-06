<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Kolom 'status' sebelumnya dibuat sebagai enum(['pending','diterima','ditolak'])
     * -- cuma 3 nilai. Padahal alur admin yang sebenarnya butuh nilai lain juga:
     * 'pengumuman_lolos', 'pengumuman_tidak_lolos', 'berkas'. Di SQLite, enum
     * diterjemahkan jadi CHECK constraint, jadi begitu ada yang coba set status
     * ke nilai di luar 3 itu, SQLite menolak (Integrity constraint violation).
     *
     * Solusinya: ganti jadi string bebas, validasi nilai yang diizinkan cukup
     * ditangani di level aplikasi (controller), bukan dipaksakan di database.
     */
    public function up(): void
    {
        Schema::table('mahasiswa', function (Blueprint $table) {
            $table->string('status')->default('pending')->change();
        });
    }

    public function down(): void
    {
        Schema::table('mahasiswa', function (Blueprint $table) {
            $table->enum('status', ['pending', 'diterima', 'ditolak'])->default('pending')->change();
        });
    }
};
