import { collection, query, where, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, onSnapshot, orderBy } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

const DOM = {
    section: document.getElementById('notes-section'),
    grid: document.getElementById('notes-grid'),
    btnAdd: document.getElementById('btn-add-note'),
    pinnedContainer: document.getElementById('dashboard-pinned-notes'),
    pinnedList: document.getElementById('pinned-notes-list')
};

let db = null;
let userId = null;
let notes = [];
let unsubscribe = null;
const saveTimeouts = {};

const NOTE_COLORS = ['yellow', 'pink', 'blue', 'green', 'purple'];

export function initNotes(firestoreDb, uid) {
    db = firestoreDb;
    userId = uid;

    if (!DOM.btnAdd) return;

    // Events
    if (!DOM.btnAdd.hasAttribute('data-bound')) {
        DOM.btnAdd.addEventListener('click', createNote);
        DOM.btnAdd.setAttribute('data-bound', 'true');
    }
    
    // Listen to updates from DOM
    if (!DOM.grid.hasAttribute('data-bound')) {
        DOM.grid.addEventListener('input', handleInput);
        DOM.grid.addEventListener('click', handleClick);
        DOM.grid.addEventListener('mousedown', handleMousedown);
        DOM.grid.setAttribute('data-bound', 'true');
    }
    
    if (!DOM.pinnedList.hasAttribute('data-bound')) {
        DOM.pinnedList.addEventListener('input', handleInput);
        DOM.pinnedList.addEventListener('click', handleClick);
        DOM.pinnedList.addEventListener('mousedown', handleMousedown);
        DOM.pinnedList.setAttribute('data-bound', 'true');
    }

    loadNotes();
}

function loadNotes() {
    if (!db || !userId) return;

    const notesRef = collection(db, "notas");
    const q = query(
        notesRef, 
        where("userId", "==", userId)
    );

    // Sync in real time
    if (unsubscribe) unsubscribe();
    
    unsubscribe = onSnapshot(q, (snapshot) => {
        notes = [];
        snapshot.forEach((docSnap) => {
            notes.push({ id: docSnap.id, ...docSnap.data() });
        });
        
        // Sort by creation internally
        notes.sort((a, b) => {
            const timeA = a.createdAt ? a.createdAt.toMillis() : 0;
            const timeB = b.createdAt ? b.createdAt.toMillis() : 0;
            return timeB - timeA; // newest first
        });

        renderNotes();
    }, (error) => {
        console.error("Error listening to notes:", error);
    });
}

async function createNote() {
    if (!db || !userId) return;

    const randomColor = NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)];
    const newNote = {
        content: '',
        color: randomColor,
        pinned: false,
        userId: userId,
        createdAt: serverTimestamp()
    };

    try {
        await addDoc(collection(db, "notas"), newNote);
    } catch (e) {
        console.error("Error al crear la nota:", e);
    }
}

function renderNotes() {
    const pinnedNotes = notes.filter(n => n.pinned);
    
    // Render Dashboard Pinned Notes
    if (DOM.pinnedContainer && DOM.pinnedList) {
        if (pinnedNotes.length > 0) {
            DOM.pinnedContainer.style.display = 'block';
            DOM.pinnedList.innerHTML = pinnedNotes.map(n => createNoteHTML(n)).join('');
        } else {
            DOM.pinnedContainer.style.display = 'none';
            DOM.pinnedList.innerHTML = '';
        }
    }

    // Render Main Notes Grid
    if (DOM.grid) {
        DOM.grid.innerHTML = notes.map(n => createNoteHTML(n)).join('');
    }
}

