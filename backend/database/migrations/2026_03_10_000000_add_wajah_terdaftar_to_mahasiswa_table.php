<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mahasiswa', function (Blueprint $table) {
            // 🔥 Penanda apakah user ini sudah pernah mendaftarkan wajahnya ke
            // ai-service. Dibutuhkan karena data wajah asli disimpan di
            // ai-service (file .pkl), bukan di database Laravel — kolom ini
            // cuma jadi "penanda" di sisi Laravel supaya tau kapan harus
            // mengarahkan user untuk mendaftarkan wajah dulu sebelum absen.
            $table->boolean('wajah_terdaftar')->default(false)->after('foto');
        });
    }

    public function down(): void
    {
        Schema::table('mahasiswa', function (Blueprint $table) {
            $table->dropColumn('wajah_terdaftar');
        });
    }
};
