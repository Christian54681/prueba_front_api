import React, { useState, useMemo } from 'react';
import { Search, Loader, Zap } from 'lucide-react'; // Iconos de lucide-react

// Definición de las rutas de la API, incluyendo el identificador de parámetros (params).
const routes = [
    // Rutas de ejemplo (Estáticas)
    { name: "[GET] Productos (Todos)", method: "GET", url: "/api/productos", params: [] },
    { name: "[POST] Crear Producto", method: "POST", url: "/api/productos", params: [] },
    // Rutas de ejemplo (Dinámicas)
    { 
        name: "[GET] Carrito por Usuario ID", 
        method: "GET", 
        url: "/api/carrito/:id_usuario", 
        params: ["id_usuario"] 
    },
    { 
        name: "[GET] Favoritos por Usuario ID", 
        method: "GET", 
        url: "/api/favoritos/:id_usuario", 
        params: ["id_usuario"] 
    },
    { 
        name: "[GET] Mis Compras por Comprador ID", 
        method: "GET", 
        url: "/api/pedidos/mis_compras/:id_comprador", 
        params: ["id_comprador"] 
    },
    { 
        name: "[GET] Detalle de Pedido (Comprador/Pedido)", 
        method: "GET", 
        url: "/api/pedidos/:id_comprador/:id_pedido", 
        params: ["id_comprador", "id_pedido"] 
    },
];

