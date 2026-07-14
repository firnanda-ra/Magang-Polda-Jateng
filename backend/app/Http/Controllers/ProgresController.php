<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ProgresMagang; // Diperbaiki: Models (pakai s)
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class ProgresController extends Controller // Pastikan nama class-nya ProgresController (satu s)
{
    // Fungsi untuk menarik data logbook mahasiswa yang login
    public function index()
    {
        $user = Auth::user();
        $progres = ProgresMagang::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $progres
        ]);
    }

    // Fungsi untuk menyimpan kegiatan baru
    public function store(Request $request) 
    {
        $request->validate([
            'kegiatan' => 'required|string',
            // 🔥 Sebelumnya cuma nerima gambar (jpg/jpeg/png) maks 2MB.
            // Sekarang juga nerima file dokumen umum & zip, maks 10MB.
            'dokumentasi' => 'nullable|file|mimes:jpg,jpeg,png,pdf,doc,docx,zip,rar|max:10240'
        ]);

        $fileName = null;

        if ($request->hasFile('dokumentasi')) {
            $file = $request->file('dokumentasi');
            // Beri nama unik agar tidak tertimpa
            $fileName = time() . '_progres_' . Auth::id() . '.' . $file->getClientOriginalExtension();
            // Simpan ke folder public/progres
            $file->storeAs('public/progres', $fileName);
        }

        $progres = ProgresMagang::create([
            'user_id' => Auth::id(),
            'kegiatan' => $request->kegiatan,
            'dokumentasi' => $fileName,
            'status' => 'Pending' // Status default
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Progres berhasil disimpan',
            'data' => $progres
        ]);
    }

    // 🔥 Sebelumnya gak ada endpoint admin sama sekali buat lihat/konfirmasi
    // progres mahasiswa -- jadi status "Pending" gak akan pernah bisa berubah
    // ke "On Progress"/"Done" oleh siapapun. Ini melengkapi bagian yang hilang.
    public function adminIndex()
    {
        $progres = ProgresMagang::with('user.mahasiswa')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($p) {
                return [
                    'id' => $p->id,
                    'nama' => $p->user->mahasiswa->nama ?? $p->user->name ?? '-',
                    'divisi' => $p->user->mahasiswa->divisi ?? '-',
                    'kegiatan' => $p->kegiatan,
                    'dokumentasi' => $p->dokumentasi,
                    'status' => $p->status,
                    'created_at' => $p->created_at,
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $progres
        ]);
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:Pending,On Progress,Done,Ditolak',
        ]);

        $progres = ProgresMagang::findOrFail($id);
        $progres->update(['status' => $request->status]);

        return response()->json([
            'success' => true,
            'message' => 'Status progres berhasil diperbarui'
        ]);
    }

    // 🔥 Admin bisa hapus laporan progres -- dipakai kalau ada laporan yang
    // keliru/spam/duplikat, atau buat kebutuhan testing.
    public function destroy($id)
    {
        $progres = ProgresMagang::findOrFail($id);

        if ($progres->dokumentasi) {
            Storage::delete('public/progres/' . $progres->dokumentasi);
        }

        $progres->delete();

        return response()->json([
            'success' => true,
            'message' => 'Laporan progres berhasil dihapus'
        ]);
    }
}