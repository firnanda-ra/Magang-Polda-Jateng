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
            <h2 style="font-size:16px; color:#111827; margin-top:0;">{{ $judul }}</h2>

            <p style="color:#111827;">Halo, <b>{{ $mahasiswa->nama }}</b></p>

            <p style="color:#374151; line-height:1.6;">{{ $pesan }}</p>

            <table style="width:100%; border-collapse:collapse; margin-top:16px; font-size:14px;">
                <tr>
                    <td style="padding:6px 0; color:#6b7280;">Divisi Tujuan</td>
                    <td style="padding:6px 0; color:#111827; text-align:right;"><b>{{ $mahasiswa->divisi }}</b></td>
                </tr>
                <tr>
                    <td style="padding:6px 0; color:#6b7280;">Status Terkini</td>
                    <td style="padding:6px 0; color:#111827; text-align:right;"><b>{{ $mahasiswa->status }}</b></td>
                </tr>
            </table>

            <p style="margin-top:24px; font-size:13px; color:#9ca3af;">
                Email ini dikirim otomatis oleh sistem SIMAGANG Polda Jateng. Mohon tidak membalas email ini.
            </p>
        </div>
    </div>
</body>
</html>
