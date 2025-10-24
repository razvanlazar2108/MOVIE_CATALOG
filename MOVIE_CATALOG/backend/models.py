# backend/models.py

from flask_sqlalchemy import SQLAlchemy

# Obiectul SQLAlchemy. Inițializarea se face în app.py
db = SQLAlchemy()

class Film(db.Model):
    __tablename__ = 'filme'

    id = db.Column(db.Integer, primary_key=True)
    titlu = db.Column(db.String(120), unique=False, nullable=False)
    regizor = db.Column(db.String(120), nullable=False)
    an_lansare = db.Column(db.Integer, nullable=True) 
    rating = db.Column(db.Float, nullable=True) # Ex: 8.5
    gen = db.Column(db.String(80), nullable=True)

    def to_dict(self):
        """Metodă pentru a returna obiectul sub formă de dicționar (JSON)."""
        return {
            'id': self.id,
            'titlu': self.titlu,
            'regizor': self.regizor,
            'an_lansare': self.an_lansare,
            'rating': self.rating,
            'gen': self.gen
        }

    def __repr__(self):
        return f'<Film {self.titlu} ({self.an_lansare})>'