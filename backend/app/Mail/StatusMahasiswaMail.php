<?php

namespace App\Mail;

use App\Models\Mahasiswa;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class StatusMahasiswaMail extends Mailable
{
    use Queueable, SerializesModels;

    public Mahasiswa $mahasiswa;

    public function __construct(Mahasiswa $mahasiswa)
    {
        $this->mahasiswa = $mahasiswa;
    }

    /**
     * Judul email disesuaikan otomatis sesuai status terbaru mahasiswa.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->subjectForStatus($this->mahasiswa->status),
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.status-mahasiswa',
            with: [
                'mahasiswa' => $this->mahasiswa,
                'judul'     => $this->subjectForStatus($this->mahasiswa->status),
                'pesan'     => $this->pesanForStatus($this->mahasiswa->status),
            ],
        );
    }

    private function subjectForStatus(?string $status): string
    {
        return match ($status) {
            'pengumuman_lolos'      => 'Selamat! Anda Lolos Seleksi Magang Polda Jateng',
            'pengumuman_tidak_lolos'=> 'Pengumuman Hasil Seleksi Magang Polda Jateng',
            'berkas'                => 'Berkas Anda Telah Dikonfirmasi',
            'diterima'              => 'Anda Resmi Diterima Magang di Polda Jateng',
            'ditolak'               => 'Pengumuman Hasil Verifikasi Berkas',
            default                 => 'Update Status Pendaftaran Magang Polda Jateng',
        };
    }

    private function pesanForStatus(?string $status): string
    {
        return match ($status) {
            'pengumuman_lolos' => 'Selamat! Anda dinyatakan LOLOS seleksi awal magang di Polda Jawa Tengah. '
                . 'Silakan login ke portal SIMAGANG untuk melihat tahap selanjutnya (konfirmasi berkas).',

            'pengumuman_tidak_lolos' => 'Mohon maaf, Anda belum lolos seleksi awal magang di Polda Jawa Tengah. '
                . 'Terima kasih atas minat dan partisipasi Anda, silakan coba kembali di periode berikutnya.',

            'berkas' => 'Berkas pendaftaran Anda telah kami terima dan konfirmasi. '
                . 'Mohon menunggu proses penetapan akhir dari tim Polda Jawa Tengah.',

            'diterima' => 'Selamat! Anda resmi DITERIMA magang di Polda Jawa Tengah. '
                . 'Silakan login ke portal SIMAGANG untuk melihat jadwal dan informasi lebih lanjut.',

            'ditolak' => 'Mohon maaf, setelah proses verifikasi berkas, pendaftaran Anda belum dapat kami lanjutkan.',

            default => 'Status pendaftaran magang Anda telah diperbarui. Silakan cek portal SIMAGANG untuk detailnya.',
        };
    }
}
