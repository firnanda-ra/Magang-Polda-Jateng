<?php

namespace App\Http\Controllers;

use App\Models\Mahasiswa;
use App\Models\Kelompok;
use App\Models\Divisi;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Mail;
use App\Mail\AkunAnggotaMail;
use App\Events\MahasiswaStatusUpdated;

class AdminPendaftarController extends Controller
{
    public function index(Request $request)
    {
        $query = Mahasiswa::with(['user', 'anggota'])
            ->where(function ($q) {
                // 🔥 Baris dengan peran='anggota' itu bukan pendaftar beneran --
                // itu dibuat OTOMATIS pas ketua kelompoknya di-"Terima", cuma
                // biar tiap anggota punya profil/absensi sendiri. Mereka gak
                // pernah ngisi form pendaftaran sendiri, jadi gak seharusnya
                // muncul di tabel "Data Pendaftar Baru" (bikin keliatan dobel).
                $q->whereNull('peran')->orWhere('peran', '!=', 'anggota');
            })
            ->orderBy('created_at', 'desc');

        // 🔥 Filter tanggal — tombol "Pilih Tgl" di frontend kirim start_date/end_date
        // tapi sebelumnya gak pernah dibaca di sini, jadi gak ngefek sama sekali.
        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('created_at', [
                $request->start_date . ' 00:00:00',
                $request->end_date . ' 23:59:59',
            ]);
        }

        $mahasiswa = $query->get();

