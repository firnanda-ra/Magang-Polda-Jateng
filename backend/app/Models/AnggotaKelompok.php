<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnggotaKelompok extends Model
{
    protected $table = 'anggota_kelompok';

    protected $fillable = [
        'mahasiswa_id',
        'nama',
        'email',
        'nim',
        'tgl_lahir',
        'universitas',
        'jurusan',
        'user_id',
        'berkas_cv',
        'proposal_magang',
        'surat_pengantar',
    ];

    public function mahasiswa()
    {
        return $this->belongsTo(Mahasiswa::class, 'mahasiswa_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
