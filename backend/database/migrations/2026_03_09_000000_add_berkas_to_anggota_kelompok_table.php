<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('anggota_kelompok', function (Blueprint $table) {
            // 🔥 Dicek dulu satu-satu sebelum nambahin -- soalnya sebelumnya
            // migration ini sempat gagal di tengah jalan (kolom 'berkas_cv'
            // sempat kebuat tapi Laravel gak nyatet migration ini "selesai"),
            // jadi kalau dijalanin ulang tanpa pengecekan ini, bakal error lagi
            // "Duplicate column name".
            if (!Schema::hasColumn('anggota_kelompok', 'berkas_cv')) {
                $table->string('berkas_cv')->nullable()->after('jurusan');
            }

            if (!Schema::hasColumn('anggota_kelompok', 'proposal_magang')) {
                $table->string('proposal_magang')->nullable()->after('berkas_cv');
            }

            if (!Schema::hasColumn('anggota_kelompok', 'surat_pengantar')) {
                $table->string('surat_pengantar')->nullable()->after('proposal_magang');
            }
        });
    }

    public function down(): void
    {
        Schema::table('anggota_kelompok', function (Blueprint $table) {
            $kolom = array_filter(
                ['berkas_cv', 'proposal_magang', 'surat_pengantar'],
                fn ($k) => Schema::hasColumn('anggota_kelompok', $k)
            );

            if (!empty($kolom)) {
                $table->dropColumn($kolom);
            }
        });
    }
};