function createNoteHTML(note) {
    // Build color swatches
    const colorSwatches = NOTE_COLORS.map(c => `
        <div class="color-dot color-${c} ${note.color === c ? 'active' : ''}" data-color="${c}" title="Cambiar a ${c}"></div>
    `).join('');

    return `
        <div class="note-card ${note.color}" data-id="${note.id}">
            <div class="note-content" contenteditable="true" data-placeholder="Escribe algo aquí...">${note.content || ''}</div>
            <div class="note-footer">
                <div class="note-toolbar">
                    <button type="button" class="tool-btn" data-command="bold" title="Negrita"><i class="fa-solid fa-bold"></i></button>
                    <button type="button" class="tool-btn" data-command="italic" title="Cursiva"><i class="fa-solid fa-italic"></i></button>
                    <button type="button" class="tool-btn" data-command="underline" title="Subrayado"><i class="fa-solid fa-underline"></i></button>
                    <button type="button" class="tool-btn" data-command="strikeThrough" title="Tachado"><i class="fa-solid fa-strikethrough"></i></button>
                    <button type="button" class="tool-btn" data-command="insertUnorderedList" title="Lista"><i class="fa-solid fa-list-ul"></i></button>
                </div>
                <div class="note-actions">
                    <div class="color-picker-container">
                        <button type="button" class="btn-note-action" title="Cambiar color">
                            <i class="fa-solid fa-palette"></i>
                        </button>
                        <div class="note-colors-popup">
                            ${colorSwatches}
                        </div>
                    </div>
                    <button class="btn-note-action ${note.pinned ? 'active-pin' : ''}" data-action="pin" title="${note.pinned ? 'Desfijar del inicio' : 'Fijar en inicio'}">
                        <i class="fa-solid fa-thumbtack"></i>
                    </button>
                    <button class="btn-note-action" data-action="delete" title="Borrar nota">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function handleInput(e) {
    if (e.target.classList.contains('note-content')) {
        const card = e.target.closest('.note-card');
        if (!card) return;
        
        const noteId = card.dataset.id;
        const newContent = e.target.innerHTML;

        // Limitar actualización inmediata UI, pero propagar localmente
        const note = notes.find(n => n.id === noteId);
        if (note) note.content = newContent;

        // Debounce autosave (800ms)
        if (saveTimeouts[noteId]) {
            clearTimeout(saveTimeouts[noteId]);
        }
        
        saveTimeouts[noteId] = setTimeout(() => {
            saveNoteContent(noteId, newContent);
        }, 800);
    }
}

async function saveNoteContent(id, content) {
    if (!db) return;
    try {
        const noteRef = doc(db, "notas", id);
        await updateDoc(noteRef, { content: content });
    } catch (e) {
        console.error("Error auto-guardando nota:", e);
    }
}

function handleMousedown(e) {
    const toolBtn = e.target.closest('.tool-btn');
    if (toolBtn) {
        // Prevenir la pérdida de foco en el editor de texto
        e.preventDefault();
    }
}

async function handleClick(e) {
    const actionBtn = e.target.closest('.btn-note-action');
    const colorDot = e.target.closest('.color-dot');
    const toolBtn = e.target.closest('.tool-btn');
    
    if (toolBtn) {
        const command = toolBtn.dataset.command;
        document.execCommand(command, false, null);
        
        // Disparar input para asegurar guardado
        const card = toolBtn.closest('.note-card');
        if (card) {
            const editor = card.querySelector('.note-content');
            const event = new Event('input', { bubbles: true });
            editor.dispatchEvent(event);
        }
        return;
    }
    
    if (actionBtn) {
        const action = actionBtn.dataset.action;
        const card = actionBtn.closest('.note-card');
        const noteId = card.dataset.id;
        const note = notes.find(n => n.id === noteId);
        
        if (action === 'delete') {
            await deleteDoc(doc(db, "notas", noteId));
        } else if (action === 'pin' && note) {
            await updateDoc(doc(db, "notas", noteId), { pinned: !note.pinned });
        }
    }
    
    if (colorDot) {
        const card = colorDot.closest('.note-card');
        const noteId = card.dataset.id;
        const newColor = colorDot.dataset.color;
        
        // Update FireStore
        await updateDoc(doc(db, "notas", noteId), { color: newColor });
    }
}

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

export function clearNotes() {
    if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
    }
    notes = [];
    db = null;
    userId = null;
    if (DOM.grid) DOM.grid.innerHTML = '';
    if (DOM.pinnedList) DOM.pinnedList.innerHTML = '';
}