// Componente para mostrar las insignias de método (GET, POST, etc.)
const MethodBadge = ({ method }) => {
    let colorClasses = '';
    switch (method) {
        case 'GET':
            colorClasses = 'bg-green-100 text-green-700 ring-green-500/50';
            break;
        case 'POST':
            colorClasses = 'bg-red-100 text-red-700 ring-red-500/50';
            break;
        case 'PUT':
            colorClasses = 'bg-yellow-100 text-yellow-700 ring-yellow-500/50';
            break;
        case 'DELETE':
            colorClasses = 'bg-blue-100 text-blue-700 ring-blue-500/50';
            break;
        default:
            colorClasses = 'bg-gray-100 text-gray-700 ring-gray-500/50';
            break;
    }
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ${colorClasses}`}>
            {method}
        </span>
    );
};

// Componente principal de la aplicación
const App = () => {
    const [baseUrl, setBaseUrl] = useState("http://localhost:3000");
    const [selectedRouteIndex, setSelectedRouteIndex] = useState('');
    const [paramValues, setParamValues] = useState({});
    const [response, setResponse] = useState(null);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('N/A');
    const [responseTime, setResponseTime] = useState('N/A');

    const selectedRoute = useMemo(() => routes[selectedRouteIndex], [selectedRouteIndex]);

    /**
     * Construye la URL final de la petición sustituyendo los parámetros dinámicos.
     */
    const buildFinalUrl = useMemo(() => {
        if (!selectedRoute) {
            return baseUrl;
        }

        let finalUrl = selectedRoute.url;

        if (selectedRoute.params && selectedRoute.params.length > 0) {
            selectedRoute.params.forEach(paramName => {
                const value = paramValues[paramName] || `:${paramName}`;
                // Sustituir el placeholder en la URL
                finalUrl = finalUrl.replace(`:${paramName}`, value);
            });
        }

        // Limpiar la barra final si existe y concatenar
        const cleanedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
        return cleanedBaseUrl + finalUrl;
    }, [baseUrl, selectedRoute, paramValues]);


    /**
     * Maneja el cambio de valor en un campo de parámetro de URL.
     */
    const handleParamChange = (paramName, value) => {
        setParamValues(prev => ({
            ...prev,
            [paramName]: value,
        }));
    };

    /**
     * Maneja el cambio de la ruta seleccionada.
     * Reinicia los valores de los parámetros.
     */
    const handleRouteChange = (e) => {
        const index = e.target.value;
        setSelectedRouteIndex(index);
        setParamValues({}); // Resetear parámetros al cambiar de ruta
        setResponse(null);
        setStatus('N/A');
        setResponseTime('N/A');
    };

    /**
     * Envía la petición HTTP a la URL construida.
     */
    const sendRequest = async () => {
        if (!selectedRoute || loading) return;

        setLoading(true);
        setResponse(null);
        setStatus('...');
        setResponseTime('...');

        const startTime = performance.now();
        const url = buildFinalUrl;

        try {
            const options = {
                method: selectedRoute.method,
                headers: {
                    'Content-Type': 'application/json',
                },
                // Nota: Los cuerpos (body) para POST/PUT no están implementados
                // en este demo simple, nos enfocamos en los GET con params.
            };

            const response = await fetch(url, options);
            
            const endTime = performance.now();
            const duration = Math.round(endTime - startTime);

            // Intentar parsear como JSON, si falla, usar texto o un objeto de error
            let data;
            try {
                data = await response.json();
            } catch (e) {
                const text = await response.text();
                data = { 
                    message: "Respuesta no JSON o vacía", 
                    rawData: text.substring(0, 200) + (text.length > 200 ? '...' : '') 
                };
            }

            setResponse(data);
            setStatus(response.status);
            setResponseTime(`${duration} ms`);

        } catch (error) {
            const endTime = performance.now();
            const duration = Math.round(endTime - startTime);
            setResponse({ 
                error: "Error de Conexión", 
                details: error.message,
                hint: "Asegúrate de que el servidor esté corriendo y la URL base sea correcta." 
            });
            setStatus('FALLO');
            setResponseTime(`${duration} ms`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-8 min-h-screen bg-gray-50 flex justify-center">
            <div className="w-full max-w-4xl bg-white shadow-2xl rounded-2xl p-6 md:p-10 border border-gray-100">
                
                <h1 className="text-3xl font-bold text-gray-900 mb-8 flex items-center">
                    <Zap className="w-7 h-7 text-indigo-500 mr-2"/>
                    Probador de API Dinámico (React)
                </h1>

                {/* Controles de la API */}
                <div className="space-y-6 mb-10 p-5 bg-indigo-50 rounded-xl border border-indigo-200 shadow-inner">
                    <h2 className="text-xl font-semibold text-indigo-800 mb-3">Configuración de la Petición</h2>

                    {/* Base URL Input */}
                    <div>
                        <label htmlFor="baseUrl" className="block text-sm font-medium text-indigo-700 mb-1">Base URL (Ej: http://localhost:3000)</label>
                        <input 
                            type="text" 
                            id="baseUrl" 
                            value={baseUrl} 
                            onChange={(e) => setBaseUrl(e.target.value)}
                            className="w-full p-3 border border-indigo-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition duration-150" 
                            placeholder="Ej: http://localhost:3000"
                        />
                    </div>

                    {/* Route Selector */}
                    <div>
                        <label htmlFor="routeSelector" className="block text-sm font-medium text-indigo-700 mb-1">Seleccionar Ruta</label>
                        <select 
                            id="routeSelector" 
                            value={selectedRouteIndex} 
                            onChange={handleRouteChange}
                            className="w-full p-3 border border-indigo-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 bg-white appearance-none transition duration-150"
                        >
                            <option value="">--- Seleccione una Ruta ---</option>
                            {routes.map((route, index) => (
                                <option key={index} value={index}>
                                    {route.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Dynamic Parameter Inputs Container */}
                    <div className="space-y-3 p-4 bg-white rounded-lg border border-dashed border-gray-300">
                        <h3 className="text-base font-semibold text-gray-700 border-b pb-2">
                            {selectedRoute?.params?.length > 0 ? 'Parámetros de URL Requeridos:' : 'Parámetros de URL:'}
                        </h3>

                        {selectedRoute?.params?.length > 0 ? (
                            selectedRoute.params.map(paramName => (
                                <div key={paramName} className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                                    <label htmlFor={`param_${paramName}`} className="text-sm font-medium text-gray-600 w-32 shrink-0">
                                        {paramName}:
                                    </label>
                                    <input
                                        type="text"
                                        id={`param_${paramName}`}
                                        value={paramValues[paramName] || ''}
                                        onChange={(e) => handleParamChange(paramName, e.target.value)}
                                        className="flex-grow w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                                        placeholder={`Ingresa el valor para ${paramName}`}
                                    />
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-gray-500">No se requieren parámetros de URL para esta ruta.</p>
                        )}
                    </div>

                    {/* Current URL Preview */}
                    <div className="mt-4 p-4 bg-indigo-100 border border-indigo-300 rounded-xl shadow-md">
                        <label className="block text-xs font-semibold text-indigo-800 mb-1">URL Final de la Petición:</label>
                        <div className="flex items-start">
                            {selectedRoute && <MethodBadge method={selectedRoute.method} />}
                            <code className="ml-2 block text-sm text-indigo-900 font-mono break-all mt-[-2px]">
                                {buildFinalUrl}
                            </code>
                        </div>
                    </div>

                    {/* Send Button */}
                    <button 
                        onClick={sendRequest} 
                        disabled={!selectedRoute || loading}
                        className={`w-full py-3 px-4 rounded-lg shadow-lg text-lg font-bold transition duration-300 ease-in-out flex items-center justify-center 
                            ${!selectedRoute || loading 
                                ? 'bg-gray-400 cursor-not-allowed' 
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white focus:outline-none focus:ring-4 focus:ring-indigo-500 focus:ring-opacity-50'}`
                        }
                    >
                        {loading ? (
                            <>
                                <Loader className="w-5 h-5 animate-spin mr-3"/>
                                Enviando...
                            </>
                        ) : (
                            <>
                                <Search className="w-5 h-5 mr-2"/>
                                Enviar Petición ({selectedRoute ? selectedRoute.method : 'N/A'})
                            </>
                        )}
                    </button>
                </div>

                {/* Sección de Resultados */}
                <div className="mt-8">
                    <h2 className="text-xl font-semibold text-gray-800 mb-3">Resultado de la Petición</h2>

                    {/* Estado y Tiempo de Respuesta */}
                    <div className="flex flex-wrap gap-4 mb-4">
                        <div className="p-3 bg-gray-100 rounded-xl shadow-sm border border-gray-200 min-w-[120px]">
                            <span className="text-xs font-medium text-gray-500">Estado HTTP:</span>
                            <span className={`block text-xl font-bold ${status === 'FALLO' ? 'text-red-500' : 'text-gray-800'}`}>{status}</span>
                        </div>
                        <div className="p-3 bg-gray-100 rounded-xl shadow-sm border border-gray-200 min-w-[120px]">
                            <span className="text-xs font-medium text-gray-500">Tiempo:</span>
                            <span className="block text-xl font-bold text-gray-800">{responseTime}</span>
                        </div>
                    </div>

                    {/* Área de Respuesta */}
                    <div className="bg-gray-800 rounded-xl overflow-hidden shadow-2xl">
                        <div className="p-3 bg-gray-700 text-sm font-semibold text-white">
                            Cuerpo de la Respuesta (JSON)
                        </div>
                        <pre className="p-4 text-white text-sm whitespace-pre-wrap h-80 overflow-y-auto">
                            {response ? JSON.stringify(response, null, 2) : (
                                <span className="text-gray-400">
                                    {loading ? 'Esperando respuesta...' : 'Los resultados de la API aparecerán aquí.'}
                                </span>
                            )}
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default App;