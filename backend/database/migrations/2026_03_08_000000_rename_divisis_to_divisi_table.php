<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Rename tabel 'divisis' jadi 'divisi'.
     *
     * Migration ini aman dijalankan di kondisi apapun:
     * - Kalau database kamu masih punya tabel lama 'divisis' -> di-rename jadi 'divisi'.
     * - Kalau database kamu baru di-migrate dari awal (migrate:fresh) -> tabel
     *   'divisi' sudah langsung dibuat dengan nama benar dari migration awal,
     *   jadi migration ini otomatis dilewati (gak ada 'divisis' buat di-rename).
     */
    public function up(): void
    {
        if (Schema::hasTable('divisis') && !Schema::hasTable('divisi')) {
            Schema::rename('divisis', 'divisi');
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('divisi') && !Schema::hasTable('divisis')) {
            Schema::rename('divisi', 'divisis');
        }
    }
};
