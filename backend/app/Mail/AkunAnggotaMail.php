<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AkunAnggotaMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $nama;
    public string $email;
    public string $password;
    public string $namaKetua;
    public string $divisi;

    public function __construct(string $nama, string $email, string $password, string $namaKetua, string $divisi)
    {
        $this->nama = $nama;
        $this->email = $email;
        $this->password = $password;
        $this->namaKetua = $namaKetua;
        $this->divisi = $divisi;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Akun SIMAGANG Kamu Sudah Dibuat',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.akun-anggota',
            with: [
                'nama'      => $this->nama,
                'email'     => $this->email,
                'password'  => $this->password,
                'namaKetua' => $this->namaKetua,
                'divisi'    => $this->divisi,
            ],
        );
    }
}
