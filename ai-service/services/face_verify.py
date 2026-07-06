from deepface import DeepFace
import pickle
import os

from utils.similarity import cosine_similarity

MODEL_NAME = "Facenet"
DETECTOR_BACKEND = "mtcnn"
# 🔥 Sebelumnya gak diset sama sekali -> DeepFace pakai default "opencv",
# yaitu detector wajah paling dasar (berbasis Haar Cascade), gampang
# ke-distraksi sama sudut/pencahayaan yang beda dikit dari pas registrasi,
# jadi crop wajahnya kurang presisi -> embedding-nya juga kurang akurat
# buat bedain orang. "mtcnn" jauh lebih presisi ngenalin bagian wajah,
# walau prosesnya sedikit lebih lambat. WAJIB pakai detector yang SAMA
# antara register_face.py dan verify_face.py ini, biar hasil embeddingnya
# konsisten buat dibandingkan.
THRESHOLD = 0.75
# 🔥 Sebelumnya 0.65 masih kebobolan (wajah orang lain masih ke-anggap
# cocok). Dinaikkan lagi ke 0.75 -- makin tinggi angkanya, makin ketat
# sistemnya, tapi konsekuensinya wajah SENDIRI juga jadi lebih gampang
# ketolak kalau beda pencahayaan/sudut/kacamata dibanding pas registrasi.
# Kalau masih ketembus lagi di angka ini, penyebabnya kemungkinan besar
# BUKAN cuma soal angka threshold, tapi kualitas deteksi wajahnya sendiri
# (detector default DeepFace/"opencv" itu termasuk yang paling dasar/kurang
# presisi dibanding "retinaface"/"mtcnn"). Solusi jangka panjang: ganti
# detector_backend jadi lebih akurat -- perlu install package tambahan.
EMBEDDING_PATH = "storage/embeddings"


class NoFaceDetectedError(Exception):
    """Dilempar kalau tidak ada wajah yang terdeteksi pada gambar absen."""
    pass


def verify_face(user_id, image):
    """
    image: frame OpenCV (numpy array, BGR) hasil decode base64 dari kamera.
    DeepFace.represent bisa menerima numpy array langsung, jadi tidak perlu
    ditulis ke file temp seperti di face_register.
    """

    path = f"{EMBEDDING_PATH}/{user_id}.pkl"

    if not os.path.exists(path):

        return {"verified": False, "reason": "not_registered", "similarity": 0}

    with open(path, "rb") as f:
        embeddings = pickle.load(f)

    if not embeddings:
        return {"verified": False, "reason": "not_registered", "similarity": 0}

    try:
        new_embedding = DeepFace.represent(
            img_path=image,
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=True
        )[0]["embedding"]

    except ValueError:
        # deepface melempar ValueError kalau wajah tidak terdeteksi di frame absen
        raise NoFaceDetectedError("Wajah tidak terdeteksi pada gambar absen.")

    best_score = 0

    for emb in embeddings:

        score = cosine_similarity(emb, new_embedding)

        if score > best_score:
            best_score = score

    if best_score > THRESHOLD:

        return {
            "verified": True,
            "similarity": float(best_score)
        }

    return {
        "verified": False,
        "similarity": float(best_score)
    }