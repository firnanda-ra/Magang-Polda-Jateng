from deepface import DeepFace
import os
import glob
import cv2
import uuid

MODEL_NAME = "Facenet"
DETECTOR_BACKEND = "mtcnn"
DISTANCE_METRIC = "cosine"
FACE_STORAGE_PATH = "storage/faces"
TEMP_PATH = "storage/temp"

# Pengetat threshold. DeepFace kasih threshold bawaan (Facenet+cosine = 0.40)
# yang cukup longgar untuk kasus umum. Karena ini dipakai buat absensi
# (false acceptance = orang lain bisa absen = FATAL), threshold dikali
# faktor ini biar lebih ketat. 0.80 -> threshold efektif ~0.32.
# Kalau ternyata terlalu ketat sampai wajah sendiri ditolak, naikkan
# pelan-pelan ke 0.85 / 0.90. JANGAN dinaikkan di atas 1.0.
STRICTNESS = 0.80

os.makedirs(TEMP_PATH, exist_ok=True)


class NoFaceDetectedError(Exception):
    """Dilempar kalau tidak ada wajah yang terdeteksi pada gambar absen."""
    pass


def verify_face(user_id, image):
    """
    Bandingkan foto absen dengan SEMUA foto yang tersimpan saat registrasi.

    Perbedaan dengan versi sebelumnya:
    1. Deteksi wajah pada foto absen dicek TERPISAH di awal, jadi bisa
       dibedakan antara "tidak ada wajah" vs "ada wajah tapi bukan dia".
    2. Tidak lagi "return begitu ada satu yang cocok". Semua jarak dihitung,
       lalu diambil yang PALING KECIL (paling mirip) untuk diputuskan.
    3. Threshold bawaan DeepFace dipertegas pakai STRICTNESS.
    4. Kalau error tak terduga, hasilnya TIDAK COCOK (fail-closed),
       bukan lolos.
    """

    user_folder = f"{FACE_STORAGE_PATH}/{user_id}"
    stored_photos = glob.glob(f"{user_folder}/*.jpg")

    if not stored_photos:
        return {"verified": False, "reason": "not_registered", "similarity": 0}

    temp_file = f"{TEMP_PATH}/{uuid.uuid4()}.jpg"
    cv2.imwrite(temp_file, image)

    try:
        # ---- Langkah 1: pastikan foto absen memang ada wajahnya ----
        try:
            faces = DeepFace.extract_faces(
                img_path=temp_file,
                detector_backend=DETECTOR_BACKEND,
                enforce_detection=True
            )
        except ValueError:
            raise NoFaceDetectedError("Wajah tidak terdeteksi pada gambar absen.")

        if not faces:
            raise NoFaceDetectedError("Wajah tidak terdeteksi pada gambar absen.")

        # Lebih dari satu wajah di frame = ditolak, biar tidak bisa
        # "nebeng" wajah orang lain yang ikut masuk frame.
        if len(faces) > 1:
            return {
                "verified": False,
                "reason": "multiple_faces",
                "similarity": 0
            }

        # ---- Langkah 2: bandingkan ke semua foto tersimpan ----
        jarak_terkecil = None
        threshold_efektif = None

        for foto in stored_photos:
            try:
                result = DeepFace.verify(
                    img1_path=temp_file,
                    img2_path=foto,
                    model_name=MODEL_NAME,
                    detector_backend=DETECTOR_BACKEND,
                    distance_metric=DISTANCE_METRIC,
                    enforce_detection=True
                )
            except ValueError:
                # foto tersimpan ini bermasalah (wajah tidak kebaca),
                # lewati saja dan coba foto berikutnya
                continue

            jarak = float(result["distance"])
            batas = float(result["threshold"]) * STRICTNESS

            if jarak_terkecil is None or jarak < jarak_terkecil:
                jarak_terkecil = jarak
                threshold_efektif = batas

        if jarak_terkecil is None:
            # semua foto referensi gagal diproses
            return {
                "verified": False,
                "reason": "reference_unreadable",
                "similarity": 0
            }

        cocok = jarak_terkecil <= threshold_efektif
        similarity = max(0.0, 1.0 - jarak_terkecil)

        return {
            "verified": bool(cocok),
            "reason": "matched" if cocok else "not_matched",
            "similarity": round(similarity, 4),
            "distance": round(jarak_terkecil, 4),
            "threshold": round(threshold_efektif, 4)
        }

    finally:
        if os.path.exists(temp_file):
            os.remove(temp_file)