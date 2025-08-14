// Importar módulos de Firebase
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

// Verificar si estamos en la página de login o registro
const isLoginPage = window.location.href.includes('login.html');
const isRegisterPage = window.location.href.includes('register.html');

// Verificar si el usuario ya está autenticado
onAuthStateChanged(auth, (user) => {
    if (user && (isLoginPage || isRegisterPage)) {
        // Si el usuario está autenticado y está en login o registro, redirigir al dashboard
        window.location.href = 'dashboard.html';
    }
});

// Función para mostrar mensajes de error
function mostrarError(mensaje) {
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.textContent = mensaje;
    errorMessage.classList.remove('hidden');
    
    // Ocultar el mensaje después de 5 segundos
    setTimeout(() => {
        errorMessage.classList.add('hidden');
    }, 5000);
}

// Manejar el formulario de registro
if (isRegisterPage) {
    const registerForm = document.getElementById('registerForm');
    
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const nombre = document.getElementById('nombre').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Validar que las contraseñas coincidan
        if (password !== confirmPassword) {
            mostrarError('Las contraseñas no coinciden');
            return;
        }
        
        try {
            // Crear usuario en Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Guardar información adicional en Firestore
            await setDoc(doc(db, "users", user.uid), {
                nombre: nombre,
                email: email,
                rol: "dueño", // El primer usuario registrado será el dueño
                fechaRegistro: new Date()
            });
            
            // Redirigir al dashboard
            window.location.href = 'dashboard.html';
            
        } catch (error) {
            console.error("Error al registrar usuario:", error);
            
            // Mostrar mensaje de error según el código
            switch(error.code) {
                case 'auth/email-already-in-use':
                    mostrarError('El correo electrónico ya está en uso');
                    break;
                case 'auth/invalid-email':
                    mostrarError('El correo electrónico no es válido');
                    break;
                case 'auth/weak-password':
                    mostrarError('La contraseña es demasiado débil');
                    break;
                default:
                    mostrarError('Error al crear la cuenta. Inténtalo de nuevo.');
            }
        }
    });
}

// Manejar el formulario de login
if (isLoginPage) {
    const loginForm = document.getElementById('loginForm');
    
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            // Iniciar sesión con Firebase Auth
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Verificar si el usuario existe en Firestore
            const userDoc = await getDoc(doc(db, "users", user.uid));
            
            // Si el usuario no existe en Firestore, crearlo
            if (!userDoc.exists()) {
                await setDoc(doc(db, "users", user.uid), {
                    nombre: user.displayName || email.split('@')[0],
                    email: email,
                    rol: "dueño", // Asignar rol de dueño
                    fechaRegistro: new Date()
                });
                console.log("Usuario creado en Firestore con rol de dueño");
            }
            
            // Redirigir al dashboard
            window.location.href = 'dashboard.html';
            
        } catch (error) {
            console.error("Error al iniciar sesión:", error);
            
            // Mostrar mensaje de error según el código
            switch(error.code) {
                case 'auth/user-not-found':
                case 'auth/wrong-password':
                    mostrarError('Correo electrónico o contraseña incorrectos');
                    break;
                case 'auth/invalid-email':
                    mostrarError('El correo electrónico no es válido');
                    break;
                case 'auth/user-disabled':
                    mostrarError('Esta cuenta ha sido deshabilitada');
                    break;
                default:
                    mostrarError('Error al iniciar sesión. Inténtalo de nuevo.');
            }
        }
    });
}