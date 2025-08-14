// Importar módulos de Firebase
import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { collection, addDoc, getDocs, doc, getDoc, updateDoc, deleteDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";

// Referencias a elementos del DOM
const userNameElement = document.getElementById('userName');
const userRoleElement = document.getElementById('userRole');
const userMenuButton = document.getElementById('userMenuButton');
const userMenu = document.getElementById('userMenu');
const logoutButton = document.getElementById('logoutButton');
const tablaCortes = document.getElementById('tablaCortes');
const nuevoCorteBtn = document.getElementById('nuevoCorteBtn');
const corteModal = document.getElementById('corteModal');
const cerrarModalBtn = document.getElementById('cerrarModalBtn');
const corteForm = document.getElementById('corteForm');
const modalTitle = document.getElementById('modalTitle');
const confirmarEliminarModal = document.getElementById('confirmarEliminarModal');
const cancelarEliminarBtn = document.getElementById('cancelarEliminarBtn');
const confirmarEliminarBtn = document.getElementById('confirmarEliminarBtn');

// Variables globales
let currentUser = null;
let corteIdToDelete = null;

// Verificar estado de autenticación
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        
        // Obtener datos del usuario desde Firestore
        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
            const userData = userDoc.data();
            userNameElement.textContent = userData.nombre;
            userRoleElement.textContent = `Rol: ${userData.rol}`;
            
            // Verificar rol
            if (userData.rol !== 'dueño') {
                // Redirigir si no es dueño
                window.location.href = 'dashboard.html';
            }
        } else {
            console.error("No se encontraron datos del usuario");
            signOut(auth).then(() => {
                window.location.href = '../index.html';
            });
        }
        
        // Cargar cortes
        cargarCortes();
    } else {
        // Redirigir al login si no hay usuario autenticado
        window.location.href = '../index.html';
    }
});

// Mostrar/ocultar menú de usuario
userMenuButton.addEventListener('click', () => {
    userMenu.classList.toggle('hidden');
});

// Cerrar menú al hacer clic fuera de él
document.addEventListener('click', (e) => {
    if (!userMenuButton.contains(e.target) && !userMenu.contains(e.target)) {
        userMenu.classList.add('hidden');
    }
});

// Cerrar sesión
logoutButton.addEventListener('click', (e) => {
    e.preventDefault();
    signOut(auth).then(() => {
        window.location.href = '../index.html';
    }).catch((error) => {
        console.error("Error al cerrar sesión:", error);
    });
});

