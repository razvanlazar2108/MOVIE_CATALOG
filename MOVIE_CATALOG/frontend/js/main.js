// frontend/js/main.js

// URL-ul de bază al API-ului Flask (pe portul 8000)
// Adresa 127.0.0.1 este adresa standard de loopback, ideală pentru testare locală.
const API_URL = 'http://127.0.0.1:8000/api/filme'; 

// --- Referințe DOM și Variabile Globale ---
let allMovies = []; // Variabilă pentru a stoca toate filmele preluate de la API

const movieForm = document.getElementById('movie-form');
const moviesContainer = document.getElementById('movies-container');
const searchInput = document.getElementById('search-input'); 

// Referințe pentru Modal
const editModal = document.getElementById('edit-modal');
const editMovieForm = document.getElementById('edit-movie-form');
const closeModalBtn = document.querySelector('#edit-modal .close-btn');

// --- Functii de Mesagerie si Confirmare (Înlocuiesc alert/confirm) ---

// Adaugă un div temporar în body pentru a afișa mesaje
const messageContainer = document.createElement('div');
messageContainer.id = 'custom-message-box';
document.body.appendChild(messageContainer);

function displayMessageBox(message, type = 'info') {
    // Adaugă un element temporar în container
    const msgElement = document.createElement('div');
    msgElement.className = `message-${type}`;
    msgElement.textContent = message;
    
    messageContainer.appendChild(msgElement);

    setTimeout(() => {
        msgElement.remove();
    }, 4000); // Mesajul dispare după 4 secunde
}

// Funcție pentru a înlocui confirm() cu un modal
function showCustomConfirm(message) {
    return new Promise(resolve => {
        const confirmModal = document.createElement('div');
        confirmModal.className = 'custom-confirm-modal';
        
        confirmModal.innerHTML = `
            <div class="confirm-content">
                <p>${message}</p>
                <button class="confirm-yes">Da</button>
                <button class="confirm-no">Nu</button>
            </div>
        `;

        document.body.appendChild(confirmModal);

        confirmModal.querySelector('.confirm-yes').onclick = () => {
            confirmModal.remove();
            resolve(true);
        };
        
        confirmModal.querySelector('.confirm-no').onclick = () => {
            confirmModal.remove();
            resolve(false);
        };
    });
}

/**
 * Generează structura HTML pentru un card de film, inclusiv butoanele Editare și Șterge.
 */
function createMovieCard(film) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.setAttribute('data-film-id', film.id); 

    // Preluăm datele pentru a le pune în butoanele de editare (data-*)
    const filmProps = {
        titlu: film.titlu,
        regizor: film.regizor,
        an_lansare: film.an_lansare || '', 
        rating: film.rating || '',
        gen: film.gen || ''
    };

    card.innerHTML = `
        <h3>${film.titlu} (${film.an_lansare || 'N/A'})</h3>
        <p><strong>Regizor:</strong> ${film.regizor}</p>
        <p><strong>Rating:</strong> ${film.rating || 'N/A'} / 10</p>
        <p><strong>Gen:</strong> ${film.gen || 'N/A'}</p>

        <div class="action-buttons">
            <button class="edit-btn" data-id="${film.id}" 
                data-titlu="${filmProps.titlu}" 
                data-regizor="${filmProps.regizor}" 
                data-an_lansare="${filmProps.an_lansare}"
                data-rating="${filmProps.rating}" 
                data-gen="${filmProps.gen}">
                Editează
            </button>
            <button class="delete-btn" data-id="${film.id}">Șterge</button>
        </div>
    `;
    return card;
}

/**
 * Afișează filmele în containerul principal.
 */
function displayMovies(filme) {
    moviesContainer.innerHTML = ''; 
    if (filme.length === 0) {
        moviesContainer.innerHTML = '<p>Nu există filme în catalog. Fii primul care adaugă!</p>';
        return;
    }

    filme.forEach(film => {
        moviesContainer.appendChild(createMovieCard(film));
    });
}


// --- Logica Modalului de Editare ---

function openEditModal(filmData) {
    // Populăm formularul de editare cu datele filmului selectat
    document.getElementById('edit-id').value = filmData.id;
    document.getElementById('edit-titlu').value = filmData.titlu;
    document.getElementById('edit-regizor').value = filmData.regizor;
    document.getElementById('edit-an_lansare').value = filmData.an_lansare;
    document.getElementById('edit-rating').value = filmData.rating;
    document.getElementById('edit-gen').value = filmData.gen;
    editModal.style.display = 'block';
}

