from fastapi import APIRouter, UploadFile, File
import cv2
import numpy as np

def blink_challenge():

    cap = cv2.VideoCapture(0)

    ret, frame = cap.read()

    cap.release()

    if not ret:
        return None

    return frame


router = APIRouter()

scan_state = {
    "first_embedding": None,
    "blink_count": 0,
    "eye_closed_frames": 0
}


@router.post("/face/liveness")
async def check_liveness(file: UploadFile = File(...)):

    contents = await file.read()

    nparr = np.frombuffer(contents, np.uint8)

    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    result = realtime_liveness(frame, scan_state)

    return result