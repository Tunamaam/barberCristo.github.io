// Importar módulos de Firebase
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { 
    collection, 
    getDocs, 
    doc, 
    getDoc, 
    query, 
    where, 
    orderBy,
    Timestamp
} from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { auth, db } from './firebase-config.js';

// Referencias a elementos del DOM
// Referencias a elementos del DOM
const userNameElement = document.getElementById('userName');
const userRoleElement = document.getElementById('userRole');
const userMenuButton = document.getElementById('userMenuButton');
const userMenu = document.getElementById('userMenu');
const logoutButton = document.getElementById('logoutButton');
const fechaInicioInput = document.getElementById('fechaInicio');
const fechaFinInput = document.getElementById('fechaFin');
const generarReporteBtn = document.getElementById('generarReporteBtn'); // Cambiado de filtrarBtn
const reporteResultados = document.getElementById('reporteResultados'); // Cambiado de tablaReportes
const exportarPdfBtn = document.getElementById('exportarPDFBtn'); // Nota la diferencia en mayúsculas
const exportarExcelBtn = document.getElementById('exportarExcelBtn');

// Variables globales
let currentUser = null;
let userData = null;
let reporteData = [];

// Verificar estado de autenticación
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        
        // Obtener datos del usuario desde Firestore
        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
            userData = userDoc.data();
            userNameElement.textContent = userData.nombre;
            userRoleElement.textContent = `Rol: ${userData.rol}`;
            
            // Inicializar fechas por defecto (último mes)
            const hoy = new Date();
hoy.setHours(0, 0, 0, 0); // Fijar hora para evitar salto de fecha por zona horaria

const mesAnterior = new Date();
mesAnterior.setMonth(hoy.getMonth() - 1);
mesAnterior.setHours(0, 0, 0, 0); // También fijar hora aquí

fechaInicioInput.valueAsDate = mesAnterior;
fechaFinInput.valueAsDate = hoy;

            
            // Cargar reporte inicial
            cargarReporte();
            
        } else {
            console.error("No se encontraron datos del usuario");
            signOut(auth).then(() => {
                window.location.href = '../index.html';
            });
        }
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

// Filtrar reporte por fechas (actualiza el event listener)
generarReporteBtn.addEventListener('click', () => {
    cargarReporte();
});

