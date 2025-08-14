// Importar módulos de Firebase
import { onAuthStateChanged, signOut, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { 
    collection, 
    addDoc, 
    getDocs, 
    doc, 
    getDoc, 
    updateDoc, 
    deleteDoc, 
    serverTimestamp, 
    query, 
    orderBy,
    where,
    setDoc
} from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { auth, db } from './firebase-config.js';

// Referencias a elementos del DOM
const userNameElement = document.getElementById('userName');
const userRoleElement = document.getElementById('userRole');
const userMenuButton = document.getElementById('userMenuButton');
const userMenu = document.getElementById('userMenu');
const logoutButton = document.getElementById('logoutButton');
const tablaEmpleados = document.getElementById('tablaEmpleados');
const nuevoEmpleadoBtn = document.getElementById('nuevoEmpleadoBtn');
const empleadoModal = document.getElementById('empleadoModal');
const cerrarModalBtn = document.getElementById('cerrarModalBtn');
const empleadoForm = document.getElementById('empleadoForm');
const modalTitle = document.getElementById('modalTitle');
const confirmarEliminarModal = document.getElementById('confirmarEliminarModal');
const cancelarEliminarBtn = document.getElementById('cancelarEliminarBtn');
const confirmarEliminarBtn = document.getElementById('confirmarEliminarBtn');

// Variables globales
let currentUser = null;
let empleadoIdToDelete = null;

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
        
        // Cargar empleados
        cargarEmpleados();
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

// Cargar empleados desde Firestore
async function cargarEmpleados() {
    try {
        tablaEmpleados.innerHTML = '<tr><td colspan="4" class="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Cargando empleados...</td></tr>';
        
        const empleadosQuery = query(
            collection(db, "users"), 
            where("rol", "==", "empleado"),
            orderBy("nombre")
        );
        const querySnapshot = await getDocs(empleadosQuery);
        
        if (querySnapshot.empty) {
            tablaEmpleados.innerHTML = '<tr><td colspan="4" class="px-6 py-4 text-center text-gray-500 dark:text-gray-400">No hay empleados registrados</td></tr>';
            return;
        }
        
        tablaEmpleados.innerHTML = '';
        
        querySnapshot.forEach((doc) => {
            const empleado = doc.data();
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700';
            
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm font-medium text-gray-900 dark:text-white">${empleado.nombre}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900 dark:text-white">${empleado.email}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900 dark:text-white">${new Date(empleado.fechaRegistro.seconds * 1000).toLocaleDateString()}</div>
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
            
            tablaEmpleados.appendChild(row);
        });
        
        // Agregar event listeners a los botones de editar y eliminar
        document.querySelectorAll('.editar-btn').forEach(btn => {
            btn.addEventListener('click', () => editarEmpleado(btn.dataset.id));
        });
        
        document.querySelectorAll('.eliminar-btn').forEach(btn => {
            btn.addEventListener('click', () => mostrarConfirmacionEliminar(btn.dataset.id));
        });
        
    } catch (error) {
        console.error("Error al cargar empleados:", error);
        tablaEmpleados.innerHTML = '<tr><td colspan="4" class="px-6 py-4 text-center text-red-500">Error al cargar los empleados</td></tr>';
    }
}

// Abrir modal para nuevo empleado
nuevoEmpleadoBtn.addEventListener('click', () => {
    modalTitle.textContent = 'Nuevo Empleado';
    empleadoForm.reset();
    document.getElementById('empleadoId').value = '';
    document.getElementById('passwordGroup').classList.remove('hidden');
    empleadoModal.classList.remove('hidden');
});

// Cerrar modal
cerrarModalBtn.addEventListener('click', () => {
    empleadoModal.classList.add('hidden');
});

// Cerrar modal al hacer clic fuera de él
empleadoModal.addEventListener('click', (e) => {
    if (e.target === empleadoModal) {
        empleadoModal.classList.add('hidden');
    }
});

// Editar empleado
async function editarEmpleado(id) {
    try {
        const empleadoDoc = await getDoc(doc(db, "users", id));
        
        if (empleadoDoc.exists()) {
            const empleado = empleadoDoc.data();
            
            // Llenar formulario
            document.getElementById('empleadoId').value = id;
            document.getElementById('nombre').value = empleado.nombre;
            document.getElementById('email').value = empleado.email;
            
            // Ocultar campos de contraseña para edición
            document.getElementById('passwordGroup').classList.add('hidden');
            
            // Cambiar título del modal
            modalTitle.textContent = 'Editar Empleado';
            
            // Mostrar modal
            empleadoModal.classList.remove('hidden');
        } else {
            console.error("No se encontró el empleado");
        }
    } catch (error) {
        console.error("Error al cargar el empleado:", error);
    }
}

// Guardar empleado (nuevo o edición)
empleadoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const empleadoId = document.getElementById('empleadoId').value;
    const nombre = document.getElementById('nombre').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password')?.value;
    
    try {
        if (empleadoId) {
            // Actualizar empleado existente
            await updateDoc(doc(db, "users", empleadoId), {
                nombre
            });
            
            // Cerrar modal y recargar empleados
            empleadoModal.classList.add('hidden');
            cargarEmpleados();
            
        } else {
            // Crear nuevo empleado
            // 1. Crear usuario en Authentication
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // 2. Guardar datos en Firestore
            await setDoc(doc(db, "users", user.uid), {
                nombre,
                email,
                rol: "empleado",
                fechaRegistro: serverTimestamp()
            });
            
            // Cerrar modal y recargar empleados
            empleadoModal.classList.add('hidden');
            cargarEmpleados();
        }
        
    } catch (error) {
        console.error("Error al guardar el empleado:", error);
        // Mostrar notificación de error
        alert(`Error: ${error.message}`);
    }
});

// Mostrar modal de confirmación para eliminar
function mostrarConfirmacionEliminar(id) {
    empleadoIdToDelete = id;
    confirmarEliminarModal.classList.remove('hidden');
}

// Cerrar modal de confirmación
cancelarEliminarBtn.addEventListener('click', () => {
    confirmarEliminarModal.classList.add('hidden');
    empleadoIdToDelete = null;
});

// Cerrar modal al hacer clic fuera de él
confirmarEliminarModal.addEventListener('click', (e) => {
    if (e.target === confirmarEliminarModal) {
        confirmarEliminarModal.classList.add('hidden');
        empleadoIdToDelete = null;
    }
});

// Eliminar empleado
confirmarEliminarBtn.addEventListener('click', async () => {
    if (!empleadoIdToDelete) return;
    
    try {
        // Nota: En una implementación real, también deberías eliminar el usuario de Authentication
        // Esto requeriría funciones de Firebase Cloud Functions o Admin SDK
        await deleteDoc(doc(db, "users", empleadoIdToDelete));
        
        // Cerrar modal y recargar empleados
        confirmarEliminarModal.classList.add('hidden');
        empleadoIdToDelete = null;
        cargarEmpleados();
        
    } catch (error) {
        console.error("Error al eliminar el empleado:", error);
        alert(`Error: ${error.message}`);
    }
});