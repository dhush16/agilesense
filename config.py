import os

class Config:
    SECRET_KEY = "supersecretkey"
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    DATABASE_URI = os.path.join(BASE_DIR, "agilesense.db")