function closeEditModal() {
    editModal.style.display = 'none';
}


// --- Logica de Căutare/Filtrare ---

function filterMovies() {
    const query = searchInput.value.toLowerCase();
    
    // Filtrează lista completă de filme stocată în allMovies
    const filteredMovies = allMovies.filter(film => {
        // Caută după titlu SAU regizor
        const titluMatch = film.titlu.toLowerCase().includes(query);
        const regizorMatch = film.regizor.toLowerCase().includes(query);

        return titluMatch || regizorMatch;
    });
    
    displayMovies(filteredMovies);
}

// --- Logica de Comunicare cu API (Fetch API) ---

/**
 * 1. Preluarea filmelor (GET /api/filme) - ACTUALIZAT pentru CĂUTARE
 */
async function fetchMovies() {
    try {
        moviesContainer.innerHTML = '<p>Se încarcă filmele...</p>';
        
        // Timeout robust pentru a ajuta la diagnosticarea erorilor de rețea
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 secunde timeout

        const response = await fetch(API_URL, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            throw new Error(`Eroare HTTP: ${response.status}`);
        }
        
        const filme = await response.json();
        
        allMovies = filme; // Salvează lista completă
        
        // Ne asigurăm că searchInput există înainte de a apela filterMovies, deși ar trebui să existe
        if (searchInput) {
            filterMovies(); // Afișează lista inițială (sau cea filtrată dacă s-a căutat deja)
        } else {
            // Dacă searchInput ar fi null (caz improbabil), afișăm direct toate filmele.
            displayMovies(allMovies);
        }


    } catch (error) {
        // Logica de eroare returnează un mesaj clar de rețea
        if (error.name === 'AbortError' || error.message.includes('Failed to fetch')) {
             console.error('Eroare la preluarea filmelor: Serverul nu răspunde. (Rețea sau port blocat)');
             // Afișează o eroare explicită pe ecran
             moviesContainer.innerHTML = `<p class="error">A apărut o eroare la conectarea cu serverul Flask pe portul 8000. Asigură-te că rulează! (Verifică terminalul WSL)</p>`;
        } else {
            console.error('Eroare la preluarea filmelor:', error);
            // Afișează eroarea exactă pe ecran pentru diagnosticare
            moviesContainer.innerHTML = `<p class="error">A apărut o eroare necunoscută: ${error.message}</p>`;
        }
        // Ieșim din funcție imediat după afișarea erorii
        return; 
    }
}

/**
 * 2. Adăugarea unui film nou (POST /api/filme) 
 */
async function addMovie(event) {
    event.preventDefault(); 

    const formData = new FormData(movieForm);
    const titlu = formData.get('titlu').trim();
    const regizor = formData.get('regizor').trim();

    // [VALIDARE] Înlocuim alert() cu mesaj personalizat
    if (!titlu || !regizor) {
        displayMessageBox("Titlul și Regizorul sunt câmpuri obligatorii!", "error");
        return; 
    }

    const movieData = {
        titlu: titlu,
        regizor: regizor,
        gen: formData.get('gen').trim(),
        an_lansare: parseInt(formData.get('an_lansare')) || null, 
        rating: parseFloat(formData.get('rating')) || null 
    };
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(movieData) 
        });

        if (response.status === 201) { 
            const newFilm = await response.json();
            displayMessageBox(`Filmul "${newFilm.titlu}" a fost adăugat!`, "success"); // Înlocuit alert()
            movieForm.reset(); 
            
            // Dacă adăugarea a reușit, apelăm fetchMovies pentru a reîmprospăta.
            // Dacă fetchMovies eșuează aici, va afișa eroarea, dar cel puțin adăugarea a fost confirmată.
            fetchMovies(); 
            
        } else {
            const error = await response.json();
            // Aici se afișează eroarea SQL (cum ar fi 'UNIQUE constraint failed: filme.titlu')
            displayMessageBox(`Eroare la adăugare: ${error.message || 'Verifică datele introduse.'}`, "error"); // Înlocuit alert()
        }
    } catch (error) {
        console.error('Eroare la trimiterea filmului:', error);
        displayMessageBox('Eroare de rețea. Nu s-a putut conecta la server.', "error"); // Înlocuit alert()
    }
}