        return response()->json([
            'status' => 'success',
            'data'   => $mahasiswa
        ]);
    }

    /**
     * 🔥 Lolos seleksi awal. Kuota BARU dikurangi di sini (bukan pas mahasiswa
     * kirim pendaftaran), supaya pendaftar yang ujung-ujungnya ditolak gak
     * "makan" kuota orang lain secara permanen.
     */
    public function approve($id)
    {
        return DB::transaction(function () use ($id) {

            $mahasiswa = Mahasiswa::lockForUpdate()->findOrFail($id);

            if ($mahasiswa->status === 'pengumuman_lolos' || $mahasiswa->status === 'diterima') {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Mahasiswa sudah diproses sebelumnya'
                ], 400);
            }

            $divisi = Divisi::where('nama_divisi', $mahasiswa->divisi)
                ->lockForUpdate()
                ->first();

            if (!$divisi) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Divisi tidak ditemukan'
                ], 404);
            }

            $jumlahAnggota = DB::table('anggota_kelompok')
                ->where('mahasiswa_id', $mahasiswa->id)
                ->count();

            $totalPeserta = 1 + $jumlahAnggota;

            if ($divisi->sisa_kuota < $totalPeserta) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Kuota divisi tidak lagi mencukupi'
                ], 400);
            }

            $divisi->decrement('sisa_kuota', $totalPeserta);

            $mahasiswa->update(['status' => 'pengumuman_lolos']);

            event(new MahasiswaStatusUpdated($mahasiswa));

            return response()->json([
                'status'  => 'success',
                'message' => 'Mahasiswa berhasil disetujui, menunggu konfirmasi berkas'
            ]);
        });
    }

    /**
     * 🔥 Kalau sebelumnya sudah sempat lolos (kuota sudah kepotong),
     * kuotanya dikembalikan lagi di sini.
     */
    public function reject($id)
    {
        return DB::transaction(function () use ($id) {

            $mahasiswa = Mahasiswa::lockForUpdate()->findOrFail($id);

            if (in_array($mahasiswa->status, ['pengumuman_lolos', 'berkas', 'diterima'])) {

                $divisi = Divisi::where('nama_divisi', $mahasiswa->divisi)
                    ->lockForUpdate()
                    ->first();

                if ($divisi) {
                    $jumlahAnggota = DB::table('anggota_kelompok')
                        ->where('mahasiswa_id', $mahasiswa->id)
                        ->count();

                    $divisi->increment('sisa_kuota', 1 + $jumlahAnggota);
                }
            }

            $mahasiswa->update(['status' => 'pengumuman_tidak_lolos']);

            event(new MahasiswaStatusUpdated($mahasiswa));

            return response()->json([
                'status'  => 'success',
                'message' => 'Mahasiswa dinyatakan tidak lolos'
            ]);
        });
    }

    /**
     * 🔥 Aksi "Tolak" khusus di tahap konfirmasi berkas -- sebelumnya cuma
     * ada tombol "Terima" di tahap ini, gak ada opsi buat nolak walau
     * ternyata berkasnya gak memenuhi syarat. Status dibedakan dari reject()
     * biasa ('pengumuman_tidak_lolos') jadi 'ditolak', soalnya ini nolaknya
     * di tahap yang lebih akhir (setelah berkas dikonfirmasi).
     */
    public function tolakBerkas($id)
    {
        return DB::transaction(function () use ($id) {

            $mahasiswa = Mahasiswa::lockForUpdate()->findOrFail($id);

            $divisi = Divisi::where('nama_divisi', $mahasiswa->divisi)
                ->lockForUpdate()
                ->first();

            if ($divisi) {
                $jumlahAnggota = DB::table('anggota_kelompok')
                    ->where('mahasiswa_id', $mahasiswa->id)
                    ->count();

                $divisi->increment('sisa_kuota', 1 + $jumlahAnggota);
            }

            $mahasiswa->update(['status' => 'ditolak']);

            event(new MahasiswaStatusUpdated($mahasiswa));

            return response()->json([
                'status'  => 'success',
                'message' => 'Mahasiswa ditolak setelah verifikasi berkas'
            ]);
        });
    }

    public function konfirmasiBerkas($id)
    {
        return DB::transaction(function () use ($id) {

            $mahasiswa = Mahasiswa::lockForUpdate()->findOrFail($id);

            $mahasiswa->update(['status' => 'berkas']);

            event(new MahasiswaStatusUpdated($mahasiswa));

            return response()->json([
                'status'  => 'success',
                'message' => 'Berkas mahasiswa telah dikonfirmasi'
            ]);
        });
    }

    public function terima($id)
    {
        $mahasiswa = Mahasiswa::findOrFail($id);

        DB::beginTransaction();
        try {
            $mahasiswa->update(['status' => 'diterima']);

            $anggotaIds = [$mahasiswa->id];

            if ($mahasiswa->tipe === 'kelompok') {
                $anggotaList = DB::table('anggota_kelompok')
                    ->where('mahasiswa_id', $mahasiswa->id)
                    ->get();

                foreach ($anggotaList as $a) {
                    // Akun sudah dibuat saat daftar, ambil saja
                    $userAnggota = User::where('email', $a->email)->first();

                    if (!$userAnggota) {
                        // Fallback jika akun belum ada (harusnya sudah dibuat saat
                        // registerPeserta, ini jaga-jaga saja)
                        $passwordAsli = Str::random(8);

                        $userAnggota = User::create([
                            'name'     => $a->nama,
                            'email'    => $a->email,
                            'password' => Hash::make($passwordAsli),
                            'role'     => 'mahasiswa',
                        ]);
                        DB::table('anggota_kelompok')
                            ->where('id', $a->id)
                            ->update(['user_id' => $userAnggota->id]);

                        try {
                            Mail::to($a->email)->send(
                                new AkunAnggotaMail(
                                    $a->nama,
                                    $a->email,
                                    $passwordAsli,
                                    $mahasiswa->nama,
                                    $mahasiswa->divisi
                                )
                            );
                        } catch (\Exception $e) {
                            \Illuminate\Support\Facades\Log::error('Gagal kirim email akun anggota: '.$e->getMessage());
                        }
                    }

                    // Buat record mahasiswa untuk anggota jika belum ada
                    $mahasiswaAnggota = Mahasiswa::withTrashed()
                        ->where('user_id', $userAnggota->id)
                        ->first();

                    if (!$mahasiswaAnggota) {
                        $mahasiswaAnggota = Mahasiswa::create([
                            'user_id'     => $userAnggota->id,
                            'nama'        => $a->nama,
                            'email'       => $a->email,
                            'nim'         => $a->nim,
                            'universitas' => $a->universitas,
                            'jurusan'     => $a->jurusan,
                            'divisi'      => $mahasiswa->divisi,
                            'tgl_mulai'   => $mahasiswa->tgl_mulai,
                            'tgl_selesai' => $mahasiswa->tgl_selesai,
                            'tipe'        => 'kelompok',
                            'peran'       => 'anggota',
                            'status'      => 'diterima',
                            // 🔥 anggota belum pernah lewat proses scan wajah pas
                            // pendaftaran (yang isi form cuma ketua), jadi mereka
                            // wajib daftarin wajah dulu sebelum bisa absen
                            'wajah_terdaftar' => false,
                        ]);
                    } else {
                        $mahasiswaAnggota->restore(); // kalau soft deleted
                        $mahasiswaAnggota->update(['status' => 'diterima']);
                    }

                    $anggotaIds[] = $mahasiswaAnggota->id;

                    event(new MahasiswaStatusUpdated($mahasiswaAnggota));
                }

                $kelompok = Kelompok::create([
                    'nama'   => 'Kelompok ' . $mahasiswa->nama,
                    'tipe'   => 'kelompok',
                    'divisi' => $mahasiswa->divisi,
                ]);
            } else {
                $kelompok = Kelompok::create([
                    'nama'   => $mahasiswa->nama,
                    'tipe'   => 'individu',
                    'divisi' => $mahasiswa->divisi,
                ]);
            }

            $kelompok->mahasiswa()->attach($anggotaIds);

            DB::commit();

            event(new MahasiswaStatusUpdated($mahasiswa));

            return response()->json([
                'status'  => 'success',
                'message' => 'Mahasiswa resmi diterima magang.' .
                    ($mahasiswa->tipe === 'kelompok'
                        ? ' ' . count($anggotaIds) . ' anggota berhasil ditambahkan.'
                        : ''),
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status'  => 'error',
                'message' => 'Gagal menerima: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateStatus(Request $request, $id)
    {
        $mahasiswa = Mahasiswa::findOrFail($id);
        $mahasiswa->update(['status' => $request->status]);

        event(new MahasiswaStatusUpdated($mahasiswa));

        return response()->json([
            'status' => 'success',
            'data'   => $mahasiswa
        ]);
    }
}