<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
</head>
<body style="font-family: Arial, sans-serif; background:#f4f4f5; padding:24px;">
    <div style="max-width:520px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden; border:1px solid #e5e7eb;">

        <div style="background:#1e293b; padding:20px 24px;">
            <h1 style="color:#ffffff; font-size:18px; margin:0;">SIMAGANG Polda Jateng</h1>
        </div>

        <div style="padding:24px;">
            <h2 style="font-size:16px; color:#111827; margin-top:0;">Akun Kamu Sudah Dibuat</h2>

            <p style="color:#111827;">Halo, <b>{{ $nama }}</b></p>

            <p style="color:#374151; line-height:1.6;">
                Kamu didaftarkan sebagai anggota kelompok magang oleh
                <b>{{ $namaKetua }}</b> untuk divisi <b>{{ $divisi }}</b> di Polda Jawa Tengah.
                Akun SIMAGANG kamu sudah otomatis dibuat dengan detail berikut:
            </p>

            <table style="width:100%; border-collapse:collapse; margin-top:16px; font-size:14px; background:#f9fafb; border-radius:6px;">
                <tr>
                    <td style="padding:10px 12px; color:#6b7280;">Email</td>
                    <td style="padding:10px 12px; color:#111827;"><b>{{ $email }}</b></td>
                </tr>
                <tr>
                    <td style="padding:10px 12px; color:#6b7280;">Password</td>
                    <td style="padding:10px 12px; color:#111827;"><b>{{ $password }}</b></td>
                </tr>
            </table>

            <p style="color:#374151; line-height:1.6; margin-top:16px;">
                Silakan login menggunakan email dan password di atas, lalu segera ganti
                password kamu demi keamanan akun.
            </p>

            <p style="margin-top:24px; font-size:13px; color:#9ca3af;">
                Email ini dikirim otomatis oleh sistem SIMAGANG Polda Jateng. Mohon tidak membalas email ini.
            </p>
        </div>
    </div>
</body>
</html>
