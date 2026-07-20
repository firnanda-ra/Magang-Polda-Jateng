<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pengaturan_absensi', function (Blueprint $table) {
            $table->id();
            $table->time('jam_masuk_mulai')->default('06:00:00');
            $table->time('jam_masuk_selesai')->default('10:00:00');
            $table->time('jam_pulang_mulai')->default('15:00:00');
            $table->time('jam_pulang_selesai')->default('20:00:00');
            $table->unsignedBigInteger('diubah_oleh')->nullable();
            $table->timestamps();
        });

        // Tabel ini sengaja hanya berisi SATU baris (id = 1).
        // Baris awal langsung diisi supaya sistem tetap jalan
        // walaupun admin belum pernah membuka halaman pengaturan.
        DB::table('pengaturan_absensi')->insert([
            'id'                 => 1,
            'jam_masuk_mulai'    => '06:00:00',
            'jam_masuk_selesai'  => '10:00:00',
            'jam_pulang_mulai'   => '15:00:00',
            'jam_pulang_selesai' => '20:00:00',
            'created_at'         => now(),
            'updated_at'         => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('pengaturan_absensi');
    }
};
