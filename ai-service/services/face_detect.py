from deepface import DeepFace

def detect_face(image):

    try:

        faces = DeepFace.extract_faces(
            img_path=image,
            detector_backend="opencv"
        )

        if len(faces) == 0:
            return False

        return True

    except:
        return False