// Cargar reporte desde Firestore
async function cargarReporte() {
    try {
        reporteResultados.innerHTML = '<p class="text-center py-4">Cargando datos...</p>';
        
        // Validar que las fechas sean válidas
        if (!fechaInicioInput.valueAsDate || !fechaFinInput.valueAsDate) {
            reporteResultados.innerHTML = '<p class="text-center py-4 text-red-500">Por favor, selecciona fechas válidas</p>';
            return;
        }
        
        // Función para crear fechas en hora local sin conversión a UTC
        function crearFechaLocal(valor, horas = 0, minutos = 0, segundos = 0, milisegundos = 0) {
            const [anio, mes, dia] = valor.split("-").map(Number);
            return new Date(anio, mes - 1, dia, horas, minutos, segundos, milisegundos);
        }
        
        // Obtener fechas del filtro usando la nueva función
        const fechaInicio = crearFechaLocal(fechaInicioInput.value, 0, 0, 0, 0);
        let fechaFin = crearFechaLocal(fechaFinInput.value, 23, 59, 59, 999);
        
        // Obtener la fecha actual para limitar fechas futuras
        const fechaActual = new Date();
        fechaActual.setHours(23, 59, 59, 999);
        
        // Si la fecha fin es mayor a la fecha actual, limitarla a la fecha actual
        const fechaFinOriginal = new Date(fechaFin);
        if (fechaFin > fechaActual) {
            fechaFin = new Date(fechaActual);
        }
        
        // Verificar que la fecha de inicio no sea posterior a la fecha de fin
        if (fechaInicio > fechaFin) {
            reporteResultados.innerHTML = '<p class="text-center py-4 text-red-500">La fecha de inicio no puede ser posterior a la fecha de fin</p>';
            return;
        }
        
        // Formatear fechas para mostrar en formato DD/MM/YYYY
        const formatearFecha = (fecha) => {
            const dia = fecha.getDate().toString().padStart(2, '0');
            const mes = (fecha.getMonth() + 1).toString().padStart(2, '0');
            const año = fecha.getFullYear();
            return `${dia}/${mes}/${año}`;
        };
        
        // Asegurarnos de que las fechas que mostramos son exactamente las que el usuario seleccionó
        // Extraemos directamente los valores del input para mostrarlos
        const fechaInicioSeleccionada = fechaInicioInput.value;
        const fechaFinSeleccionada = fechaFinInput.value;
        
        // Convertimos el formato YYYY-MM-DD a DD/MM/YYYY para mostrar
        const fechaInicioStr = fechaInicioSeleccionada ? 
            `${fechaInicioSeleccionada.split('-')[2]}/${fechaInicioSeleccionada.split('-')[1]}/${fechaInicioSeleccionada.split('-')[0]}` : 
            formatearFecha(fechaInicio);
            
        // Para la fecha fin, usamos la fecha original seleccionada para mostrar, pero la fecha limitada para filtrar
        const fechaFinStr = fechaFinSeleccionada ? 
            `${fechaFinSeleccionada.split('-')[2]}/${fechaFinSeleccionada.split('-')[1]}/${fechaFinSeleccionada.split('-')[0]}` : 
            formatearFecha(fechaFinOriginal);
        
        // Determinar si es un día específico o un rango
        const esMismoDia = fechaInicioSeleccionada === fechaFinSeleccionada;
        let mensajePeriodo = esMismoDia 
            ? `Reporte del día <strong>${fechaInicioStr}</strong>` 
            : `Reporte del <strong>${fechaInicioStr}</strong> al <strong>${fechaFinStr}</strong>`;
        
        // Si la fecha fin fue limitada, añadir una nota al mensaje
        if (fechaFinOriginal > fechaActual) {
            mensajePeriodo += ` <span class="text-sm text-blue-500">(limitado a la fecha actual: ${formatearFecha(fechaActual)})</span>`;
        }
        
        // Crear query según el rol del usuario
        let registrosQuery;
        
        if (userData.rol === 'dueño') {
            registrosQuery = query(
                collection(db, "registrosCortes"),
                where("fecha", ">=", Timestamp.fromDate(fechaInicio)),
                where("fecha", "<=", Timestamp.fromDate(fechaFin)),
                orderBy("fecha", "desc")
            );
        } else {
            registrosQuery = query(
                collection(db, "registrosCortes"),
                where("empleadoId", "==", currentUser.uid),
                where("fecha", ">=", Timestamp.fromDate(fechaInicio)),
                where("fecha", "<=", Timestamp.fromDate(fechaFin)),
                orderBy("fecha", "desc")
            );
        }
        
        const querySnapshot = await getDocs(registrosQuery);
        
        if (querySnapshot.empty) {
            reporteResultados.innerHTML = `
                <div class="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 p-5 rounded-lg mb-6 shadow-sm reporte-container">
                    <p class="text-blue-800 dark:text-blue-200 text-lg font-medium">${mensajePeriodo}</p>
                    <p class="text-blue-600 dark:text-blue-300 mt-2">No hay registros en el período seleccionado</p>
                </div>
            `;
            reporteData = [];
            return;
        }
        
        // Agrupar datos por empleado
        const empleadosMap = new Map();
        reporteData = [];
        
        querySnapshot.forEach((doc) => {
            const registro = doc.data();
            const fecha = registro.fecha.toDate();
            
            // Formatear fecha para mostrar
            const fechaFormateada = `${formatearFecha(fecha)} ${fecha.getHours().toString().padStart(2, '0')}:${fecha.getMinutes().toString().padStart(2, '0')}`;
            
            // Guardar datos para exportación
            reporteData.push({
                fecha: fechaFormateada,
                corte: registro.corteNombre,
                precio: registro.precio,
                empleado: registro.empleadoNombre
            });
            
            // Agrupar por empleado
            if (!empleadosMap.has(registro.empleadoId)) {
                empleadosMap.set(registro.empleadoId, {
                    nombre: registro.empleadoNombre,
                    cortes: 0,
                    ingresos: 0,
                    registros: []
                });
            }
            
            const empleadoData = empleadosMap.get(registro.empleadoId);
            empleadoData.cortes++;
            empleadoData.ingresos += registro.precio;
            empleadoData.registros.push(registro);
        });
        
        // Crear HTML para el reporte agrupado por empleado
        let reporteHTML = '';
        let totalIngresos = 0;
        let totalCortes = 0;
        
        // Si es dueño y hay múltiples empleados, mostrar resumen por empleado
        if (userData.rol === 'dueño' && empleadosMap.size > 1) {
            reporteHTML = `
                <div class="mb-6">
                    <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                        </svg>
                        Resumen por Empleado
                    </h3>
                    <div class="overflow-x-auto rounded-lg shadow">
                        <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead class="bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
                                <tr>
                                    <th scope="col" class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Empleado</th>
                                    <th scope="col" class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Cortes</th>
                                    <th scope="col" class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Ingresos</th>
                                </tr>
                            </thead>
                            <tbody class="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
            `;
            
            // Agregar fila para cada empleado
            empleadosMap.forEach((empleado) => {
                totalCortes += empleado.cortes;
                totalIngresos += empleado.ingresos;
                
                reporteHTML += `
                    <tr class="hover:bg-gray-50 dark:hover:bg-gray-700 transition duration-150">
                        <td class="px-6 py-4 whitespace-nowrap">
                            <div class="text-sm font-medium text-gray-900 dark:text-white">${empleado.nombre}</div>
                        </td>
                        <td class="px-6 py-4 whitespace-nowrap">
                            <div class="text-sm text-gray-900 dark:text-white font-medium">${empleado.cortes}</div>
                        </td>
                        <td class="px-6 py-4 whitespace-nowrap">
                            <div class="text-sm text-gray-900 dark:text-white font-medium">$${empleado.ingresos.toFixed(2)}</div>
                        </td>
                    </tr>
                `;
            });
            
            reporteHTML += `
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        } else {
            // Si es empleado o solo hay un empleado, calcular totales directamente
            empleadosMap.forEach((empleado) => {
                totalCortes += empleado.cortes;
                totalIngresos += empleado.ingresos;
            });
        }
        
        // Ahora que tenemos los totales, añadimos el encabezado con las fechas
        reporteHTML = `
            <div class="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 p-5 rounded-lg mb-6 shadow-lg report-header">
                <p class="text-blue-800 dark:text-blue-200 text-xl font-medium">${mensajePeriodo}</p>
                <div class="flex flex-wrap gap-4 mt-3">
                    <div class="bg-white dark:bg-gray-800 px-4 py-3 rounded-lg shadow-sm flex items-center transform transition-all duration-300 hover:scale-105">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
                        </svg>
                        <span class="text-sm text-gray-700 dark:text-gray-300">Total de cortes: <span class="font-bold text-lg">${totalCortes}</span></span>
                    </div>
                    <div class="bg-white dark:bg-gray-800 px-4 py-3 rounded-lg shadow-sm flex items-center transform transition-all duration-300 hover:scale-105">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mr-2 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clip-rule="evenodd" />
                        </svg>
                        <span class="text-sm text-gray-700 dark:text-gray-300">Ingresos totales: <span class="font-bold text-lg">$${totalIngresos.toFixed(2)}</span></span>
                    </div>
                </div>
            </div>
        ` + reporteHTML;
        
        // Agregar tabla detallada de todos los cortes
        reporteHTML += `
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm-1 9v-1h5v2H5a1 1 0 01-1-1zm7 1h4a1 1 0 001-1v-1h-5v2zm0-4h5V8h-5v2zM9 8H4v2h5V8z" clip-rule="evenodd" />
                </svg>
                Detalle de Cortes
            </h3>
            <div class="overflow-x-auto rounded-lg shadow">
                <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead class="bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
                        <tr>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Fecha</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Corte</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Precio</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Empleado</th>
                        </tr>
                    </thead>
                    <tbody id="tablaReportesBody" class="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
        `;
        
        // Agregar filas de datos detallados con animación
        reporteData.forEach((registro, index) => {
            reporteHTML += `
                <tr class="hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-300 table-hover-effect" style="animation-delay: ${index * 0.05}s">
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm text-gray-900 dark:text-white">${registro.fecha}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm font-medium text-gray-900 dark:text-white">${registro.corte}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm text-gray-900 dark:text-white font-medium">$${registro.precio.toFixed(2)}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm text-gray-900 dark:text-white">${registro.empleado}</div>
                    </td>
                </tr>
            `;
        });
        
        reporteHTML += `
                    </tbody>
                </table>
            </div>
            <div class="mt-6 flex flex-wrap gap-4 justify-between">
                <div class="flex space-x-3">
                    <button id="exportarPDFBtn" class="export-button flex items-center px-5 py-2.5 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" clip-rule="evenodd" />
                        </svg>
                        Exportar a PDF
                    </button>
                    <button id="exportarExcelBtn" class="export-button flex items-center px-5 py-2.5 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-lg hover:from-green-700 hover:to-teal-700 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm2 10a1 1 0 10-2 0v3a1 1 0 102 0v-3zm2-3a1 1 0 011 1v5a1 1 0 11-2 0v-5a1 1 0 011-1zm4-1a1 1 0 10-2 0v7a1 1 0 102 0V8z" clip-rule="evenodd" />
                        </svg>
                        Exportar a Excel
                    </button>
                </div>
            </div>
        `;
        
        reporteResultados.innerHTML = reporteHTML;
        
        // Reasignar event listeners a los botones de exportación
        document.getElementById('exportarPDFBtn').addEventListener('click', exportarPDF);
        document.getElementById('exportarExcelBtn').addEventListener('click', exportarExcel);
        
    } catch (error) {
        console.error("Error al cargar reporte:", error);
        reporteResultados.innerHTML = '<p class="text-center py-4 text-red-500">Error al cargar los datos</p>';
    }
}

// Función para exportar a PDF (mover la función existente aquí)
function exportarPDF() {
    if (reporteData.length === 0) {
        alert('No hay datos para exportar');
        return;
    }
    
    // Importar jsPDF
    import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
        .then(() => {
            import('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.25/jspdf.plugin.autotable.min.js')
                .then(() => {
                    const { jsPDF } = window.jspdf;
                    const doc = new jsPDF();
                    
                    // Título del documento
                    doc.setFontSize(18);
                    doc.text('Reporte de Cortes - Barbería Cristofer', 14, 22);
                    
                    // Información del período
                    const fechaInicioStr = fechaInicioInput.valueAsDate.toLocaleDateString();
                    const fechaFinStr = fechaFinInput.valueAsDate.toLocaleDateString();
                    
                    doc.setFontSize(11);
                    doc.text(`Período: ${fechaInicioStr} al ${fechaFinStr}`, 14, 30);
                    
                    // Si es dueño y hay datos agrupados por empleado, agregar tabla de resumen
                    if (userData.rol === 'dueño') {
                        // Agrupar datos por empleado para el resumen
                        const empleadosMap = new Map();
                        
                        reporteData.forEach(registro => {
                            if (!empleadosMap.has(registro.empleado)) {
                                empleadosMap.set(registro.empleado, {
                                    nombre: registro.empleado,
                                    cortes: 0,
                                    ingresos: 0
                                });
                            }
                            
                            const empleadoData = empleadosMap.get(registro.empleado);
                            empleadoData.cortes++;
                            empleadoData.ingresos += registro.precio;
                        });
                        
                        if (empleadosMap.size > 1) {
                            // Crear tabla de resumen por empleado
                            const resumenData = [];
                            empleadosMap.forEach(empleado => {
                                resumenData.push([
                                    empleado.nombre,
                                    empleado.cortes.toString(),
                                    `$${empleado.ingresos.toFixed(2)}`
                                ]);
                            });
                            
                            doc.text('Resumen por Empleado:', 14, 40);
                            doc.autoTable({
                                startY: 45,
                                head: [['Empleado', 'Cortes', 'Ingresos']],
                                body: resumenData,
                                theme: 'striped',
                                headStyles: { fillColor: [66, 135, 245] }
                            });
                        }
                    }
                    
                    // Tabla detallada de cortes
                    const detalleY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 15 : 40;
                    doc.text('Detalle de Cortes:', 14, detalleY);
                    
                    const detalleData = reporteData.map(registro => [
                        registro.fecha,
                        registro.corte,
                        `$${registro.precio.toFixed(2)}`,
                        registro.empleado
                    ]);
                    
                    doc.autoTable({
                        startY: detalleY + 5,
                        head: [['Fecha', 'Corte', 'Precio', 'Empleado']],
                        body: detalleData,
                        theme: 'striped',
                        headStyles: { fillColor: [66, 135, 245] }
                    });
                    
                    // Totales
                    const totalCortes = reporteData.length;
                    const totalIngresos = reporteData.reduce((sum, registro) => sum + registro.precio, 0);
                    
                    const totalesY = doc.lastAutoTable.finalY + 10;
                    doc.text(`Total de cortes: ${totalCortes}`, 14, totalesY);
                    doc.text(`Total de ingresos: $${totalIngresos.toFixed(2)}`, 14, totalesY + 7);
                    
                    // Guardar PDF
                    doc.save('reporte_cortes.pdf');
                })
                .catch(error => {
                    console.error('Error al cargar jsPDF-AutoTable:', error);
                    alert('Error al generar PDF. Por favor, intente nuevamente.');
                });
        })
        .catch(error => {
            console.error('Error al cargar jsPDF:', error);
            alert('Error al generar PDF. Por favor, intente nuevamente.');
        });
}

// Función para exportar a Excel (mover la función existente aquí)
function exportarExcel() {
    if (reporteData.length === 0) {
        alert('No hay datos para exportar');
        return;
    }
    
    // Importar SheetJS
    import('https://cdn.sheetjs.com/xlsx-0.19.3/package/dist/xlsx.full.min.js')
        .then(() => {
            // Crear libro y hoja de trabajo
            const wb = XLSX.utils.book_new();
            
            // Si es dueño, crear hoja de resumen por empleado
            if (userData.rol === 'dueño') {
                // Agrupar datos por empleado para el resumen
                const empleadosMap = new Map();
                
                reporteData.forEach(registro => {
                    if (!empleadosMap.has(registro.empleado)) {
                        empleadosMap.set(registro.empleado, {
                            nombre: registro.empleado,
                            cortes: 0,
                            ingresos: 0
                        });
                    }
                    
                    const empleadoData = empleadosMap.get(registro.empleado);
                    empleadoData.cortes++;
                    empleadoData.ingresos += registro.precio;
                });
                
                if (empleadosMap.size > 1) {
                    // Crear datos para la hoja de resumen
                    const resumenData = [['Empleado', 'Cortes', 'Ingresos']];
                    
                    empleadosMap.forEach(empleado => {
                        resumenData.push([
                            empleado.nombre,
                            empleado.cortes,
                            empleado.ingresos
                        ]);
                    });
                    
                    // Agregar fila de totales
                    const totalCortes = reporteData.length;
                    const totalIngresos = reporteData.reduce((sum, registro) => sum + registro.precio, 0);
                    resumenData.push(['TOTAL', totalCortes, totalIngresos]);
                    
                    // Crear hoja de resumen
                    const wsResumen = XLSX.utils.aoa_to_sheet(resumenData);
                    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen por Empleado');
                }
            }
            
            // Crear datos para la hoja de detalle
            const detalleData = [['Fecha', 'Corte', 'Precio', 'Empleado']];
            
            reporteData.forEach(registro => {
                detalleData.push([
                    registro.fecha,
                    registro.corte,
                    registro.precio,
                    registro.empleado
                ]);
            });
            
            // Crear hoja de detalle
            const wsDetalle = XLSX.utils.aoa_to_sheet(detalleData);
            XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle de Cortes');
            
            // Guardar archivo Excel
            const fechaActual = new Date().toISOString().slice(0, 10);
            XLSX.writeFile(wb, `reporte_cortes_${fechaActual}.xlsx`);
        })
        .catch(error => {
            console.error('Error al cargar SheetJS:', error);
            alert('Error al generar Excel. Por favor, intente nuevamente.');
        });
} // Este es el cierre correcto de la función exportarExcel

// Actualizar los event listeners
exportarPdfBtn.addEventListener('click', exportarPDF);
exportarExcelBtn.addEventListener('click', exportarExcel);
