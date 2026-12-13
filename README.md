# Movie Catalog — Full-Stack Web Application

A decoupled full-stack web application for managing a personal movie catalog (create, read, update, delete). Built with a **Python (Flask)** REST API backend, **SQLite** persistence via SQLAlchemy, and a **Vanilla JavaScript** frontend.

## Key Features
* **Full CRUD REST API:** Manage movies with title, director, release year, rating, and genre.
* **Automatic Database Seeding:** Initializes the SQLite schema and seeds a default entry automatically if the database is empty.
* **Input Validation & Error Handling:** Safe type casting (`int`/`float`) and structured HTTP status responses (`200`, `201`, `400`, `404`, `409`, `500`).

## Tech Stack
* **Backend:** Python 3, Flask, Flask-SQLAlchemy, Flask-CORS
* **Database:** SQLite (`filme.db`)
* **Frontend:** HTML5, CSS3, JavaScript (Fetch API)

## Project Structure
```text
MOVIE_CATALOG/
├── backend/
│   ├── app.py              # Flask application factory & RESTful API endpoints
│   ├── models.py           # SQLAlchemy Film model
│   ├── config.py           # Application & SQLite configuration
│   └── requirements.txt    # Python dependencies
└── frontend/
    ├── index.html          # Main UI
    ├── css/style.css       # Stylesheets
    └── js/main.js          # API integration & DOM updates
```

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/filme` | Retrieve all movies (`200 OK`) |
| `GET` | `/api/filme/<id>` | Retrieve a single movie by ID (`200 OK` / `404 Not Found`) |
| `POST` | `/api/filme` | Add a new movie (`201 Created`) |
| `PUT` | `/api/filme/<id>` | Update an existing movie (`200 OK`) |
| `DELETE` | `/api/filme/<id>` | Delete a movie (`200` / `204`) |

## Setup & Running Locally

### 1. Start the Backend API
```bash
cd MOVIE_CATALOG/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```
The API server runs at `http://127.0.0.1:5000`.

### 2. Open the Frontend
Open `MOVIE_CATALOG/frontend/index.html` in your browser (or serve it via VS Code Live Server).