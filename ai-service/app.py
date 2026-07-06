from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.face_routes import router as face_router

app = FastAPI()

# IZINKAN REACT MENGAKSES API
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,   # origin yang diizinkan
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(face_router, prefix="/face")


@app.get("/")
def root():
    return {"message": "Realtime Face Recognition Service"}