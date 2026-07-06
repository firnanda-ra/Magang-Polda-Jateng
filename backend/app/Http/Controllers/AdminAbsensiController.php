<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminAbsensiController extends Controller
{
    /**
     * Daftar absensi SEMUA mahasiswa (bukan cuma milik satu user seperti
     * AbsensiController::getRiwayat yang dipakai di sisi mahasiswa).
     * Bisa difilter tanggal & dicari nama/divisi.
     */
    public function index(Request $request)
    {
        $query = DB::table('absensi')
            ->join('mahasiswa', 'mahasiswa.user_id', '=', 'absensi.user_id')
            ->whereNull('mahasiswa.deleted_at')
            ->select(
                'absensi.id',
                'absensi.tanggal',
                'absensi.jam_masuk',
                'absensi.jam_pulang',
                'absensi.status',
                'mahasiswa.nama',
                'mahasiswa.divisi'
            )
            ->orderBy('absensi.tanggal', 'desc');

        // Filter tanggal (tombol "Pilih Tgl" di frontend)
        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('absensi.tanggal', [
                $request->start_date,
                $request->end_date,
            ]);
        }

        // Pencarian nama / divisi
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('mahasiswa.nama', 'like', "%{$search}%")
                  ->orWhere('mahasiswa.divisi', 'like', "%{$search}%");
            });
        }

        $data = $query->get();

        return response()->json([
            'status' => 'success',
            'data'   => $data
        ]);
    }
}
