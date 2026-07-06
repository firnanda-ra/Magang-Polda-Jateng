from fastapi import APIRouter
from pydantic import BaseModel

from services.face_verify import verify_face, NoFaceDetectedError as VerifyNoFaceError
from services.face_register import register_face, NoFaceDetectedError as RegisterNoFaceError
from utils.image_utils import base64_to_image

router = APIRouter()


class FaceData(BaseModel):
    user_id: int
    image: str


@router.post("/register-realtime")
def realtime_register(data: FaceData):

    try:

        if not data.image:
            return {"success": False, "step": "no_image"}

        frame = base64_to_image(data.image)

        if frame is None:
            return {"success": False, "step": "no_face"}

        register_face(data.user_id, frame)

        return {
            "success": True,
            "step": "registered"
        }

    except RegisterNoFaceError:

        return {
            "success": False,
            "step": "no_face"
        }

    except Exception as e:

        print("REGISTER ERROR:", e)

        return {
            "success": False,
            "step": "error"
        }


@router.post("/verify")
def realtime_verify(data: FaceData):
    """
    🔥 Endpoint ini yang dipanggil backend Laravel (AbsensiController::verifyFace)
    lewat http://127.0.0.1:8001/face/verify. Sebelumnya endpoint ini tidak ada
    sama sekali di sini, makanya absen selalu gagal / "Server AI tidak aktif".
    """

    try:

        if not data.image:
            return {"verified": False, "reason": "no_image", "similarity": 0}

        frame = base64_to_image(data.image)

        if frame is None:
            return {"verified": False, "reason": "decode_failed", "similarity": 0}

        result = verify_face(data.user_id, frame)

        return result

    except VerifyNoFaceError:

        return {
            "verified": False,
            "reason": "no_face_detected",
            "similarity": 0
        }

    except Exception as e:

        print("VERIFY ERROR:", e)

        return {
            "verified": False,
            "reason": "error",
            "similarity": 0
        }