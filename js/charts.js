// Importar Chart.js
import { Chart, registerables } from 'https://cdn.jsdelivr.net/npm/chart.js@3.7.0/+esm';
import { collection, query, where, getDocs, Timestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { db } from './firebase-config.js';

// Registrar componentes de Chart.js
Chart.register(...registerables);

// Función para obtener datos de ingresos semanales
async function obtenerDatosIngresosSemana(userId, rol) {
    // Obtener fechas para la última semana
    const hoy = new Date();
    const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const labels = [];
    const valores = [];
    
    // Inicializar valores en 0 para cada día
    for (let i = 6; i >= 0; i--) {
        const fecha = new Date(hoy);
        fecha.setDate(hoy.getDate() - i);
        labels.push(diasSemana[fecha.getDay()]);
        valores.push(0);
    }
    
    // Fecha de inicio (hace 7 días)
    const fechaInicio = new Date(hoy);
    fechaInicio.setDate(hoy.getDate() - 6);
    fechaInicio.setHours(0, 0, 0, 0);
    
    // Fecha fin (hoy)
    const fechaFin = new Date(hoy);
    fechaFin.setHours(23, 59, 59, 999);
    
    try {
        // Crear query según el rol
        let registrosQuery;
        
        if (rol === 'dueño') {
            registrosQuery = query(
                collection(db, "registrosCortes"),
                where("fecha", ">=", Timestamp.fromDate(fechaInicio)),
                where("fecha", "<=", Timestamp.fromDate(fechaFin))
            );
        } else {
            registrosQuery = query(
                collection(db, "registrosCortes"),
                where("empleadoId", "==", userId),
                where("fecha", ">=", Timestamp.fromDate(fechaInicio)),
                where("fecha", "<=", Timestamp.fromDate(fechaFin))
            );
        }
        
        const querySnapshot = await getDocs(registrosQuery);
        
        // Procesar resultados
        querySnapshot.forEach((doc) => {
            const registro = doc.data();
            const fecha = registro.fecha.toDate();
            const diaIndex = 6 - Math.floor((fechaFin - fecha) / (1000 * 60 * 60 * 24));
            
            if (diaIndex >= 0 && diaIndex < 7) {
                valores[diaIndex] += registro.precio;
            }
        });
        
        return { labels, valores };
        
    } catch (error) {
        console.error("Error al obtener datos de ingresos:", error);
        return { labels, valores };
    }
}

// Función para obtener datos de cortes por tipo
async function obtenerDatosCortesporTipo(userId, rol) {
    const labels = [];
    const valores = [];
    const cortesMap = new Map();
    
    // Fecha de inicio (hace 30 días)
    const hoy = new Date();
    const fechaInicio = new Date(hoy);
    fechaInicio.setDate(hoy.getDate() - 30);
    fechaInicio.setHours(0, 0, 0, 0);
    
    // Fecha fin (hoy)
    const fechaFin = new Date(hoy);
    fechaFin.setHours(23, 59, 59, 999);
    
    try {
        // Crear query según el rol
        let registrosQuery;
        
        if (rol === 'dueño') {
            registrosQuery = query(
                collection(db, "registrosCortes"),
                where("fecha", ">=", Timestamp.fromDate(fechaInicio)),
                where("fecha", "<=", Timestamp.fromDate(fechaFin))
            );
        } else {
            registrosQuery = query(
                collection(db, "registrosCortes"),
                where("empleadoId", "==", userId),
                where("fecha", ">=", Timestamp.fromDate(fechaInicio)),
                where("fecha", "<=", Timestamp.fromDate(fechaFin))
            );
        }
        
        const querySnapshot = await getDocs(registrosQuery);
        
        // Procesar resultados
        querySnapshot.forEach((doc) => {
            const registro = doc.data();
            const corteNombre = registro.corteNombre;
            
            if (cortesMap.has(corteNombre)) {
                cortesMap.set(corteNombre, cortesMap.get(corteNombre) + 1);
            } else {
                cortesMap.set(corteNombre, 1);
            }
        });
        
        // Convertir mapa a arrays para el gráfico
        cortesMap.forEach((cantidad, corte) => {
            labels.push(corte);
            valores.push(cantidad);
        });
        
        return { labels, valores };
        
    } catch (error) {
        console.error("Error al obtener datos de cortes por tipo:", error);
        return { labels, valores };
    }
}

// Inicializar gráficos cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', async () => {
    // Los gráficos se inicializarán desde dashboard.js cuando se carguen los datos del usuario
});

// Exportar funciones para usar en dashboard.js
export { obtenerDatosIngresosSemana, obtenerDatosCortesporTipo };