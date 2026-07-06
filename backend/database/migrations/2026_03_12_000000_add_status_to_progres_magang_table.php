<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Kolom 'status' sebelumnya gak pernah dibuat di migration awal
     * padahal ProgresController::store() udah nyoba nyimpen ke situ dari
     * awal -- makanya insert selalu gagal dengan "Unknown column 'status'".
     */
    public function up(): void
    {
        Schema::table('progres_magang', function (Blueprint $table) {
            if (!Schema::hasColumn('progres_magang', 'status')) {
                $table->string('status')->default('Pending')->after('dokumentasi');
            }
        });
    }

    public function down(): void
    {
        Schema::table('progres_magang', function (Blueprint $table) {
            if (Schema::hasColumn('progres_magang', 'status')) {
                $table->dropColumn('status');
            }
        });
    }
};
