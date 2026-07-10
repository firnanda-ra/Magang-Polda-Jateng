<?php

namespace App\Http\Controllers;

use App\Models\Mahasiswa;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Mail;
use App\Mail\AkunAnggotaMail;
use App\Models\Divisi;

class MahasiswaController extends Controller
{

/* =================================
REGISTER PESERTA
================================= */

public function registerPeserta(Request $request)
{
    $user = Auth::user();

    $request->merge([
    'anggota' => $request->anggota ?? []
]);

    $validator = Validator::make($request->all(), [
        'nama' => 'required|string',
        'email' => 'required|email',
        'nim' => 'required|string',
        'universitas' => 'required|string',
        'jurusan' => 'required|string',
        'tgl_mulai' => 'required|date',
        'tgl_selesai' => 'required|date',
        'divisi' => 'required|string',
        'tipe' => 'required|in:individu,kelompok',

        'anggota' => 'nullable|array',
        'anggota.*.nama' => 'required_if:tipe,kelompok|string',
        'anggota.*.email' => 'required_if:tipe,kelompok|email',
        'anggota.*.nim' => 'required_if:tipe,kelompok|string',
        'anggota.*.tgl_lahir' => 'required_if:tipe,kelompok|date',
        'anggota.*.universitas' => 'required_if:tipe,kelompok|string',
        'anggota.*.jurusan' => 'required_if:tipe,kelompok|string',
        'anggota.*.cv' => 'nullable|file|mimes:pdf|max:5120',
        'anggota.*.surat_pengantar' => 'nullable|file|mimes:pdf|max:5120',
        'anggota.*.proposal' => 'nullable|file|mimes:pdf|max:5120',

        // 🔥 sebelumnya file2 ini gak divalidasi & gak pernah disimpan sama sekali
        'cv' => 'required|file|mimes:pdf|max:5120',
        'surat_pengantar' => 'required|file|mimes:pdf|max:5120',
        'proposal' => 'required|file|mimes:pdf|max:5120',
    ]);

    if ($validator->fails()) {
        return response()->json([
            'success'=>false,
            'errors'=>$validator->errors()
        ],400);
    }

    try{

        $divisi = Divisi::where('nama_divisi',$request->divisi)->first();

        if(!$divisi){
            return response()->json([
                'success'=>false,
                'message'=>'Divisi tidak ditemukan'
            ],404);
        }

        $jumlahAnggota = count($request->anggota ?? []);
        $totalPeserta = 1 + $jumlahAnggota;

        if($divisi->sisa_kuota < $totalPeserta){
            return response()->json([
                'success'=>false,
                'message'=>'Kuota divisi tidak mencukupi'
            ],400);
        }

        // 🔥 Kuota BELUM dikurangi di sini. Kuota baru benar-benar dikurangi
        // saat admin approve (lolos seleksi awal) di AdminPendaftarController.
        // Alasannya: kalau dikurangi di sini, pendaftar yang ujung-ujungnya
        // ditolak admin akan tetap "menghabiskan" kuota orang lain secara permanen.
        // Validasi di atas tetap dipertahankan supaya user gak bisa kirim
        // pendaftaran ke divisi yang kuotanya sudah keburu habis duluan.

        // 🔥 Simpan file berkas ke storage/app/public/berkas, dan simpan PATH-nya
        // (bukan file-nya) ke kolom berkas_cv/proposal_magang/surat_pengantar.
        // Kalau mahasiswa ini submit ulang (updateOrCreate) tanpa upload file baru,
        // file lama yang sudah ada tetap dipertahankan (gak ditimpa jadi kosong).
        $mahasiswaLama = Mahasiswa::where('user_id', $user->id)->first();

        $cvPath = $mahasiswaLama->berkas_cv ?? null;
        if ($request->hasFile('cv')) {
            $cvPath = $request->file('cv')->store('berkas', 'public');
        }

        $suratPath = $mahasiswaLama->surat_pengantar ?? null;
        if ($request->hasFile('surat_pengantar')) {
            $suratPath = $request->file('surat_pengantar')->store('berkas', 'public');
        }

        $proposalPath = $mahasiswaLama->proposal_magang ?? null;
        if ($request->hasFile('proposal')) {
            $proposalPath = $request->file('proposal')->store('berkas', 'public');
        }

        DB::beginTransaction();

        $mahasiswa = Mahasiswa::updateOrCreate(
            ['user_id'=>$user->id],
            [
                'nama'=>$request->nama,
                'email'=>$request->email,
                'nim'=>$request->nim,
                'universitas'=>$request->universitas,
                'fakultas'=>$request->fakultas,
                'jurusan'=>$request->jurusan,
                'tempat_lahir'=>$request->tempat_lahir,
                'tanggal_lahir'=>$request->tanggal_lahir,
                'no_hp'=>$request->no_hp,
                'instagram'=>$request->instagram,
                'divisi'=>$request->divisi,
                'rekomendasi'=>$request->rekomendasi,
                'tgl_mulai'=>$request->tgl_mulai,
                'tgl_selesai'=>$request->tgl_selesai,
                'tipe'=>$request->tipe,
                'peran'=>$request->tipe === 'kelompok' ? 'ketua' : null,
                'status'=>'pending',
                'berkas_cv'=>$cvPath,
                'surat_pengantar'=>$suratPath,
                'proposal_magang'=>$proposalPath,
                // 🔥 wajah_terdaftar TIDAK di-set true di sini lagi. Scan wajah
                // sekarang dipisah dari alur pendaftaran -- baru dilakukan pas
                // user (ketua ATAU anggota, sama-sama) pertama kali mau absen,
                // lewat halaman "Daftarkan Wajah". Defaultnya false dari kolom
                // database, konsisten buat semua orang.
            ]
        );

        if($request->tipe === 'kelompok' && $request->anggota){

            DB::table('anggota_kelompok')
                ->where('mahasiswa_id',$mahasiswa->id)
                ->delete();

            foreach($request->anggota as $index=>$anggotaData){

                $existingUser = User::where('email',$anggotaData['email'])->first();

                if(!$existingUser){

                    // 🔥 Password acak yang aman (bukan nama depan yang gampang ditebak),
                    // dan langsung dikirim ke email anggota supaya mereka tau cara login.
                    // Sebelumnya: password = nama depan, dan gak pernah diberitahu ke
                    // anggotanya sama sekali -> anggota gak akan pernah bisa login.
                    $passwordAsli = Str::random(8);

                    $newUser = User::create([
                        'name'=>$anggotaData['nama'],
                        'email'=>$anggotaData['email'],
                        'password'=>Hash::make($passwordAsli),
                        'role'=>'mahasiswa'
                    ]);

                    $userId = $newUser->id;

                    try {
                        Mail::to($anggotaData['email'])->send(
                            new AkunAnggotaMail(
                                $anggotaData['nama'],
                                $anggotaData['email'],
                                $passwordAsli,
                                $request->nama,
                                $request->divisi
                            )
                        );
                    } catch (\Exception $e) {
                        // gagal kirim email gak boleh gagalin keseluruhan pendaftaran,
                        // cukup dicatat di log supaya bisa dicek manual nanti
                        \Illuminate\Support\Facades\Log::error('Gagal kirim email akun anggota: '.$e->getMessage());
                    }

                }else{
                    $userId = $existingUser->id;
                }

                DB::table('anggota_kelompok')->insert([
                    'mahasiswa_id'=>$mahasiswa->id,
                    'nama'=>$anggotaData['nama'],
                    'email'=>$anggotaData['email'],
                    'nim'=>$anggotaData['nim'],
                    'tgl_lahir'=>$anggotaData['tgl_lahir'],
                    'universitas'=>$anggotaData['universitas'],
                    'jurusan'=>$anggotaData['jurusan'],
                    'user_id'=>$userId,
                    // 🔥 berkas milik anggota ini sendiri (bukan berkas ketua),
                    // dikirim dari frontend sebagai anggota[$index][cv] dst.
                    'berkas_cv'=>$request->hasFile("anggota.$index.cv")
                        ? $request->file("anggota.$index.cv")->store('berkas', 'public')
                        : null,
                    'proposal_magang'=>$request->hasFile("anggota.$index.proposal")
                        ? $request->file("anggota.$index.proposal")->store('berkas', 'public')
                        : null,
                    'surat_pengantar'=>$request->hasFile("anggota.$index.surat_pengantar")
                        ? $request->file("anggota.$index.surat_pengantar")->store('berkas', 'public')
                        : null,
                    'created_at'=>now(),
                    'updated_at'=>now(),
                ]);
            }
        }

        DB::commit();

        return response()->json([
            'success'=>true,
            'message'=>'Pendaftaran berhasil',
            'data'=>$mahasiswa
        ]);

    }catch(\Exception $e){

        DB::rollBack();

        return response()->json([
            'success'=>false,
            'message'=>'Server error: '.$e->getMessage()
        ],500);

    }
}


/* =================================
GET PROFILE
================================= */

public function getProfile(Request $request)
{
    $user = Auth::user();

    $mahasiswa = Mahasiswa::where('user_id', $user->id)->first();

    if ($mahasiswa) {
        return response()->json([
            'status' => 'success',
            'data' => $mahasiswa,
            'user_id' => $user->id,
            'akun' => ['nama' => $user->name, 'email' => $user->email],
        ]);
    }

    // 🔥 Walau belum pernah daftar (belum ada Mahasiswa), tetap kirim email
    // akun -- dipakai buat auto-isi field Email di tab Data Diri, biar user
    // gak perlu ngetik ulang email yang sama kayak pas bikin akun.
    return response()->json([
        'status' => 'user_only',
        'user_id' => $user->id,
        'data' => null,
        'akun' => ['nama' => $user->name, 'email' => $user->email],
    ]);
}

/**
 * 🔥 Dipanggil dari halaman "Daftarkan Wajah" (khusus anggota kelompok yang
 * belum pernah scan wajah pas pendaftaran, karena yang isi form cuma ketua).
 * Endpoint ini dipanggil SETELAH ai-service berhasil menyimpan wajahnya.
 */
public function tandaiWajahTerdaftar(Request $request)
{
    $user = Auth::user();

    $mahasiswa = Mahasiswa::where('user_id', $user->id)->first();

    if (!$mahasiswa) {
        return response()->json([
            'status' => 'error',
            'message' => 'Data mahasiswa tidak ditemukan untuk akun ini.'
        ], 404);
    }

    $mahasiswa->update(['wajah_terdaftar' => true]);

    return response()->json([
        'status' => 'success',
        'message' => 'Wajah berhasil ditandai sebagai terdaftar.'
    ]);
}


/* =================================
UPDATE PROFILE
================================= */

public function updateProfile(Request $request)
{
    $user = Auth::user();

    $validator = Validator::make($request->all(), [
        'nama'  => 'required|string',
        'email' => 'required|email',
        'foto'  => 'nullable|image|mimes:jpeg,png,jpg|max:2048',
    ]);

    if ($validator->fails()) {
        return response()->json(['status'=>'error','errors'=>$validator->errors()],400);
    }

    $mahasiswa = Mahasiswa::updateOrCreate(
        ['user_id'=>$user->id],
        $request->except(['foto'])
    );

    if($request->hasFile('foto')){

        if($mahasiswa->foto){
            Storage::delete('public/fotos/'.$mahasiswa->foto);
        }

        $file = $request->file('foto');
        $fileName = time().'_profile_'.$user->id.'.'.$file->getClientOriginalExtension();

        $file->storeAs('public/fotos',$fileName);

        $mahasiswa->update([
            'foto_profil'=>$fileName
        ]);
    }

    return response()->json([
        'status'=>'success',
        'message'=>'Profil berhasil disimpan',
        'data'=>$mahasiswa
    ]);
}


/* =================================
DOWNLOAD FILE
================================= */

public function downloadFile($folder = null,$filename = null)
{
    $user = Auth::user();

    $mahasiswa = Mahasiswa::where('user_id',$user->id)->first();

    if($mahasiswa && $mahasiswa->status == 'diterima' && $mahasiswa->surat_balasan){

        $path = storage_path("app/public/surat_balasan/{$mahasiswa->surat_balasan}");

        return response()->download($path);
    }

    return response()->json([
        'message'=>'Surat belum tersedia'
    ],403);
}

}