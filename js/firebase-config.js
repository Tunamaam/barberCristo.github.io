// Configuración e inicialización de Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";

// Configuración de Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDqxkd_WUQ__zo40Gmst4MJfXPAc1paVcM",
    authDomain: "barberiacristofer.firebaseapp.com",
    projectId: "barberiacristofer",
    storageBucket: "barberiacristofer.firebasestorage.app",
    messagingSenderId: "837532288123",
    appId: "1:837532288123:web:1759eb3a59bd61d3c18ede"
};

// Inicializar Firebase solo si no está ya inicializado
let app;
let auth;
let db;

try {
    // Intenta obtener la app existente
    app = firebase.app();
    console.log("Firebase ya está inicializado");
} catch (error) {
    // Si no existe, inicializa Firebase
    app = initializeApp(firebaseConfig);
    console.log("Firebase inicializado por primera vez");
}

// Obtener instancias de Auth y Firestore
auth = getAuth(app);
db = getFirestore(app);

// Exportar para uso en otros archivos
export { app, auth, db };
