<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Divisi;

class DivisiSeeder extends Seeder
{
    public function run(): void
    {
        $divisi = [
            ['nama_divisi' => 'Satker TIK', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker HUMAS', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker SDM', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker LABFOR', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker DITRESKRIMUM', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker DITRESKRIMSUS', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker BIDKUM', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker KEU', 'kuota_total' => 5, 'sisa_kuota' => 5],
            ['nama_divisi' => 'Satker DITSIBER', 'kuota_total' => 5, 'sisa_kuota' => 5],
        ];

        foreach ($divisi as $divisi) {
            Divisi::create($divisi);
        }
    }
}