# backend/app.py

from flask import Flask, request, jsonify, abort
from flask_cors import CORS
from config import Config 
from models import db, Film # Importăm modelul corect
from sqlalchemy.exc import IntegrityError, SQLAlchemyError, InvalidRequestError # Am adăugat InvalidRequestError pentru sesiuni

# --- Functie Factory pentru Inițializare ---
def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Adaugă opțiunea 'track_modifications' la False pentru a preveni avertismentele Flask-SQLAlchemy
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False 

    db.init_app(app)
    
    # Configurăm CORS universal.
    CORS(app, resources={r"/api/*": {"origins": "*", "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"], "allow_headers": ["Content-Type", "Authorization"]}})
    
    with app.app_context():
        # Creăm tabelele dacă nu există
        db.create_all() 

        # --- LOGICĂ NOUĂ PENTRU POPULARE INIȚIALĂ ---
        # Verificăm dacă există filme în baza de date
        if Film.query.count() == 0:
            print("Baza de date este goală. Adăugăm un film implicit.")
            
            initial_film = Film(
                titlu="Inception",
                regizor="Christopher Nolan",
                an_lansare=2010,
                rating=8.8,
                gen="Science Fiction"
            )
            
            try:
                db.session.add(initial_film)
                db.session.commit()
                print("Filmul implicit adăugat cu succes.")
            except Exception as e:
                db.session.rollback()
                print(f"Eroare la adăugarea filmului implicit: {e}")
        # --- SFÂRȘIT LOGICĂ POPULARE ---

    return app

app = create_app()


# --- Definirea Rutelor RESTful API ---

# Functie ajutatoare pentru a converti string-uri goale sau valori None la None, cu tipare specificate
def safe_cast(value, target_type):
    if value is None or (isinstance(value, str) and value.strip() == ''):
        return None
    try:
        return target_type(value)
    except (ValueError, TypeError):
        return None

# Functie ajutatoare pentru a actualiza câmpurile, ignorând None sau șirurile goale
def update_field(entity, field_name, new_value):
    if new_value is not None and (not isinstance(new_value, str) or new_value.strip() != ''):
        setattr(entity, field_name, new_value)
    
# 1. GET ALL Films (Preluarea tuturor filmelor)
@app.route('/api/filme', methods=['GET'])
def get_filme():
    try:
        filme = Film.query.all() 
        filme_json = [film.to_dict() for film in filme]
        return jsonify(filme_json), 200
    except SQLAlchemyError as e:
        print(f"Eroare la preluarea filmelor: {e}")
        db.session.rollback() 
        return jsonify({"message": f"Eroare la preluarea filmelor din DB: {str(e)}"}), 500

# 2. GET SINGLE Film (Preluarea unui singur film dupa ID)
@app.route('/api/filme/<int:id>', methods=['GET'])
def get_film(id):
    # ID-ul este garantat a fi int datorită rutei <int:id>
    film = Film.query.filter_by(id=id).first() 
    if film is None:
        abort(404, description=f"Filmul cu ID-ul {id} nu a fost găsit.")
    return jsonify(film.to_dict()), 200


# 3. POST Film (Adăugarea unui film nou)
@app.route('/api/filme', methods=['POST'])
def add_film():
    data = request.get_json()
    
    if not data or not data.get('titlu') or not data.get('regizor'):
        return jsonify({"message": "Titlul și Regizorul sunt obligatorii."}), 400

    new_film = Film(
        titlu=data.get('titlu'),
        regizor=data.get('regizor'),
        an_lansare=safe_cast(data.get('an_lansare'), int),
        rating=safe_cast(data.get('rating'), float),
        gen=data.get('gen')
    )
    
    try:
        db.session.add(new_film)
        db.session.commit()
        return jsonify(new_film.to_dict()), 201
    except IntegrityError as e:
        db.session.rollback()
        print(f"Eroare de integritate la adăugarea filmului: {e}") 
        return jsonify({"message": "Eroare: Filmul ar putea exista deja sau datele sunt invalide."}), 409 # Conflict
    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"Eroare la adăugarea filmului: {e}") 
        return jsonify({"message": f"Eroare necunoscută la adăugare: {str(e)}"}), 500

# 4. DELETE Film (Ștergerea unui film)
@app.route('/api/filme/<int:id>', methods=['DELETE'])
def delete_film(id):
    # ID-ul este deja un integer din ruta <int:id>
    
    try:
        # Caută filmul
        film = Film.query.filter_by(id=id).first() 
        if film is None:
            # Returnează 404 dacă filmul nu este găsit
            return jsonify({"message": f"Filmul cu ID-ul {id} nu a fost găsit."}), 404

        # Șterge filmul
        db.session.delete(film)
        db.session.commit()
        
        # 204 No Content - Răspunsul ideal pentru ștergere reușită
        return '', 204
    except (SQLAlchemyError, InvalidRequestError) as e:
        # Prindem erori de bază de date SAU erori de sesiune (InvalidRequestError)
        db.session.rollback()
        print(f"Eroare la ștergerea filmului {id}: {e}")
        return jsonify({"message": f"Eroare internă la ștergere. Baza de date a returnat o eroare: {str(e)}"}), 500
    
# 5. PUT Film (Actualizarea unui film existent)
@app.route('/api/filme/<int:id>', methods=['PUT'])
def update_film(id):
    # ID-ul este deja un integer din ruta <int:id>
        
    film = Film.query.filter_by(id=id).first()
    if film is None:
        return jsonify({"message": f"Filmul cu ID-ul {id} nu a fost găsit."}), 404

    data = request.get_json()

    if not data:
        return jsonify({"message": "Date invalide."}), 400

    try:
        # Actualizăm câmpurile folosind funcția ajutătoare
        update_field(film, 'titlu', data.get('titlu'))
        update_field(film, 'regizor', data.get('regizor'))
        update_field(film, 'gen', data.get('gen'))
        
        # Actualizăm câmpurile numerice cu conversie sigură
        if 'an_lansare' in data:
            film.an_lansare = safe_cast(data.get('an_lansare'), int)
        if 'rating' in data:
            film.rating = safe_cast(data.get('rating'), float)

        # Validare obligatorie
        if not film.titlu or not film.regizor:
            return jsonify({"message": "Titlul și Regizorul sunt câmpuri obligatorii."}), 400

        db.session.commit()
        
        return jsonify(film.to_dict()), 200
    except IntegrityError as e:
        db.session.rollback()
        print(f"Eroare de integritate la actualizarea filmului: {e}") 
        return jsonify({"message": "Eroare: O valoare introdusă contravine regulilor (ex: titlu duplicat)."}), 409
    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"Eroare la actualizarea filmului {id}: {e}")
        return jsonify({"message": f"Eroare necunoscută la actualizare: {str(e)}"}), 500

# --- Rulare Aplicație (Blocul rămâne ULTIMUL) ---
if __name__ == '__main__':
    # Rulăm pe 0.0.0.0 și portul 8000 pentru a asigura compatibilitatea cu WSL/Frontend
    app.run(debug=True, host='0.0.0.0', port=8000)
