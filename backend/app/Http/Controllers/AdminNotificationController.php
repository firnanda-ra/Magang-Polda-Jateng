<?php

namespace App\Http\Controllers;

use App\Models\Mahasiswa;
use Carbon\Carbon;

class AdminNotificationController extends Controller
{
    public function index()
    {
        // 🔔 Notifikasi "Pendaftar Baru" — 5 pendaftar terbaru yang masih pending review
        $pendaftarBaru = Mahasiswa::with('user')
            ->where('status', 'pending')
            ->latest()
            ->limit(5)
            ->get()
            ->map(function ($p) {
                return [
                    'id'          => 'pendaftar-' . $p->id,
                    'type'        => 'pendaftar',
                    'title'       => 'Pendaftar Baru',
                    'description' => ($p->user->name ?? $p->nama ?? 'Seseorang') .
                        ' dari ' . $p->universitas . ' telah mendaftar magang di divisi ' . $p->divisi . '.',
                    'time'        => $p->created_at->diffForHumans(),
                    'actionLabel' => 'Lihat Detail',
                    'sortTime'    => $p->created_at,
                ];
            });

        // 🔔 Notifikasi "Peringatan Deadline" — mahasiswa diterima, magangnya berakhir
        // dalam 7 hari ke depan, tapi belum dikasih nilai akhir
        $peringatanDeadline = Mahasiswa::where('status', 'diterima')
            ->whereNotNull('tgl_selesai')
            ->whereNull('nilai')
            ->whereBetween('tgl_selesai', [Carbon::now(), Carbon::now()->addDays(7)])
            ->orderBy('tgl_selesai')
            ->limit(5)
            ->get()
            ->map(function ($m) {
                $sisaHari = Carbon::now()->diffInDays(Carbon::parse($m->tgl_selesai), false);

                return [
                    'id'          => 'deadline-' . $m->id,
                    'type'        => 'peringatan',
                    'title'       => 'Peringatan Deadline',
                    'description' => 'Masa magang ' . $m->nama . ' - ' . $m->divisi .
                        ' akan berakhir dalam ' . max($sisaHari, 0) . ' hari. Segera lakukan penilaian akhir.',
                    'time'        => Carbon::parse($m->tgl_selesai)->diffForHumans(),
                    'actionLabel' => 'Tindak Lanjut',
                    'sortTime'    => Carbon::parse($m->tgl_selesai),
                ];
            });

        $notifications = $pendaftarBaru
            ->concat($peringatanDeadline)
            ->sortByDesc('sortTime')
            ->values()
            ->map(function ($n) {
                unset($n['sortTime']);
                return $n;
            });

        return response()->json([
            'status' => 'success',
            'data'   => $notifications
        ]);
    }
}