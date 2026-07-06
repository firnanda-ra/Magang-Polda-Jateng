import cv2
import mediapipe as mp

mp_face_mesh = mp.solutions.face_mesh

def check_liveness(image):

    with mp_face_mesh.FaceMesh(
        static_image_mode=True,
        max_num_faces=1
    ) as face_mesh:

        rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

        result = face_mesh.process(rgb)

        if not result.multi_face_landmarks:
            return False

        return True