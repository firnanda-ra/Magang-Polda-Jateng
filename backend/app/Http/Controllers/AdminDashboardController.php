<?php

namespace App\Http\Controllers;

use App\Models\Mahasiswa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    public function index(Request $request)
{
    $startDate = $request->query('start_date');
    $endDate = $request->query('end_date');

    $query = Mahasiswa::query();

    if ($startDate && $endDate) {
        $query->whereBetween('created_at', [
            $startDate . " 00:00:00",
            $endDate . " 23:59:59"
        ]);
    }

    // cards
    $cards = [
        'pendaftar' => (clone $query)->where('status', 'pending')->count(),
        'aktif'     => (clone $query)->where('status', 'diterima')->count(),
        'instansi'  => (clone $query)->distinct('universitas')->count('universitas'),
        'nilai'     => round((clone $query)->avg('nilai') ?? 0, 1),
    ];

    // grafik pendaftaran per bulan
    $charts = (clone $query)
        ->select(
            DB::raw("DATE_FORMAT(created_at,'%b') as bulan"),
            DB::raw("count(*) as jumlah")
        )
        ->groupBy("bulan")
        ->orderByRaw("MIN(created_at)")
        ->get();

    // 🔥 grafik predikat (A/B/C) per bulan, dikelompokkan berdasarkan bulan
    // selesai magang. A = nilai >= 85, B = 70-84, C = < 70.
    $predikatChart = Mahasiswa::where('status', 'diterima')
        ->whereNotNull('nilai')
        ->whereNotNull('tgl_selesai')
        ->select(
            DB::raw("DATE_FORMAT(tgl_selesai,'%b') as bulan"),
            DB::raw("MIN(tgl_selesai) as urutan"),
            DB::raw("SUM(CASE WHEN nilai >= 85 THEN 1 ELSE 0 END) as a"),
            DB::raw("SUM(CASE WHEN nilai >= 70 AND nilai < 85 THEN 1 ELSE 0 END) as b"),
            DB::raw("SUM(CASE WHEN nilai < 70 THEN 1 ELSE 0 END) as c")
        )
        ->groupBy("bulan")
        ->orderBy("urutan")
        ->get(['bulan', 'a', 'b', 'c']);

    // 🔥 sebaran asal kampus mahasiswa (buat peta)
    $asalKampus = Mahasiswa::select('universitas', DB::raw('count(*) as jumlah'))
        ->whereNotNull('universitas')
        ->groupBy('universitas')
        ->orderByDesc('jumlah')
        ->get();

    // 🔥 Mahasiswa terbaru -- sebelumnya nampilin SEMUA status (termasuk
    // yang masih "pending", belum diproses admin sama sekali), padahal
    // widget ini maksudnya "Mahasiswa Magang Baru" yang udah resmi diterima.
    $recent = Mahasiswa::with("user")
        ->where('status', 'diterima')
        ->latest()
        ->limit(5)
        ->get();

    return response()->json([
        "cards" => $cards,
        "charts" => $charts,
        "predikat_chart" => $predikatChart,
        "asal_kampus" => $asalKampus,
        "recent_students" => $recent
    ]);
}
}