/**
 * 3. Actualizarea unui film (PUT /api/filme/<id>) 
 */
async function editMovie(event) {
    event.preventDefault(); 
    
    const formData = new FormData(editMovieForm);
    const filmId = formData.get('id');

    const movieData = {
        titlu: formData.get('titlu').trim(),
        regizor: formData.get('regizor').trim(),
        gen: formData.get('gen').trim(),
        an_lansare: parseInt(formData.get('an_lansare')) || null, 
        rating: parseFloat(formData.get('rating')) || null 
    };
    
    if (!movieData.titlu || !movieData.regizor) {
        displayMessageBox("Titlul și Regizorul sunt obligatorii pentru editare!", "error"); // Înlocuit alert()
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${filmId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(movieData) 
        });

        if (response.status === 200) { 
            closeEditModal(); 
            fetchMovies();
            displayMessageBox('Filmul a fost actualizat cu succes!', "success"); // Înlocuit alert()
        } else {
            const error = await response.json();
            displayMessageBox(`Eroare la actualizare: ${error.message || 'Verifică datele introduse.'}`, "error"); // Înlocuit alert()
        }
    } catch (error) {
        console.error('Eroare la actualizarea filmului:', error);
        displayMessageBox('Eroare de rețea. Nu s-a putut conecta la server.', "error"); // Înlocuit alert()
    }
}

/**
 * 4. Ștergerea unui film (DELETE /api/filme/<id>)
 */
async function deleteMovie(id) {
    // [CONFIRMARE] Înlocuim confirm() cu modal de mesaj personalizat
    if (await showCustomConfirm('Ești sigur că vrei să ștergi acest film din catalog?') === false) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        if (response.status === 204) { 
            displayMessageBox('Film șters cu succes!', "success"); // Înlocuit alert()
            fetchMovies(); 
        } else {
             // Un răspuns DELETE poate să nu aibă body, dar încercăm să extragem eroarea JSON
            const errorText = await response.text();
            try {
                const error = JSON.parse(errorText);
                displayMessageBox(`Eroare la ștergere: ${error.message || 'A apărut o eroare necunoscută.'}`, "error"); // Înlocuit alert()
            } catch {
                 displayMessageBox(`Eroare la ștergere: Serverul a returnat un răspuns neașteptat. Status: ${response.status}`, "error");
            }
        }
    } catch (error) {
        console.error('Eroare la ștergere:', error);
        displayMessageBox('Eroare de rețea. Verifică serverul și conexiunea.', "error"); // Înlocuit alert()
    }
}


// --- Inițializare: Ascultarea evenimentelor ---

// 1. Ascultă evenimentul de 'submit' pe formularul de adăugare
movieForm.addEventListener('submit', addMovie);

// 2. Ascultă evenimentul de 'submit' pe formularul de editare
editMovieForm.addEventListener('submit', editMovie);

// 3. Ascultă evenimentul de 'input' pe câmpul de căutare
searchInput.addEventListener('input', filterMovies);

// 4. Ascultă click-urile pe containerul de filme (pentru Șterge și Editează)
moviesContainer.addEventListener('click', (event) => {
    const target = event.target;
    const id = target.getAttribute('data-id');

    // Șterge
    if (target.classList.contains('delete-btn')) {
        deleteMovie(id);
    } 
    
    // Editează
    else if (target.classList.contains('edit-btn')) {
        // Preluăm toate datele de pe butonul de editare
        const filmData = {
            id: id,
            titlu: target.getAttribute('data-titlu'),
            regizor: target.getAttribute('data-regizor'),
            an_lansare: target.getAttribute('data-an_lansare'),
            rating: target.getAttribute('data-rating'),
            gen: target.getAttribute('data-gen')
        };
        openEditModal(filmData);
    }
});

// 5. Logica de închidere a modalului
closeModalBtn.addEventListener('click', closeEditModal);
window.addEventListener('click', (event) => {
    if (event.target == editModal) {
        closeEditModal();
    }
});

// 6. Încarcă filmele la prima încărcare a paginii
document.addEventListener('DOMContentLoaded', fetchMovies);
