import base64
import binascii
import numpy as np
import cv2

def base64_to_image(base64_string):

    if not base64_string:
        return None

    # frontend biasanya kirim "data:image/jpeg;base64,xxxxx" -> buang prefixnya
    if "," in base64_string:
        base64_string = base64_string.split(",", 1)[1]

    try:
        img_data = base64.b64decode(base64_string, validate=False)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img

    except (binascii.Error, ValueError):
        # base64 tidak valid / tidak bisa didecode jadi gambar
        return None