from deepface import DeepFace
import os
import glob
import cv2
import uuid

MODEL_NAME = "Facenet"
DETECTOR_BACKEND = "mtcnn"
FACE_STORAGE_PATH = "storage/faces"
TEMP_PATH = "storage/temp"

os.makedirs(TEMP_PATH, exist_ok=True)


class NoFaceDetectedError(Exception):
    """Dilempar kalau tidak ada wajah yang terdeteksi pada gambar absen."""
    pass


def verify_face(user_id, image):
    """
    🔥 DIROMBAK jadi lebih simpel: sekarang pakai DeepFace.verify() langsung
    buat bandingin foto absen vs foto-foto yang tersimpan pas registrasi.
    verify() itu fungsi RESMI dari DeepFace yang emang didesain khusus
    buat "apakah 2 foto ini orang yang sama" -- dia yang urus sendiri
    hitungan jarak & threshold yang cocok buat model "Facenet" ini,
    jadi saya gak perlu nebak-nebak angka threshold sendiri lagi.

    Kalau ada beberapa foto tersimpan (dari beberapa kali registrasi),
    absen dianggap COCOK kalau cocok sama SALAH SATU foto itu.
    """

    user_folder = f"{FACE_STORAGE_PATH}/{user_id}"
    stored_photos = glob.glob(f"{user_folder}/*.jpg")

    if not stored_photos:
        return {"verified": False, "reason": "not_registered", "similarity": 0}

    temp_file = f"{TEMP_PATH}/{uuid.uuid4()}.jpg"
    cv2.imwrite(temp_file, image)

    wajah_terdeteksi_sekali = False

    try:
        for foto in stored_photos:
            try:
                result = DeepFace.verify(
                    img1_path=temp_file,
                    img2_path=foto,
                    model_name=MODEL_NAME,
                    detector_backend=DETECTOR_BACKEND,
                    enforce_detection=True
                )

                wajah_terdeteksi_sekali = True

                if result["verified"]:
                    # distance makin kecil = makin mirip. Diubah jadi
                    # "similarity" (0-1, makin besar makin mirip) biar
                    # konsisten sama format response yang lama.
                    similarity = max(0, 1 - result["distance"])

                    return {
                        "verified": True,
                        "similarity": round(similarity, 4)
                    }

            except ValueError:
                # wajah gak kedeteksi di salah satu foto tersimpan --
                # lanjut coba dibandingkan ke foto lain, jangan langsung nyerah
                continue

        if not wajah_terdeteksi_sekali:
            raise NoFaceDetectedError("Wajah tidak terdeteksi pada gambar absen.")

        return {"verified": False, "similarity": 0}

    finally:
        if os.path.exists(temp_file):
            os.remove(temp_file)
