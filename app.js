// --- CONFIGURACIÓN Y SELECTORES ---
const STORAGE_KEY = 'article_reviews_v1';
const form = document.getElementById('review-form');
const ratingInput = document.getElementById('rating');
const ratingError = document.getElementById('rating-error');
const statusDiv = document.getElementById('connection-status');
const submissionList = document.getElementById('submission-list');

// --- 1. GESTIÓN DE CONEXIÓN ---
function updateStatus() {
    const isOnline = navigator.onLine;
    statusDiv.className = `status-bubble ${isOnline ? 'online' : 'offline'}`;
    statusDiv.textContent = isOnline ? "🟢 Conectado - Envío inmediato activo" : "🔴 Modo Offline - Datos en espera";
    
    if (isOnline) syncData(); // Al volver a estar online, intenta enviar
}

window.addEventListener('online', updateStatus);
window.addEventListener('offline', updateStatus);

// --- 2. VALIDACIÓN INTERACTIVA ---
ratingInput.addEventListener('input', () => {
    const val = parseFloat(ratingInput.value);
    if (isNaN(ratingInput.value) && ratingInput.value !== "") {
        ratingError.textContent = "❌ Solo se permiten números decimales.";
    } else if (val < 0 || val > 10) {
        ratingError.textContent = "⚠️ La calificación debe ser entre 0 y 10.";
    } else {
        ratingError.textContent = "";
    }
});

// Prevenir caracteres no numéricos extraños (como la 'e')
ratingInput.addEventListener('keydown', (e) => {
    if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
});

// --- 3. PROCESAMIENTO DE DATOS ---
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const ratingVal = parseFloat(ratingInput.value);
    if (ratingVal < 0 || ratingVal > 10) return;

    const newReview = {
        id: Date.now(),
        rating: ratingVal,
        comments: document.getElementById('comments').value,
        timestamp: new Date().toLocaleTimeString(),
        status: navigator.onLine ? 'sent' : 'pending'
    };

    saveToStorage(newReview);
    form.reset();
    renderHistory();
});

function saveToStorage(item) {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    history.push(item);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    
    if (item.status === 'pending') {
        alert("Guardado localmente. Se enviará al detectar internet.");
    }
}

// --- 4. ACCIONES DE HISTORIAL ---
function deleteItem(id) {
    let history = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const item = history.find(i => i.id === id);
    const confirmMsg = item.status === 'pending' ? "¿Cancelar este envío pendiente?" : "¿Eliminar registro?";

    if (confirm(confirmMsg)) {
        history = history.filter(i => i.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
        renderHistory();
    }
}

document.getElementById('btn-clear-all').addEventListener('click', () => {
    if (confirm("¿Borrar todo el historial de este periodo?")) {
        localStorage.removeItem(STORAGE_KEY);
        renderHistory();
    }
});

// --- 5. RENDERIZADO Y SINCRONIZACIÓN ---
function renderHistory() {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    submissionList.innerHTML = '';
    
    document.getElementById('empty-state').classList.toggle('hidden', history.length > 0);

    history.reverse().forEach(item => {
        const li = document.createElement('li');
        li.className = `history-item ${item.status}`;
        
        const isPending = item.status === 'pending';
        
        li.innerHTML = `
            <div>
                <strong>Nota: ${item.rating.toFixed(1)}</strong> <small>(${item.timestamp})</small><br>
                <span>${item.comments.substring(0, 40)}...</span>
            </div>
            <div style="text-align: right">
                <div style="font-size: 0.7rem; margin-bottom: 5px">
                    ${isPending ? '⏳ PENDIENTE' : '✅ ENVIADO'}
                </div>
                <button class="btn-action" onclick="deleteItem(${item.id})">
                    ${isPending ? 'Cancelar' : 'Eliminar'}
                </button>
            </div>
        `;
        submissionList.appendChild(li);
    });
}

function syncData() {
    let history = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    let changed = false;

    history = history.map(item => {
        if (item.status === 'pending') {
            item.status = 'sent'; // Aquí iría el fetch() real a la API
            changed = true;
        }
        return item;
    });

    if (changed) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
        renderHistory();
        console.log("Sincronización exitosa con el servidor.");
    }
}

// Registro de Service Worker (Simulado para que funcione Offline)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(err => console.log('SW fail', err));
    });
}

// Inicio
updateStatus();
renderHistory();