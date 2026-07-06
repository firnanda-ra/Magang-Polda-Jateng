<?php

namespace App\Http\Controllers;

use App\Models\Mahasiswa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class TugasAkhirController extends Controller
{
    /**
     * Cek apakah mahasiswa yang login sudah pernah upload tugas akhir.
     * Dipakai frontend buat nampilin status + divisi otomatis (bukan dropdown).
     */
    public function punyaSaya()
    {
        $user = Auth::user();

        $mahasiswa = Mahasiswa::where('user_id', $user->id)->first();

        $tugas = DB::table('tugas_akhir')
            ->where('user_id', $user->id)
            ->latest()
            ->first();

        return response()->json([
            'status' => 'success',
            'divisi' => $mahasiswa->divisi ?? null,
            'tugas'  => $tugas,
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();

        $mahasiswa = Mahasiswa::where('user_id', $user->id)->first();

        if (!$mahasiswa || $mahasiswa->status !== 'diterima') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Hanya mahasiswa yang berstatus diterima yang bisa mengumpulkan tugas akhir.'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'file_tugas' => 'required|file|mimes:pdf,doc,docx,zip,rar,jpg,jpeg,png|max:20480',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'errors' => $validator->errors()
            ], 400);
        }

        // 🔥 Divisi diambil OTOMATIS dari data mahasiswa yang login, bukan
        // dipilih manual -- soalnya divisi mahasiswa udah tetap sejak
        // diterima, gak masuk akal kalau mereka pilih ulang sendiri.
        $path = $request->file('file_tugas')->store('tugas-akhir', 'public');

        $tugas = DB::table('tugas_akhir')->insert([
            'user_id'    => $user->id,
            'divisi'     => $mahasiswa->divisi,
            'file_tugas' => $path,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Tugas akhir berhasil diupload.'
        ]);
    }
}
