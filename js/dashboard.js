// Este archivo complementa la funcionalidad del dashboard que ya está implementada en dashboard.html
// Importamos Chart.js para los gráficos
import { Chart, registerables } from 'https://cdn.jsdelivr.net/npm/chart.js@3.7.0/+esm';

// Registrar componentes de Chart.js
Chart.register(...registerables);

// Función para inicializar los gráficos cuando se carguen los datos
export function inicializarGraficos(datosIngresos, datosCortes) {
    // Gráfico de ingresos semanales
    const ctxIngresos = document.getElementById('ingresosSemanaChart').getContext('2d');
    new Chart(ctxIngresos, {
        type: 'bar',
        data: {
            labels: datosIngresos.labels,
            datasets: [{
                label: 'Ingresos ($)',
                data: datosIngresos.valores,
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                borderColor: 'rgb(59, 130, 246)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
    
    // Gráfico de cortes por tipo
    const ctxCortes = document.getElementById('cortesTipoChart').getContext('2d');
    new Chart(ctxCortes, {
        type: 'doughnut',
        data: {
            labels: datosCortes.labels,
            datasets: [{
                data: datosCortes.valores,
                backgroundColor: [
                    'rgba(59, 130, 246, 0.7)',
                    'rgba(16, 185, 129, 0.7)',
                    'rgba(245, 158, 11, 0.7)',
                    'rgba(239, 68, 68, 0.7)',
                    'rgba(139, 92, 246, 0.7)',
                    'rgba(236, 72, 153, 0.7)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}