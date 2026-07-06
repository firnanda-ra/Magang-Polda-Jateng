import numpy as np

def cosine_similarity(a, b):

    a = np.array(a)
    b = np.array(b)

    denom = np.linalg.norm(a) * np.linalg.norm(b)

    # jaga-jaga kalau salah satu embedding kosong/rusak (norm = 0),
    # supaya tidak error ZeroDivisionError / NaN
    if denom == 0:
        return 0.0

    return float(np.dot(a, b) / denom)