// Cargar cortes desde Firestore
async function cargarCortes() {
    try {
        tablaCortes.innerHTML = '<tr><td colspan="5" class="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Cargando cortes...</td></tr>';
        
        const cortesQuery = query(collection(db, "cortes"), orderBy("nombre"));
        const querySnapshot = await getDocs(cortesQuery);
        
        if (querySnapshot.empty) {
            tablaCortes.innerHTML = '<tr><td colspan="5" class="px-6 py-4 text-center text-gray-500 dark:text-gray-400">No hay cortes registrados</td></tr>';
            return;
        }
        
        tablaCortes.innerHTML = '';
        
        querySnapshot.forEach((doc) => {
            const corte = doc.data();
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700';
            
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm font-medium text-gray-900 dark:text-white">${corte.nombre}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900 dark:text-white">$${corte.precio.toFixed(2)}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900 dark:text-white">${corte.duracion} min</div>
                </td>
                <td class="px-6 py-4">
                    <div class="text-sm text-gray-900 dark:text-white">${corte.descripcion || 'Sin descripción'}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button class="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 mr-3 editar-btn" data-id="${doc.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 eliminar-btn" data-id="${doc.id}">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            `;
            
            tablaCortes.appendChild(row);
        });
        
        // Agregar event listeners a los botones de editar y eliminar
        document.querySelectorAll('.editar-btn').forEach(btn => {
            btn.addEventListener('click', () => editarCorte(btn.dataset.id));
        });
        
        document.querySelectorAll('.eliminar-btn').forEach(btn => {
            btn.addEventListener('click', () => mostrarConfirmacionEliminar(btn.dataset.id));
        });
        
    } catch (error) {
        console.error("Error al cargar cortes:", error);
        tablaCortes.innerHTML = '<tr><td colspan="5" class="px-6 py-4 text-center text-red-500">Error al cargar los cortes</td></tr>';
    }
}

// Abrir modal para nuevo corte
nuevoCorteBtn.addEventListener('click', () => {
    modalTitle.textContent = 'Nuevo Corte';
    corteForm.reset();
    document.getElementById('corteId').value = '';
    corteModal.classList.remove('hidden');
});

// Cerrar modal
cerrarModalBtn.addEventListener('click', () => {
    corteModal.classList.add('hidden');
});

// Cerrar modal al hacer clic fuera de él
corteModal.addEventListener('click', (e) => {
    if (e.target === corteModal) {
        corteModal.classList.add('hidden');
    }
});

// Editar corte
async function editarCorte(id) {
    try {
        const corteDoc = await getDoc(doc(db, "cortes", id));
        
        if (corteDoc.exists()) {
            const corte = corteDoc.data();
            
            // Llenar formulario
            document.getElementById('corteId').value = id;
            document.getElementById('nombre').value = corte.nombre;
            document.getElementById('precio').value = corte.precio;
            document.getElementById('duracion').value = corte.duracion;
            document.getElementById('descripcion').value = corte.descripcion || '';
            
            // Cambiar título del modal
            modalTitle.textContent = 'Editar Corte';
            
            // Mostrar modal
            corteModal.classList.remove('hidden');
        } else {
            console.error("No se encontró el corte");
        }
    } catch (error) {
        console.error("Error al cargar el corte:", error);
    }
}

// Guardar corte (nuevo o edición)
corteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const corteId = document.getElementById('corteId').value;
    const nombre = document.getElementById('nombre').value;
    const precio = parseFloat(document.getElementById('precio').value);
    const duracion = parseInt(document.getElementById('duracion').value);
    const descripcion = document.getElementById('descripcion').value;
    
    try {
        if (corteId) {
            // Actualizar corte existente
            await updateDoc(doc(db, "cortes", corteId), {
                nombre,
                precio,
                duracion,
                descripcion
            });
        } else {
            // Crear nuevo corte
            await addDoc(collection(db, "cortes"), {
                nombre,
                precio,
                duracion,
                descripcion,
                fechaCreacion: serverTimestamp()
            });
        }
        
        // Cerrar modal y recargar cortes
        corteModal.classList.add('hidden');
        cargarCortes();
        
        // Mostrar notificación de éxito (puedes implementar esto)
        
    } catch (error) {
        console.error("Error al guardar el corte:", error);
        // Mostrar notificación de error (puedes implementar esto)
    }
});

// Mostrar modal de confirmación para eliminar
function mostrarConfirmacionEliminar(id) {
    corteIdToDelete = id;
    confirmarEliminarModal.classList.remove('hidden');
}

// Cerrar modal de confirmación
cancelarEliminarBtn.addEventListener('click', () => {
    confirmarEliminarModal.classList.add('hidden');
    corteIdToDelete = null;
});

// Cerrar modal al hacer clic fuera de él
confirmarEliminarModal.addEventListener('click', (e) => {
    if (e.target === confirmarEliminarModal) {
        confirmarEliminarModal.classList.add('hidden');
        corteIdToDelete = null;
    }
});

// Eliminar corte
confirmarEliminarBtn.addEventListener('click', async () => {
    if (!corteIdToDelete) return;
    
    try {
        await deleteDoc(doc(db, "cortes", corteIdToDelete));
        
        // Cerrar modal y recargar cortes
        confirmarEliminarModal.classList.add('hidden');
        corteIdToDelete = null;
        cargarCortes();
        
        // Mostrar notificación de éxito (puedes implementar esto)
        
    } catch (error) {
        console.error("Error al eliminar el corte:", error);
        // Mostrar notificación de error (puedes implementar esto)
    }
});