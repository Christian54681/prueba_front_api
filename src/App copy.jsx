import React, { useState, useEffect } from 'react';

// La URL base de tu API local
const API_BASE_URL = 'http://localhost:3000/api/auth';
// URL para otras APIs (productos, carrito, pedidos, etc.)
const API_OTHER_URL = 'http://localhost:3000/api';

// Carga Tailwind CSS
const TailwindScript = () => (
    <script src="https://cdn.tailwindcss.com"></script>
);

// --- COMPONENTES UI ---

// Componente para mensajes de estado (éxito/error)
const Message = ({ type, text }) => {
    if (!text) return null;
    const color = type === 'success' ? 'bg-green-100 border-green-400 text-green-700' : 'bg-red-100 border-red-400 text-red-700';
    return (
        <div className={`p-4 mb-4 border rounded-lg ${color}`} role="alert">
            {text}
        </div>
    );
};

// Componente principal de la aplicación
const App = () => {
    const [activeTab, setActiveTab] = useState('register');
    const [authState, setAuthState] = useState({
        userId: null,
        username: null,
        roles: []
    });
    const [isLoading, setIsLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [apiResponse, setApiResponse] = useState(null);

    // Muestra un mensaje temporal
    const showMessage = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    };

    // Función genérica para enviar datos a la API
    const sendApiRequest = async (endpoint, method = 'GET', data = null, baseUrl = API_BASE_URL) => {
        setApiResponse(null);
        let result = null;
        let finalMessage = null;
        
        try {
            const config = {
                method,
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include', 
                body: data ? JSON.stringify(data) : undefined,
            };

            const response = await fetch(`${baseUrl}/${endpoint}`, config);
            
            try {
                // Intentar parsear el JSON
                // Si la respuesta es 204 No Content (ej. DELETE exitoso), response.json() falla.
                if (response.status !== 204 && response.headers.get('content-length') !== '0') {
                    result = await response.json();
                } else {
                    result = { ok: response.ok, message: response.statusText || "Operación exitosa sin contenido de respuesta." };
                }
            } catch (e) {
                // Si falla el parseo, crear un resultado básico
                result = { ok: response.ok, message: response.statusText || "Respuesta no JSON o vacía." };
            }
            
            setApiResponse(result); // Mostrar la respuesta JSON completa en el panel lateral

            if (response.ok && (result.ok || response.status === 204)) {
                // Éxito: 200 OK, 204 No Content, o el cuerpo JSON indica éxito
                finalMessage = result.message || `Solicitud exitosa a ${baseUrl}/${endpoint}`;
                showMessage('success', finalMessage);
            } else {
                // Falla: No es 2xx OK o el cuerpo JSON indica error
                finalMessage = result.message || result.error || `Error ${response.status}: ${response.statusText}`;

                // Manejo especial del 401
                if (response.status === 401 && endpoint !== 'session') {
                    setAuthState({ userId: null, username: null, roles: [] });
                    finalMessage = finalMessage || "Sesión expirada o no autorizada.";
                }
                
                // Mostrar el mensaje de error del servidor
                showMessage('error', finalMessage);
            }
            
            return result;
            
        } catch (error) {
            console.error('API Request Network Error:', error);
            // Esto captura errores de red (ej. CORS, servidor caído)
            showMessage('error', `Error de conexión (API down?): ${error.message}`);
            setApiResponse({ error: error.message });
            return null;
        }
    };
    
    // --- ACCIÓN DE LOGOUT CENTRALIZADA ---
    const handleLogout = async () => {
        const result = await sendApiRequest('logout', 'POST', null, API_BASE_URL);
        if (result && result.ok) {
            setAuthState({ userId: null, username: null, roles: [] });
            showMessage('success', result.message || 'Sesión cerrada correctamente.');
        }
    }


    // --- EFECTO: Verificar Sesión al cargar (¡CRÍTICO!) ---
    useEffect(() => {
        const checkAuth = async () => {
            setIsLoading(true);
            const result = await sendApiRequest('session', 'GET', null, API_BASE_URL);

            if (result && result.ok && result.user) {
                // Sesión activa encontrada en el servidor
                setAuthState({
                    userId: result.user.id_usuario,
                    username: result.user.username,
                    roles: result.user.roles || []
                });
                showMessage('success', `Sesión restaurada. ¡Bienvenido, ${result.user.username}!`);
            } else {
                // No hay sesión o caducó
                setAuthState({ userId: null, username: null, roles: [] });
            }
            setIsLoading(false);
        };
        checkAuth();
    }, []); // Se ejecuta solo una vez al montar

    // --- FORMULARIOS DE ACCIÓN ---

    const RegisterForm = () => {
        const [formData, setFormData] = useState({
            username: '', email: '', password: '',
            direccion: { ciudad: '', municipio: '', estado: '', codigoPostal: '', calle: '', colonia: '', referencias: '' }
        });

        const handleChange = (e) => {
            const { name, value } = e.target;
            if (name in formData.direccion) {
                setFormData(prev => ({ ...prev, direccion: { ...prev.direccion, [name]: value } }));
            } else {
                setFormData(prev => ({ ...prev, [name]: value }));
            }
        };

        const handleSubmit = async (e) => {
            e.preventDefault();
            const result = await sendApiRequest('register', 'POST', formData, API_BASE_URL); 
            
            if (result && result.ok) {
                // Tras el registro, intentamos iniciar sesión automáticamente (opcional)
                const loginResult = await sendApiRequest('login', 'POST', { email: formData.email, password: formData.password }, API_BASE_URL);
                if (loginResult && loginResult.ok && loginResult.user) {
                    setAuthState({
                        userId: loginResult.user.id_usuario,
                        username: loginResult.user.username,
                        roles: loginResult.user.roles || []
                    });
                    showMessage('success', `Registro exitoso y sesión iniciada para ${loginResult.user.username}.`);
                }
            }
        };

        const renderInput = (label, name, value, type = 'text') => (
            <div className="flex flex-col mb-3">
                <label className="text-sm font-medium text-gray-700">{label}</label>
                <input
                    type={type}
                    name={name}
                    value={value}
                    onChange={handleChange}
                    className="p-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    required
                />
            </div>
        );
        
        return (
            <form onSubmit={handleSubmit} className="p-6 bg-white rounded-lg shadow-xl">
                <h3 className="text-xl font-semibold mb-4 text-indigo-700">1. Registro de Comprador</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <h4 className="font-semibold mb-2 border-b pb-1">Datos de Usuario</h4>
                        {renderInput('Usuario', 'username', formData.username)}
                        {renderInput('Email', 'email', formData.email, 'email')}
                        {renderInput('Contraseña', 'password', formData.password, 'password')}
                    </div>
                    <div>
                        <h4 className="font-semibold mb-2 border-b pb-1">Dirección de Envío</h4>
                        {renderInput('Ciudad', 'ciudad', formData.direccion.ciudad)} 
                        {renderInput('Calle', 'calle', formData.direccion.calle)}
                        {renderInput('Colonia', 'colonia', formData.direccion.colonia)}
                        {renderInput('Municipio', 'municipio', formData.direccion.municipio)}
                        {renderInput('Estado', 'estado', formData.direccion.estado)}
                        {renderInput('Código Postal', 'codigoPostal', formData.direccion.codigoPostal)}
                        {renderInput('Referencias (Opcional)', 'referencias', formData.direccion.referencias)}
                    </div>
                </div>
                <button type="submit" className="w-full mt-4 bg-indigo-600 text-white p-3 rounded-md hover:bg-indigo-700 transition duration-150 shadow-lg">
                    Registrar y Loguear
                </button>
            </form>
        );
    };

    const LoginForm = () => {
        const [loginData, setLoginData] = useState({ email: '', password: '' });

        const handleChange = (e) => {
            const { name, value } = e.target;
            setLoginData(prev => ({ ...prev, [name]: value }));
        };

        const handleSubmit = async (e) => {
            e.preventDefault();
            const result = await sendApiRequest('login', 'POST', loginData, API_BASE_URL);
            
            if (result && result.ok && result.user) {
                // Guardamos los datos recibidos del login
                setAuthState({
                    userId: result.user.id_usuario,
                    username: result.user.username,
                    roles: result.user.roles || []
                });
                showMessage('success', `¡Bienvenido, ${result.user.username}!`);
            }
        };

        return (
            <div className="flex flex-col space-y-4">
                <form onSubmit={handleSubmit} className="p-6 bg-white rounded-lg shadow-xl">
                    <h3 className="text-xl font-semibold mb-4 text-indigo-700">2. Inicio de Sesión</h3>
                    <div className="flex flex-col mb-3">
                        <label className="text-sm font-medium text-gray-700">Email/Usuario</label>
                        <input type="text" name="email" value={loginData.email} onChange={handleChange} className="p-2 border border-gray-300 rounded-md" required />
                    </div>
                    <div className="flex flex-col mb-4">
                        <label className="text-sm font-medium text-gray-700">Contraseña</label>
                        <input type="password" name="password" value={loginData.password} onChange={handleChange} className="p-2 border border-gray-300 rounded-md" required />
                    </div>
                    <button type="submit" className="w-full bg-green-600 text-white p-3 rounded-md hover:bg-green-700 transition duration-150 shadow-lg">
                        Iniciar Sesión
                    </button>
                </form>
                
                {authState.userId && (
                    <button 
                        onClick={handleLogout}
                        className="w-full bg-red-600 text-white p-3 rounded-md hover:bg-red-700 transition duration-150 shadow-lg"
                    >
                        Cerrar Sesión Activa
                    </button>
                )}
            </div>
        );
    };

    const CartAndOrderForm = () => {
        const [productId, setProductId] = useState('');
        const [mpId, setMpId] = useState('1');

        const handleAdd = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para usar el carrito.');
            await sendApiRequest('carrito/agregar', 'POST', {
                id_usuario: authState.userId,
                id_producto: parseInt(productId, 10),
            }, API_OTHER_URL); // Usamos API_OTHER_URL
            setProductId('');
        };

        const handleDelete = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para usar el carrito.');
            await sendApiRequest('carrito/eliminar', 'DELETE', {
                id_usuario: authState.userId,
                id_producto: parseInt(productId, 10),
            }, API_OTHER_URL); // Usamos API_OTHER_URL
            setProductId('');
        };

        const handleCheckout = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para hacer checkout.');
            await sendApiRequest('pedidos/checkout', 'POST', {
                id_comprador: authState.userId,
                id_mp: parseInt(mpId, 10),
            }, API_OTHER_URL); // Usamos API_OTHER_URL
        };

        const handleViewCart = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para ver el carrito.');
            await sendApiRequest(`carrito/${authState.userId}`, 'GET', null, API_OTHER_URL); // Usamos API_OTHER_URL
        };
        
        const handleViewPurchases = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para ver tus compras.');
            await sendApiRequest(`pedidos/mis_compras/${authState.userId}`, 'GET', null, API_OTHER_URL); // Usamos API_OTHER_URL
        };


        return (
            <div className="p-6 bg-white rounded-lg shadow-xl">
                <h3 className="text-xl font-semibold mb-4 text-indigo-700">3. Carrito y Pedidos</h3>
                
                <div className="mb-4 p-4 border rounded-md">
                    <h4 className="font-semibold mb-2">Acciones del Carrito</h4>
                    <div className="flex space-x-2 mb-3">
                        <input
                            type="number"
                            placeholder="ID Producto"
                            value={productId}
                            onChange={(e) => setProductId(e.target.value)}
                            className="flex-grow p-2 border border-gray-300 rounded-md"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={handleAdd} className="bg-blue-500 text-white p-2 rounded-md hover:bg-blue-600" disabled={!authState.userId}>
                            Añadir
                        </button>
                        <button onClick={handleDelete} className="bg-red-500 text-white p-2 rounded-md hover:bg-red-600" disabled={!authState.userId}>
                            Eliminar
                        </button>
                    </div>
                    <button onClick={handleViewCart} className="w-full mt-2 bg-yellow-500 text-gray-800 p-2 rounded-md hover:bg-yellow-600 transition duration-150" disabled={!authState.userId}>
                        Ver Carrito ({authState.userId ? authState.userId : '?'})
                    </button>
                </div>

                <div className="p-4 border rounded-md bg-gray-50">
                    <h4 className="font-semibold mb-2">Checkout</h4>
                    <input
                        type="number"
                        placeholder="ID Método Pago (Ej: 1)"
                        value={mpId}
                        onChange={(e) => setMpId(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-md mb-3"
                    />
                    <button onClick={handleCheckout} className="w-full bg-purple-600 text-white p-3 rounded-md hover:bg-purple-700 transition duration-150 shadow-lg" disabled={!authState.userId}>
                        Hacer Checkout
                    </button>
                </div>
                
                <button onClick={handleViewPurchases} className="w-full mt-4 bg-gray-600 text-white p-3 rounded-md hover:bg-gray-700 transition duration-150 shadow-lg" disabled={!authState.userId}>
                    Ver Mis Compras
                </button>
            </div>
        );
    };

    const ProductAndManagementForm = () => {
        const [formData, setFormData] = useState({
            id_producto: '', // Usado para GET by ID, UPDATE, DELETE
            nombre: 'Producto Test',
            descripcion: 'Descripción de prueba',
            precio: 100,
            stock: 10,
            id_categoria: 1,
            id_vendedor: 1 // Asegúrate de que este ID existe en tu DB
        });

        const handleChange = (e) => {
            const { name, value, type } = e.target;
            setFormData(prev => ({ 
                ...prev, 
                [name]: type === 'number' ? parseFloat(value) : value 
            }));
        };

        const handleCreate = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para añadir productos.');
            const data = { ...formData };
            delete data.id_producto; // No enviar ID para crear
            await sendApiRequest('productos/agregar', 'POST', data, API_OTHER_URL);
        };
        
        const handleUpdate = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para actualizar productos.');
            const { id_producto, ...data } = formData;
            if (!id_producto) return showMessage('error', 'El ID del producto es necesario para actualizar.');
            
            // Nota: Se asume que el endpoint es PUT /productos/actualizar/:id
            await sendApiRequest(`productos/actualizar/${id_producto}`, 'PUT', data, API_OTHER_URL);
        };

        const handleDelete = async () => {
            if (!authState.userId) return showMessage('error', 'Debes iniciar sesión para eliminar productos.');
            if (!formData.id_producto) return showMessage('error', 'El ID del producto es necesario para eliminar.');

            await sendApiRequest(`productos/eliminar/${formData.id_producto}`, 'DELETE', null, API_OTHER_URL);
            setFormData(prev => ({ ...prev, id_producto: '' }));
        };

        const handleGetAllProducts = async () => {
            await sendApiRequest('productos', 'GET', null, API_OTHER_URL);
        };

        const handleGetProductById = async () => {
            if (!formData.id_producto) return showMessage('error', 'Ingresa un ID de producto para buscar.');
            await sendApiRequest(`productos/${formData.id_producto}`, 'GET', null, API_OTHER_URL);
        };
        
        const handleGetCategories = async () => {
            await sendApiRequest('categorias', 'GET', null, API_OTHER_URL);
        };

        const renderInput = (label, name, value, type = 'text', required = true) => (
            <div className="flex flex-col mb-3">
                <label className="text-sm font-medium text-gray-700">{label}</label>
                <input
                    type={type}
                    name={name}
                    value={value}
                    onChange={handleChange}
                    className="p-2 border border-gray-300 rounded-md focus:ring-pink-500 focus:border-pink-500"
                    required={required}
                />
            </div>
        );

        return (
            <div className="p-6 bg-white rounded-lg shadow-xl">
                <h3 className="text-xl font-semibold mb-4 text-pink-700">4. Productos y Gestión (API_OTHER_URL)</h3>

                {/* --- SECCIÓN LECTURA PÚBLICA --- */}
                <div className="mb-6 p-4 border border-gray-200 rounded-md bg-yellow-50">
                    <h4 className="font-semibold mb-2 text-gray-800">Lectura (GET Público)</h4>
                    <button onClick={handleGetAllProducts} className="w-full mb-3 bg-yellow-600 text-white p-2 rounded-md hover:bg-yellow-700 transition duration-150">
                        GET /productos (Todos)
                    </button>
                    <button onClick={handleGetCategories} className="w-full mb-3 bg-yellow-400 text-gray-800 p-2 rounded-md hover:bg-yellow-500 transition duration-150">
                        GET /categorias
                    </button>
                    
                    <div className="flex space-x-2 mt-4">
                        <div className="flex-grow">
                            {renderInput('ID Producto', 'id_producto', formData.id_producto, 'number', false)}
                        </div>
                        <button onClick={handleGetProductById} className="mt-7 bg-yellow-600 text-white p-2 rounded-md hover:bg-yellow-700 transition duration-150 h-10">
                            Buscar por ID
                        </button>
                    </div>
                </div>


                {/* --- SECCIÓN GESTIÓN (CRUD) --- */}
                <div className="p-4 border border-gray-300 rounded-md bg-pink-50">
                    <h4 className="font-semibold mb-2 text-gray-800">Gestión (CRUD, Requiere Auth/Roles)</h4>
                    <div className="grid grid-cols-2 gap-4">
                        {renderInput('Nombre', 'nombre', formData.nombre)}
                        {renderInput('Descripción', 'descripcion', formData.descripcion)}
                        {renderInput('Precio', 'precio', formData.precio, 'number')}
                        {renderInput('Stock', 'stock', formData.stock, 'number')}
                        {renderInput('ID Categoría', 'id_categoria', formData.id_categoria, 'number')}
                        {renderInput('ID Vendedor', 'id_vendedor', formData.id_vendedor, 'number')}
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 mt-4">
                        <button onClick={handleCreate} className="bg-pink-600 text-white p-2 rounded-md hover:bg-pink-700 transition duration-150" disabled={!authState.userId}>
                            POST /agregar (Crear)
                        </button>
                        <button onClick={handleUpdate} className="bg-purple-600 text-white p-2 rounded-md hover:bg-purple-700 transition duration-150" disabled={!authState.userId || !formData.id_producto}>
                            PUT /actualizar/{formData.id_producto || '[ID]'}
                        </button>
                        <button onClick={handleDelete} className="bg-red-600 text-white p-2 rounded-md hover:bg-red-700 transition duration-150" disabled={!authState.userId || !formData.id_producto}>
                            DELETE /eliminar/{formData.id_producto || '[ID]'}
                        </button>
                    </div>
                    {!authState.userId && <p className="text-red-500 text-sm mt-2">Inicia sesión para usar las funciones de gestión.</p>}
                    <p className="text-xs text-gray-500 mt-2">El campo **ID Producto** de arriba se usa para las operaciones PUT y DELETE.</p>
                </div>
            </div>
        );
    };

    // --- LAYOUT PRINCIPAL ---

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <TailwindScript />
                <div className="text-xl text-indigo-700 font-semibold">Cargando estado de autenticación...</div>
            </div>
        );
    }
    
    const roleString = authState.roles.length > 0 ? authState.roles.join(', ') : 'Comprador (por defecto)';

    return (
        <div className="min-h-screen bg-gray-100 font-sans">
            <TailwindScript />
            <header className="bg-indigo-800 text-white p-5 shadow-lg">
                <h1 className="text-2xl font-bold">API TACHOS Tester (React/Vite)</h1>
                <p className="text-sm">API Base: {API_BASE_URL} (Auth) | Otros: {API_OTHER_URL}</p>
                <div className="mt-2 text-sm">
                    {authState.userId ? (
                        <p>
                            Logueado como: <span className="font-semibold text-yellow-300">{authState.username || 'Usuario'}</span> (ID: {authState.userId}) | Rol(es): <span className="text-yellow-300 font-medium">{roleString}</span>
                            <button 
                                onClick={handleLogout}
                                className="ml-4 text-red-300 hover:text-red-100 underline"
                            >
                                Cerrar Sesión
                            </button>
                        </p>
                    ) : (
                        <p className="text-red-300">No autenticado.</p>
                    )}
                </div>
            </header>
            
            <main className="p-6 max-w-7xl mx-auto">
                
                <Message type={message.type} text={message.text} />

                <div className="flex mb-6 border-b border-gray-300 overflow-x-auto">
                    <button 
                        onClick={() => setActiveTab('register')} 
                        className={`px-4 py-2 font-semibold ${activeTab === 'register' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
                    >
                        Registro
                    </button>
                    <button 
                        onClick={() => setActiveTab('login')} 
                        className={`px-4 py-2 font-semibold ${activeTab === 'login' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
                    >
                        Login / Logout
                    </button>
                    <button 
                        onClick={() => setActiveTab('cart')} 
                        className={`px-4 py-2 font-semibold ${activeTab === 'cart' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
                    >
                        Carrito & Pedidos
                    </button>
                    <button 
                        onClick={() => setActiveTab('products')} 
                        className={`px-4 py-2 font-semibold ${activeTab === 'products' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
                    >
                        Productos & Gestión
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1">
                        {activeTab === 'register' && <RegisterForm />}
                        {activeTab === 'login' && <LoginForm />}
                        {activeTab === 'cart' && <CartAndOrderForm />}
                        {activeTab === 'products' && <ProductAndManagementForm />}
                    </div>
                    
                    <div className="lg:col-span-2 p-6 bg-white rounded-lg shadow-xl h-fit sticky top-6">
                        <h2 className="text-xl font-bold mb-4 border-b pb-2 text-gray-700">Respuesta del API (JSON)</h2>
                        {apiResponse ? (
                            <pre className="whitespace-pre-wrap break-words bg-gray-50 p-4 rounded-md text-sm overflow-x-auto border">
                                {JSON.stringify(apiResponse, null, 2)}
                            </pre>
                        ) : (
                            <p className="text-gray-500">Aquí se mostrará el resultado de la última petición al API. Intenta primero obtener todos los productos o categorías.</p>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;