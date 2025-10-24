# backend/config.py
import os

# Determinăm directorul de bază al aplicației
basedir = os.path.abspath(os.path.dirname(__file__))

class Config:
    # Setăm cheia secretă pentru sesiuni (poate fi orice șir de caractere)
    SECRET_KEY = 'o_cheie_secreta_pentru_aplicatia_ta'
    
    # URL-ul pentru baza de date SQLite (salvată în dosarul 'backend')
    SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.join(basedir, 'filme.db')
    
    # Dezactivăm notificările de urmărire a modificărilor (pentru a nu avea avertismente)
    SQLALCHEMY_TRACK_MODIFICATIONS = False