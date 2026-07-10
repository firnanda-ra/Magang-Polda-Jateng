from deepface import DeepFace
import os
import cv2
import uuid
import glob

DETECTOR_BACKEND = "mtcnn"
FACE_STORAGE_PATH = "storage/faces"
MAX_PHOTOS_PER_USER = 3  # simpan beberapa foto, biar verifikasi lebih toleran

os.makedirs(FACE_STORAGE_PATH, exist_ok=True)


class NoFaceDetectedError(Exception):
    """Dilempar kalau tidak ada wajah yang terdeteksi pada gambar registrasi."""
    pass


def register_face(user_id, image):
    """
    🔥 DIROMBAK jadi lebih simpel: sebelumnya sistem nyimpen "embedding"
    (angka-angka representasi wajah) terus dibandingkan manual pakai
    cosine similarity + threshold yang harus ditebak-tebak sendiri --
    ternyata susah dikalibrasi dengan pas (kadang ketat banget nolak wajah
    sendiri, kadang longgar banget nerima wajah orang lain).

    Sekarang: foto ASLI-nya langsung disimpan. Nanti pas verifikasi,
    tinggal pakai DeepFace.verify() yang MEMANG didesain buat "apakah 2
    foto ini orang yang sama" -- pakai threshold yang sudah teruji dari
    pembuat library-nya sendiri, bukan tebakan saya lagi.
    """

    user_folder = f"{FACE_STORAGE_PATH}/{user_id}"
    os.makedirs(user_folder, exist_ok=True)

    temp_file = f"{user_folder}/{uuid.uuid4()}.jpg"
    cv2.imwrite(temp_file, image)

    try:
        # Pastikan wajahnya beneran kedeteksi sebelum disimpan permanen
        faces = DeepFace.extract_faces(
            img_path=temp_file,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=True
        )

        if len(faces) == 0:
            raise ValueError("Wajah tidak terdeteksi")

    except ValueError:
        if os.path.exists(temp_file):
            os.remove(temp_file)
        raise NoFaceDetectedError("Wajah tidak terdeteksi pada gambar registrasi.")

    # Batasi jumlah foto tersimpan per user -- buang yang paling lama
    # kalau udah kepenuhan, biar foldernya gak numpuk terus
    existing = sorted(
        glob.glob(f"{user_folder}/*.jpg"),
        key=os.path.getmtime
    )

    if len(existing) > MAX_PHOTOS_PER_USER:
        os.remove(existing[0])

    print(f"Face registered for user {user_id} ({len(existing)} foto tersimpan)")

    return True
