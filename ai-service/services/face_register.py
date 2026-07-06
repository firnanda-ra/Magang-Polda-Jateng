from deepface import DeepFace
import pickle
import os
import cv2
import uuid

EMBEDDING_PATH = "storage/embeddings"
TEMP_PATH = "storage/temp"

MODEL_NAME = "Facenet"
DETECTOR_BACKEND = "mtcnn"  # 🔥 HARUS sama dengan yang dipakai di face_verify.py
MAX_EMBEDDINGS_PER_USER = 5  # simpan beberapa sudut wajah, embedding paling lama dibuang kalau kepenuhan

os.makedirs(EMBEDDING_PATH, exist_ok=True)
os.makedirs(TEMP_PATH, exist_ok=True)


class NoFaceDetectedError(Exception):
    """Dilempar kalau tidak ada wajah yang terdeteksi pada gambar registrasi."""
    pass


def register_face(user_id, image):

    # simpan gambar sementara
    temp_file = f"{TEMP_PATH}/{uuid.uuid4()}.jpg"
    cv2.imwrite(temp_file, image)

    try:
        # enforce_detection=True -> kalau tidak ada wajah, deepface akan menolak
        # (sebelumnya False, jadi foto tanpa wajah tetap ke-simpan sebagai data wajah user
        # dan bikin verifikasi nanti jadi tidak akurat / selalu gagal)
        embedding = DeepFace.represent(
            img_path=temp_file,
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=True
        )[0]["embedding"]

    except ValueError:
        # deepface melempar ValueError kalau wajah tidak terdeteksi
        raise NoFaceDetectedError("Wajah tidak terdeteksi pada gambar registrasi.")

    finally:
        # pastikan file temp selalu dibersihkan walaupun deepface error di atas
        if os.path.exists(temp_file):
            os.remove(temp_file)

    path = f"{EMBEDDING_PATH}/{user_id}.pkl"

    if os.path.exists(path):

        with open(path, "rb") as f:
            data = pickle.load(f)

    else:

        data = []

    data.append(embedding)

    # batasi jumlah embedding per user supaya file .pkl tidak membengkak
    # dan wajah yang lama tidak terus dipakai selamanya untuk pencocokan
    if len(data) > MAX_EMBEDDINGS_PER_USER:
        data = data[-MAX_EMBEDDINGS_PER_USER:]

    with open(path, "wb") as f:
        pickle.dump(data, f)

    print(f"Face registered for user {user_id} ({len(data)} embedding tersimpan)")

    return True