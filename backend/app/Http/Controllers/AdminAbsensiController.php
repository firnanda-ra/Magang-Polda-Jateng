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
                'mahasiswa.id as mahasiswa_id',
                'mahasiswa.nama',
                'mahasiswa.divisi',
                'mahasiswa.wajah_terdaftar'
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

    /**
     * 🔥 Rekap absensi PER MAHASISWA (1 orang = 1 baris).
     * Dipakai di tabel utama halaman Absensi biar gak kepanjangan --
     * detail per tanggalnya dipindah ke halaman detail (riwayatMahasiswa).
     */
    public function rekap(Request $request)
    {
        $query = DB::table('mahasiswa')
            ->leftJoin('absensi', function ($join) use ($request) {
                $join->on('absensi.user_id', '=', 'mahasiswa.user_id');

                // Filter tanggal ditaruh di JOIN, bukan WHERE, supaya
                // mahasiswa yang belum pernah absen di periode itu
                // tetap muncul (total 0), gak hilang dari daftar.
                if ($request->filled('start_date') && $request->filled('end_date')) {
                    $join->whereBetween('absensi.tanggal', [
                        $request->start_date,
                        $request->end_date,
                    ]);
                }
            })
            ->whereNull('mahasiswa.deleted_at')
            ->where('mahasiswa.status', 'diterima')
            ->select(
                'mahasiswa.id as mahasiswa_id',
                'mahasiswa.nama',
                'mahasiswa.divisi',
                'mahasiswa.wajah_terdaftar',
                DB::raw('COUNT(absensi.id) as total_absen'),
                DB::raw("SUM(CASE WHEN absensi.status = 'Hadir' THEN 1 ELSE 0 END) as total_hadir"),
                DB::raw('MAX(absensi.tanggal) as absen_terakhir')
            )
            ->groupBy(
                'mahasiswa.id',
                'mahasiswa.nama',
                'mahasiswa.divisi',
                'mahasiswa.wajah_terdaftar'
            )
            ->orderBy('mahasiswa.nama');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('mahasiswa.nama', 'like', "%{$search}%")
                  ->orWhere('mahasiswa.divisi', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'status' => 'success',
            'data'   => $query->get(),
        ]);
    }

    /**
     * 🔥 Riwayat absensi 1 mahasiswa (per tanggal). Dipakai halaman
     * detail /admin/absensi/{mahasiswaId}. Edit & hapus per baris
     * tetap pakai endpoint update() dan destroy() di bawah.
     */
    public function riwayatMahasiswa(Request $request, $mahasiswaId)
    {
        $mahasiswa = DB::table('mahasiswa')
            ->whereNull('deleted_at')
            ->where('id', $mahasiswaId)
            ->select('id', 'user_id', 'nama', 'divisi', 'wajah_terdaftar')
            ->first();

        if (!$mahasiswa) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Mahasiswa tidak ditemukan',
            ], 404);
        }

        $query = DB::table('absensi')
            ->where('user_id', $mahasiswa->user_id)
            ->select('id', 'tanggal', 'jam_masuk', 'jam_pulang', 'status')
            ->orderBy('tanggal', 'desc');

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('tanggal', [
                $request->start_date,
                $request->end_date,
            ]);
        }

        return response()->json([
            'status'    => 'success',
            'mahasiswa' => $mahasiswa,
            'data'      => $query->get(),
        ]);
    }

    /**
     * 🔥 Admin bisa ubah jam_masuk/jam_pulang secara manual -- dipakai
     * buat koreksi kalau ada presensi yang keliru, atau buat kebutuhan
     * testing. Data mahasiswa sendiri TETAP gak bisa ubah data ini
     * (dikunci di sisi mereka), cuma admin yang punya akses ini.
     */
    public function update(Request $request, $id)
    {
        $request->validate([
            'jam_masuk'  => 'nullable|date_format:H:i:s',
            'jam_pulang' => 'nullable|date_format:H:i:s',
        ]);

        $absen = DB::table('absensi')->where('id', $id)->first();

        if (!$absen) {
            return response()->json(['status' => 'error', 'message' => 'Data presensi tidak ditemukan'], 404);
        }

        DB::table('absensi')->where('id', $id)->update([
            'jam_masuk'  => $request->jam_masuk,
            'jam_pulang' => $request->jam_pulang,
            'updated_at' => now(),
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data presensi berhasil diperbarui'
        ]);
    }

    /**
     * 🔥 Hapus 1 baris presensi -- dipakai admin buat "reset" presensi
     * hari itu (misal biar mahasiswa yang bersangkutan bisa absen ulang),
     * atau buat menghapus data uji coba/testing.
     */
    public function destroy($id)
    {
        $absen = DB::table('absensi')->where('id', $id)->first();

        if (!$absen) {
            return response()->json(['status' => 'error', 'message' => 'Data presensi tidak ditemukan'], 404);
        }

        DB::table('absensi')->where('id', $id)->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data presensi berhasil dihapus'
        ]);
    }
}