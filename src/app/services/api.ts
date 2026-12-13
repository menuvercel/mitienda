import axios from 'axios';
import { Venta, Notificacion, Vendedor, Transaccion, VentaParametro, TransferProductParams, Seccion, Promocion, Parametro, Producto, CalculoContabilidadVendedor, GastoVendedor, Balance, Gasto, GastoBalance, IngresoBalance, CuentaBanco, RegistroTransferenciaItem, RegistroTransferenciasResponse, Recordatorio } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export const api = axios.create({
  baseURL: API_URL
});

// Inicializar token si existe
if (typeof window !== 'undefined') {
  const token = localStorage.getItem('token');
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }
}

interface User {
  id: string;
  nombre: string;
  rol: string;
  telefono?: string;
  password?: string;
}



export const uploadImage = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getCurrentUser = async (): Promise<User> => {
  try {
    const response = await api.get<User>('/users/me');

    // Verificar que response.data existe y tiene un id
    if (!response.data || !response.data.id) {
      throw new Error('Respuesta inválida del servidor: datos de usuario incompletos');
    }

    return {
      ...response.data,
      id: response.data.id.toString() // Ensure ID is always a string
    };
  } catch (error) {
    console.error('Error al obtener el usuario actual:', error);

    // Mejorar el mensaje de error basado en el tipo de error
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        throw new Error('Sesión expirada. Por favor, inicia sesión nuevamente.');
      } else if (error.response?.status === 404) {
        throw new Error('Usuario no encontrado. Por favor, inicia sesión nuevamente.');
      } else if (!error.response) {
        throw new Error('Error de conexión. Por favor, verifica tu conexión a internet.');
      }
    }

    throw new Error('No se pudo obtener la información del usuario. Por favor, inicia sesión nuevamente.');
  }
};

export const login = async (nombre: string, password: string): Promise<User> => {
  try {
    const response = await api.post('/auth/login', { nombre, password });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      api.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
      return response.data;
    } else {
      throw new Error('No se recibió el token de autenticación');
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('Error en la solicitud de login:', error.response?.data || error.message);
    } else {
      console.error('Error en la solicitud de login:', error);
    }
    throw new Error('Error de autenticación. Por favor, verifica tus credenciales e intenta de nuevo.');
  }
};

export const logout = async (): Promise<void> => {
  try {
    await api.post('/auth/logout');
    localStorage.removeItem('token'); // Asegurarse de limpiar el token
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
    localStorage.removeItem('token'); // Limpiar el token incluso si hay error
    throw error;
  }
};

export const getVendedores = async (): Promise<Vendedor[]> => {
  const response = await api.get('/users/vendedores');
  return response.data;
};

export const getSalarioVendedor = async (vendedorId: string): Promise<{ id: string; nombre: string; salario: number }> => {
  const response = await api.get(`/usuarios/salario?vendedorId=${vendedorId}`);
  return response.data;
};

export const getInventario = async (): Promise<Producto[]> => {
  try {
    const response = await api.get<Producto[]>('/productos');
    return response.data;
  } catch (error) {
    console.error('Error fetching inventory:', error);
    throw error;
  }
};

export const registerUser = async (userData: Omit<User, 'id'>): Promise<User> => {
  const response = await api.post<User>('/auth/register', userData);
  return response.data;
};

export const getProductosVendedor = async (vendedorId: string) => {
  if (!vendedorId) {
    throw new Error('ID del vendedor no proporcionado');
  }
  try {
    const response = await api.get(`/users/productos/${vendedorId}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener productos del vendedor:', error);
    throw new Error('No se pudieron obtener los productos del vendedor');
  }
};

export const agregarProducto = async (formData: FormData) => {
  try {
    const parametrosRaw = formData.get('parametros');
    if (parametrosRaw) {
      try {
        // Mantener el mismo nombre de variable
        const parametros = JSON.parse(parametrosRaw as string);

        // Validar que sea un array con la estructura correcta
        if (Array.isArray(parametros)) {
          const parametrosValidados = parametros.filter(p =>
            p && typeof p === 'object' &&
            'nombre' in p &&
            'cantidad' in p
          );

          // Volver a usar el mismo nombre de formData
          formData.set('parametros', JSON.stringify(parametrosValidados));
        }
      } catch (parseError) {
        console.error('Error al parsear parametros:', parseError);
        // En caso de error, mantener un array vacío
        formData.set('parametros', JSON.stringify([]));
      }
    }

    // No es necesario modificar esta parte, ya que formData ya incluirá el campo "precioCompra"
    const response = await api.post('/productos', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error al agregar producto:', error);
    throw new Error('Error al agregar el producto');
  }
};

export const editarProducto = async (id: string, formData: FormData) => {
  try {
    // Procesar los parámetros como ya lo estás haciendo
    const parametrosRaw = formData.get('parametros');
    if (parametrosRaw) {
      try {
        const parametros = JSON.parse(parametrosRaw as string);

        // Validar que sea un array con la estructura correcta
        if (Array.isArray(parametros)) {
          const parametrosValidados = parametros.filter(p =>
            p && typeof p === 'object' &&
            'nombre' in p &&
            'cantidad' in p
          );

          formData.set('parametros', JSON.stringify(parametrosValidados));
        }
      } catch (parseError) {
        console.error('Error al parsear parametros en edición:', parseError);
        formData.set('parametros', JSON.stringify([]));
      }
    }

    // Para depuración - verificar si precio_compra está en el FormData
    console.log('FormData antes de enviar:', {
      precio_compra: formData.get('precio_compra'),
      nombre: formData.get('nombre'),
      precio: formData.get('precio')
    });

    const response = await api.put(`/productos/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  } catch (error: any) {
    console.error('Error al editar producto:', error);
    const mensaje = error.response?.data?.error || 'Error al editar el producto';
    throw new Error(mensaje);
  }
};

export const entregarProducto = async (
  productoId: string,
  vendedorId: string,
  cantidad: number,
  parametros?: Parametro[]
) => {
  try {
    const response = await api.post('/transacciones', {
      productoId,
      vendedorId,
      cantidad,
      tipo: 'Entrega',
      parametros
    });
    return response.data;
  } catch (error) {
    console.error('Error al entregar producto:', error);
    throw new Error('Error al entregar el producto');
  }
};

export const getTransacciones = async () => {
  const response = await api.get('/transacciones');
  return response.data;
};

export const eliminarProducto = async (productId: string) => {
  try {
    const response = await api.delete(`/productos/${productId}`);
    return response.data;
  } catch (error) {
    console.error('Error deleting product:', error);
    throw error;
  }
};

export const crearBajaTransaccion = async (productoId: string, vendedorId: string, cantidad: number) => {
  try {
    const response = await api.post('/transacciones', {
      productoId,
      vendedorId,
      cantidad,
      tipo: 'Baja'
    });
    return response.data;
  } catch (error) {
    console.error('Error creating Baja transaction:', error);
    throw error;
  }
};

export const realizarVenta = async (
  productoId: string,
  cantidad: number,
  fecha: string,
  parametros?: VentaParametro[],
  vendedorId?: string
): Promise<Venta> => {
  try {
    if (!vendedorId) {
      throw new Error('El ID del vendedor es requerido');
    }

    const fechaAjustada = new Date(fecha + 'T12:00:00');
    const fechaISO = fechaAjustada.toISOString();

    const response = await api.post<Venta>('/ventas', {
      productoId,
      cantidad,
      fecha: fechaISO,
      vendedorId,
      parametros
    });

    return response.data;
  } catch (error) {
    console.error('Error al realizar la venta:', error);
    if (axios.isAxiosError(error)) {
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      if (error.response?.status === 400) {
        throw new Error('Datos de venta inválidos');
      }
      if (error.response?.status === 404) {
        throw new Error('Producto no encontrado o no disponible');
      }
    }
    throw new Error('Error al crear la venta');
  }
};

export const getVentasMes = async (vendedorId: string): Promise<Venta[]> => {
  // Por defecto cubrir los últimos 45 días para el mes actual y cierre reciente
  const d = new Date();
  d.setDate(d.getDate() - 45);
  const defaultStartDate = d.toISOString().split('T')[0];
  const response = await api.get(`/ventas?vendedorId=${vendedorId}&startDate=${defaultStartDate}`);
  return response.data;
};

export const getAllVentas = async (startDate?: string, endDate?: string): Promise<Venta[]> => {
  try {
    const params: Record<string, any> = { all: true };
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    const response = await api.get('/ventas', { params });
    return response.data;
  } catch (error) {
    console.error('Error al obtener todas las ventas:', error);
    throw new Error('No se pudieron obtener todas las ventas');
  }
};

export const getTransaccionesVendedor = async (
  vendedorId: string,
  options?: { limit?: number | 'all' }
) => {
  try {
    const limitQuery = options?.limit !== undefined ? `&limit=${options.limit}` : '';
    const response = await api.get(`/transacciones?vendedorId=${vendedorId}${limitQuery}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener transacciones del vendedor:', error);
    throw new Error('No se pudieron obtener las transacciones del vendedor');
  }
};

const handleApiError = (error: unknown, context: string) => {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      console.error(`Error de respuesta del servidor (${context}):`, error.response.data);
      console.error('Estado HTTP:', error.response.status);
      if (error.response.status === 403) {
        console.error(`No tienes permiso para ver estos ${context}`);
        return [];
      }
      throw new Error(`Error de autenticación: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
    } else if (error.request) {
      console.error('No se recibió respuesta del servidor');
      throw new Error('No se pudo conectar con el servidor. Por favor, verifica tu conexión a internet.');
    } else {
      console.error('Error al configurar la solicitud:', error.message);
      throw new Error('Error al intentar autenticar. Por favor, intenta de nuevo más tarde.');
    }
  } else {
    console.error('Error desconocido:', error);
    throw new Error('Ocurrió un error inesperado. Por favor, intenta de nuevo.');
  }
};

export const reducirProductoVendedor = async (
  productoId: string,
  vendedorId: string,
  cantidad: number,
  parametros?: Parametro[]
) => {
  try {
    const payload = {
      productoId,
      vendedorId,
      cantidad,
      parametros
    };

    console.log('Enviando datos:', payload); // Para depuración

    const response = await api.put(`/productos/reducir`, payload);
    return response.data;
  } catch (error: any) {
    console.error('Error al reducir la cantidad del producto:', error);
    // Mostrar más detalles del error
    if (error.response) {
      console.error('Respuesta del servidor:', error.response.data);
    }
    throw new Error('No se pudo reducir la cantidad del producto');
  }
};

export const getVentasVendedor = async (vendedorId: string): Promise<Venta[]> => {
  try {
    const response = await api.get<Venta[]>(`/ventas`, {
      params: { vendedorId }
    });
    return response.data;
  } catch (error) {
    console.error('Error al obtener ventas:', error);
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        return []; // Retorna array vacío si no hay ventas
      }
    }
    throw new Error('No se pudieron obtener las ventas');
  }
};

export const editarVendedor = async (vendedorId: string, editedVendor: Vendedor & { newPassword?: string }): Promise<void> => {
  try {
    const vendorData: Vendedor = { ...editedVendor };

    // If a new password is provided, include it in the request
    if (editedVendor.newPassword) {
      vendorData.password = editedVendor.newPassword;
    }

    // Remove the newPassword field from the request payload
    delete (vendorData as any).newPassword;

    const response = await api.put(`/users/vendedores?id=${vendedorId}`, vendorData);
  } catch (error) {
    console.error('Error al editar vendedor:', error);
    if (axios.isAxiosError(error) && error.response) {
      console.error('Respuesta del servidor:', error.response.data);
    }
    throw new Error(axios.isAxiosError(error) && error.response?.data?.message
      ? error.response.data.message
      : `No se pudo editar el vendedor: ${(error as Error).message}`);
  }
};

export const getTransaccionesProducto = async (productoId: string): Promise<Transaccion[]> => {
  try {
    const response = await api.get<Transaccion[]>(`/transacciones`, {
      params: { productoId }
    });
    return response.data;
  } catch (error) {
    console.error('Error al obtener las transacciones del producto:', error);
    handleApiError(error, 'transacciones del producto');
    throw new Error('No se pudieron obtener las transacciones del producto');
  }
};

export const getVentasProducto = async (
  productoId: string,
  startDate?: string,
  endDate?: string,
  vendedorId?: string
): Promise<Venta[]> => {
  try {
    const params: Record<string, string> = { productoId };
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (vendedorId) params.vendedorId = vendedorId;

    const response = await api.get<Venta[]>(`/ventas`, { params });
    return response.data;
  } catch (error) {
    console.error('Error al obtener las ventas del producto:', error);
    handleApiError(error, 'ventas del producto');
    throw new Error('No se pudieron obtener las ventas del producto');
  }
};

export const deleteSale = async (saleId: string, vendedorId: string): Promise<void> => {
  if (!saleId) {
    throw new Error('El ID de la venta es requerido');
  }

  if (!vendedorId) {
    throw new Error('El ID del vendedor es requerido');
  }

  try {
    await api.delete(`/ventas/${saleId}?vendedorId=${vendedorId}`);
  } catch (error) {
    console.error('Error al eliminar la venta:', error);
    throw new Error('No se pudo eliminar la venta');
  }
};

export default api;

export const createMerma = async (
  producto_id: string,
  usuario_id: string,
  cantidad: number,
  parametros?: Parametro[]
) => {
  const response = await fetch('/api/merma', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      producto_id,
      usuario_id,
      cantidad,
      parametros
    }),
  });

  if (!response.ok) {
    throw new Error('Error al crear merma');
  }

  return response.json();
};
export const updateUSDValorSelective = async (productosIds: string[], valor: number) => {
  const response = await fetch('/api/valor-usd/update-selective', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ productosIds, valor }),
  });

  if (!response.ok) {
    throw new Error('Error al actualizar el valor del USD');
  }

  return response.json();
};

export const getMermas = async (usuario_id?: string) => {
  const response = await fetch(`/api/merma${usuario_id ? `?usuario_id=${usuario_id}` : ''}`);
  if (!response.ok) {
    throw new Error('Error al obtener mermas');
  }
  const data = await response.json();
  return data;
};

export const deleteMerma = async (productoId: string): Promise<void> => {
  try {
    const response = await fetch(`/api/merma?producto_id=${productoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Error al eliminar las mermas');
    }
  } catch (error) {
    console.error('Error en deleteMerma:', error);
    throw error;
  }
};

export const transferProduct = async ({
  productId,
  fromVendorId,
  toVendorId,
  cantidad,
  parametros
}: TransferProductParams) => {
  try {
    // Una única llamada que manejará ambas transacciones
    const response = await api.post('/transacciones/transfer', {
      productId,
      fromVendorId,
      toVendorId,
      cantidad,
      parametros
    });

    return response.data;
  } catch (error) {
    console.error('Error al transferir producto:', error);
    if (axios.isAxiosError(error)) {
      if (error.response) {
        throw new Error(error.response.data.message || 'Error al transferir el producto');
      } else if (error.request) {
        throw new Error('No se recibió respuesta del servidor');
      }
    }
    throw new Error('No se pudo completar la transferencia del producto');
  }
};

export const transferirProductoEntreVendedores = async (
  productId: string,
  fromVendorId: string,
  toVendorId: string,
  cantidad: number,
  parametros?: Parametro[]
) => {
  return transferProduct({ productId, fromVendorId, toVendorId, cantidad, parametros });
};

export const verificarNombreProducto = async (nombre: string): Promise<boolean> => {
  try {
    const response = await api.get(`/productos/verificar-nombre?nombre=${encodeURIComponent(nombre)}`);
    return response.data.exists;
  } catch (error) {
    console.error('Error al verificar nombre del producto:', error);
    throw new Error('Error al verificar el nombre del producto');
  }
};

export const deleteVendorData = async (vendorId: string): Promise<void> => {
  if (!vendorId) {
    throw new Error('El ID del vendedor es requerido');
  }

  try {
    await api.delete(`/users/vendedores?id=${vendorId}`);
  } catch (error) {
    console.error('Error al eliminar datos del vendedor:', error);
    throw new Error('No se pudo eliminar los datos del vendedor');
  }
};

export const deleteVendor = async (vendorId: string): Promise<void> => {
  if (!vendorId) {
    throw new Error('El ID del vendedor es requerido');
  }

  try {
    await api.delete(`/users/vendedores?id=${vendorId}&deleteCompleteVendor=true`);
  } catch (error) {
    console.error('Error al eliminar el vendedor:', error);
    throw new Error('No se pudo eliminar el vendedor');
  }
};

export const getAllNotificaciones = async (): Promise<Notificacion[]> => {
  try {
    const response = await api.get('/notificaciones');
    // ✅ Asegurar que la respuesta tenga la estructura correcta
    return response.data.notificaciones || response.data;
  } catch (error) {
    console.error('Error al obtener notificaciones:', error);
    throw new Error('No se pudieron obtener las notificaciones');
  }
};

// Obtener notificaciones del usuario actual (para vendedores)
export const getNotificacionesUsuario = async (): Promise<Notificacion[]> => {
  try {
    const response = await api.get('/notificaciones/usuario');
    // ✅ Asegurar que la respuesta tenga la estructura correcta
    return response.data.notificaciones || response.data;
  } catch (error) {
    console.error('Error al obtener notificaciones del usuario:', error);
    throw new Error('No se pudieron obtener las notificaciones');
  }
};

// Crear una nueva notificación
export const crearNotificacion = async (texto: string, usuarioIds: string[]): Promise<Notificacion> => {
  try {
    const response = await api.post('/notificaciones', {
      texto,
      usuarioIds  // ✅ CAMBIO: era 'usuarios', ahora 'usuarioIds'
    });
    return response.data;
  } catch (error) {
    console.error('Error al crear notificación:', error);
    throw new Error('No se pudo crear la notificación');
  }
};

// Marcar notificación como leída
export const marcarComoLeida = async (notificacionId: string): Promise<void> => {
  try {
    await api.put(`/notificaciones/${notificacionId}`, {});
  } catch (error) {
    console.error('Error al marcar notificación como leída:', error);
    throw new Error('No se pudo actualizar la notificación');
  }
};

// Eliminar notificación
export const eliminarNotificacion = async (notificacionId: string): Promise<void> => {
  try {
    await api.delete(`/notificaciones/${notificacionId}`);
  } catch (error) {
    console.error('Error al eliminar notificación:', error);
    throw new Error('No se pudo eliminar la notificación');
  }
};


export const getNotificacionesVendedor = async (userId: string): Promise<Notificacion[]> => {
  try {
    const response = await api.get(`/notificaciones/usuario?userId=${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener notificaciones del vendedor:', error);
    throw new Error('No se pudieron obtener las notificaciones');
  }
};

// Marcar notificación como leída (para vendedores)
export const marcarComoLeidaVendedor = async (notificacionId: string, userId: string): Promise<void> => {
  try {
    await api.put(`/notificaciones/${notificacionId}`, { userId });
  } catch (error) {
    console.error('Error al marcar notificación como leída:', error);
    throw new Error('No se pudo actualizar la notificación');
  }
};

export const eliminarNotificacionPorVendedores = async (
  notificacionId: string,
  vendedorIds: number[]
): Promise<void> => {
  try {
    const response = await fetch(`/api/notificaciones/${notificacionId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vendedorIds }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Error al eliminar la notificación');
    }
  } catch (error) {
    console.error('Error al eliminar notificación por vendedores:', error);
    throw error;
  }
};

// ===== SECCIONES =====
export const getSecciones = async (): Promise<Seccion[]> => {
  try {
    const response = await api.get('/secciones');
    return response.data;
  } catch (error) {
    console.error('Error fetching secciones:', error);
    throw new Error('Error al obtener las secciones');
  }
};

export const createSeccion = async (seccionData: { nombre: string; foto: string }): Promise<Seccion> => {
  try {
    const response = await api.post('/secciones', seccionData);
    return response.data;
  } catch (error) {
    console.error('Error creating seccion:', error);
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      throw new Error('Ya existe una sección con ese nombre');
    }
    throw new Error('Error al crear la sección');
  }
};

export const updateSeccion = async (id: string, seccionData: { nombre: string; foto: string }): Promise<Seccion> => {
  try {
    const response = await api.put(`/secciones/${id}`, seccionData);
    return response.data;
  } catch (error) {
    console.error('Error updating seccion:', error);
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      throw new Error('Ya existe una sección con ese nombre');
    }
    throw new Error('Error al actualizar la sección');
  }
};

export const deleteSeccion = async (id: string): Promise<void> => {
  try {
    await api.delete(`/secciones/${id}`);
  } catch (error) {
    console.error('Error deleting seccion:', error);
    throw new Error('Error al eliminar la sección');
  }
};

export const getProductosBySeccion = async (seccionId: string): Promise<Producto[]> => {
  try {
    const response = await api.get(`/secciones/${seccionId}/productos`);
    return response.data;
  } catch (error) {
    console.error('Error fetching productos by seccion:', error);
    throw new Error('Error al obtener los productos de la sección');
  }
};

export const updateProductosEnSeccion = async (seccionId: string, productIds: string[]): Promise<void> => {
  try {
    await api.put(`/secciones/${seccionId}/productos`, { productIds });
  } catch (error) {
    console.error('Error updating productos in seccion:', error);
    throw new Error('Error al actualizar los productos de la sección');
  }
};

export const getProductosDestacados = async (): Promise<Producto[]> => {
  try {
    const response = await api.get('/productos/destacados');
    return response.data;
  } catch (error) {
    console.error('Error fetching productos destacados:', error);
    throw new Error('Error al obtener los productos destacados');
  }
};

export const updateProductosDestacados = async (productIds: string[]): Promise<void> => {
  try {
    console.log('Enviando productos destacados:', productIds);
    await api.put('/productos/destacados', { productIds });
  } catch (error) {
    console.error('Error updating productos destacados:', error);
    throw new Error('Error al actualizar los productos destacados');
  }
};


//promociones

export const getPromociones = async (): Promise<Promocion[]> => {
  try {
    const response = await api.get('/promociones');
    return response.data;
  } catch (error) {
    console.error('Error al obtener promociones:', error);
    throw new Error('No se pudieron obtener las promociones');
  }
};

export const getPromocionById = async (id: string): Promise<Promocion> => {
  try {
    const response = await api.get(`/promociones/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener promoción:', error);
    throw new Error('No se pudo obtener la promoción');
  }
};

export const createPromocion = async (promocion: Omit<Promocion, 'id'>): Promise<Promocion> => {
  try {
    const response = await api.post('/promociones', promocion);
    return response.data;
  } catch (error) {
    console.error('Error al crear promoción:', error);
    throw new Error('No se pudo crear la promoción');
  }
};

export const updatePromocion = async (id: string, promocion: Partial<Promocion>): Promise<Promocion> => {
  try {
    const response = await api.put(`/promociones/${id}`, promocion);
    return response.data;
  } catch (error) {
    console.error('Error al actualizar promoción:', error);
    throw new Error('No se pudo actualizar la promoción');
  }
};

export const deletePromocion = async (id: string): Promise<void> => {
  try {
    await api.delete(`/promociones/${id}`);
  } catch (error) {
    console.error('Error al eliminar promoción:', error);
    throw new Error('No se pudo eliminar la promoción');
  }
};

export const togglePromocionStatus = async (id: string, activa: boolean): Promise<Promocion> => {
  try {
    const response = await api.patch(`/promociones/${id}`, { activa });
    return response.data;
  } catch (error) {
    console.error('Error al cambiar estado de promoción:', error);
    throw new Error('No se pudo cambiar el estado de la promoción');
  }
};

// ==========================================
// Contabilidad y Gastos de Vendedores
// ==========================================

export const getContabilidadVendedores = async (fechaInicio: string, fechaFin: string): Promise<CalculoContabilidadVendedor[]> => {
  try {
    const response = await api.get('/contabilidad-vendedores', {
      params: { fechaInicio, fechaFin }
    });
    // Si responde { vendedores: [...], totalMermas }, retornar vendedores
    if (response.data && Array.isArray(response.data.vendedores)) {
      return response.data.vendedores;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  } catch (error) {
    console.error('Error al obtener contabilidad de vendedores:', error);
    throw new Error('No se pudo obtener la contabilidad de vendedores');
  }
};

export const getGastosVendedor = async (vendedorId: string, mes: number, anio: number): Promise<GastoVendedor[]> => {
  try {
    const response = await api.get('/gastos-vendedores', {
      params: { vendedorId, mes, anio }
    });
    return response.data;
  } catch (error) {
    console.error('Error al obtener gastos del vendedor:', error);
    throw new Error('No se pudieron obtener los gastos del vendedor');
  }
};

export const crearGastoVendedor = async (data: {
  vendedorId: string;
  nombre: string;
  valor: number;
  mes: number;
  anio: number;
  tipo_gasto?: 'fijo' | 'variable';
}): Promise<any> => {
  try {
    const response = await api.post('/gastos-vendedores', data);
    return response.data;
  } catch (error) {
    console.error('Error al crear gasto del vendedor:', error);
    throw new Error('No se pudo crear el gasto del vendedor');
  }
};

export const editarGastoVendedor = async (data: {
  id: string;
  vendedorId?: string;
  nombre?: string;
  valor?: number;
  mes?: number;
  anio?: number;
  tipo_gasto?: 'fijo' | 'variable';
}): Promise<any> => {
  try {
    const response = await api.put('/gastos-vendedores', data);
    return response.data;
  } catch (error) {
    console.error('Error al editar gasto del vendedor:', error);
    throw new Error('No se pudo editar el gasto del vendedor');
  }
};

export const eliminarGastoVendedor = async (vendedorId: string, nombre: string, mes: number, anio: number, id?: string): Promise<void> => {
  try {
    await api.delete('/gastos-vendedores', {
      params: { vendedorId, nombre, mes, anio, id }
    });
  } catch (error) {
    console.error('Error al eliminar gasto del vendedor:', error);
    throw new Error('No se pudo eliminar el gasto del vendedor');
  }
};

// ==========================================
// Funciones para Moderadores y Bitácora
// ==========================================

export const loginModerador = async (nombre: string, password: string): Promise<any> => {
  try {
    const response = await api.post('/auth/login-moderador', { nombre, password });
    if (response.data.success && response.data.token) {
      localStorage.setItem('token', response.data.token);
      api.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
      return response.data;
    } else {
      throw new Error('No se recibió el token de autenticación');
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('Error en la solicitud de login de moderador:', error.response?.data || error.message);
      throw new Error(error.response?.data?.error || 'Error de autenticación');
    }
    throw new Error('Error al iniciar sesión como moderador');
  }
};

export const getModeradores = async (): Promise<any[]> => {
  try {
    const response = await api.get('/moderadores');
    return response.data;
  } catch (error) {
    console.error('Error al obtener moderadores:', error);
    throw new Error('No se pudieron obtener los moderadores');
  }
};

export const crearModerador = async (data: any): Promise<any> => {
  try {
    const response = await api.post('/moderadores', data);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.error || 'Error al crear moderador');
    }
    throw new Error('Error al crear moderador');
  }
};

export const editarModerador = async (id: string, data: any): Promise<any> => {
  try {
    const response = await api.put(`/moderadores?id=${id}`, data);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.error || 'Error al actualizar moderador');
    }
    throw new Error('Error al actualizar moderador');
  }
};

export const eliminarModerador = async (id: string): Promise<void> => {
  try {
    await api.delete(`/moderadores?id=${id}`);
  } catch (error) {
    console.error('Error al eliminar moderador:', error);
    throw new Error('No se pudo eliminar el moderador');
  }
};

export const getBitacoraModerador = async (moderadorId: string): Promise<any[]> => {
  try {
    const response = await api.get(`/moderadores/bitacora?moderadorId=${moderadorId}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener bitácora:', error);
    throw new Error('No se pudo obtener la bitácora del moderador');
  }
};

export const logModeradorAccion = async (moderadorId: string, accion: string, detalles: string): Promise<any> => {
  try {
    const response = await api.post('/moderador/log', { moderadorId, accion, detalles });
    return response.data;
  } catch (error) {
    console.error('Error al guardar log de moderador:', error);
    return null; // Silent catch to prevent UI interruption
  }
};

export const getInventariosModerador = async (moderadorId?: string): Promise<any[]> => {
  try {
    const url = moderadorId ? `/inventarios?moderadorId=${moderadorId}` : '/inventarios';
    const response = await api.get(url);
    return response.data;
  } catch (error) {
    console.error('Error al obtener inventarios:', error);
    throw new Error('No se pudieron obtener los inventarios auditados');
  }
};

export const getInventarioDetalle = async (id: string | number): Promise<any> => {
  try {
    const response = await api.get(`/inventarios/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener detalle de inventario:', error);
    throw new Error('No se pudo obtener el detalle del inventario');
  }
};

export const eliminarInventario = async (id: string | number): Promise<void> => {
  try {
    await api.delete(`/inventarios/${id}`);
  } catch (error) {
    console.error('Error al eliminar inventario:', error);
    throw new Error('No se pudo eliminar el inventario');
  }
};



// ==========================================
// Gastos
// ==========================================

export const getGastos = async (): Promise<Gasto[]> => {
  try {
    const response = await api.get('/gastos');
    return response.data;
  } catch (error) {
    console.error('Error al obtener gastos:', error);
    throw new Error('No se pudieron obtener los gastos');
  }
};

export const crearGasto = async (gasto: Omit<Gasto, 'id'>): Promise<Gasto> => {
  try {
    const response = await api.post('/gastos', gasto);
    return response.data;
  } catch (error) {
    console.error('Error al crear gasto:', error);
    throw new Error('No se pudo crear el gasto');
  }
};

export const createGasto = crearGasto;

export const eliminarGasto = async (gastoId: string): Promise<void> => {
  try {
    await api.delete(`/gastos?id=${gastoId}`);
  } catch (error) {
    console.error('Error al eliminar gasto:', error);
    throw new Error('No se pudo eliminar el gasto');
  }
};

export const deleteGasto = eliminarGasto;

// ==========================================
// Balances
// ==========================================

export const getBalances = async (): Promise<Balance[]> => {
  try {
    const response = await api.get('/balances');
    return response.data;
  } catch (error) {
    console.error('Error al obtener balances:', error);
    throw new Error('No se pudieron obtener los balances');
  }
};

export const crearBalance = async (balance: Omit<Balance, 'id'> & { gastosDirectosIds?: string[] }): Promise<Balance> => {
  try {
    const response = await api.post('/balances', balance);
    return response.data;
  } catch (error) {
    console.error('Error al crear balance:', error);
    throw new Error('No se pudo crear el balance');
  }
};

export const createBalance = crearBalance;

export const eliminarBalance = async (balanceId: string): Promise<void> => {
  try {
    await api.delete(`/balances?id=${balanceId}`);
  } catch (error) {
    console.error('Error al eliminar balance:', error);
    throw new Error('No se pudo eliminar el balance');
  }
};

export const deleteBalance = eliminarBalance;

export const editarBalance = async (balanceId: string, balance: Omit<Balance, 'id' | 'fechaCreacion'>): Promise<Balance> => {
  try {
    const response = await api.put(`/balances/${balanceId}`, balance);
    return response.data;
  } catch (error) {
    console.error('Error al editar balance:', error);
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        throw new Error('Balance no encontrado');
      } else if (error.response?.status === 400) {
        throw new Error(`Error de validación: ${error.response.data.error || 'Datos inválidos'}`);
      } else if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
    }
    throw new Error('No se pudo editar el balance');
  }
};

export const getGastosFromBalances = async (): Promise<Array<{ fecha: string; gastos: GastoBalance[]; total: number }>> => {
  try {
    const response = await api.get('/balances/gastos');
    return response.data;
  } catch (error) {
    console.error('Error al obtener gastos de balances:', error);
    throw new Error('No se pudieron obtener los gastos de los balances');
  }
};

export const getGastosDetallados = async (): Promise<Array<{
  balanceId: string;
  fechaInicio: string;
  fechaFin: string;
  gastos: GastoBalance[];
  totalGastos: number;
}>> => {
  try {
    const response = await api.get('/balances/gastos-detallados');
    return response.data;
  } catch (error) {
    console.error('Error al obtener gastos detallados:', error);
    throw new Error('No se pudieron obtener los gastos detallados');
  }
};

export const getGastosCombinados = async (): Promise<Array<{
  fecha: string;
  gastos: Array<{
    nombre: string;
    cantidad: number;
    tipo: 'balance' | 'directo';
    balanceId?: string;
    fechaInicio?: string;
    fechaFin?: string;
    gastoId?: string;
    fechaCreacion?: string;
    metadata?: any;
  }>;
  total: number;
}>> => {
  try {
    const response = await api.get('/balances/gastos-combinados');
    return response.data;
  } catch (error) {
    console.error('Error al obtener gastos combinados:', error);
    throw new Error('No se pudieron obtener los gastos combinados');
  }
};

// ==========================================
// Cuentas de Banco y Registro de Transferencias
// ==========================================

export const getRegistroTransferencias = async (params: {
  search?: string;
  vendedorId?: string;
  banco?: string;
  fechaInicio?: string;
  fechaFin?: string;
  page?: number;
  limit?: number;
} = {}): Promise<RegistroTransferenciasResponse> => {
  try {
    const queryParams = new URLSearchParams();
    if (params.search) queryParams.append('search', params.search);
    if (params.vendedorId && params.vendedorId !== 'todos') queryParams.append('vendedorId', params.vendedorId);
    if (params.banco && params.banco !== 'todos') queryParams.append('banco', params.banco);
    if (params.fechaInicio) queryParams.append('fechaInicio', params.fechaInicio);
    if (params.fechaFin) queryParams.append('fechaFin', params.fechaFin);
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());

    const response = await api.get(`/registro-transferencias?${queryParams.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener registro de transferencias:', error);
    throw new Error('No se pudo obtener el registro de transferencias');
  }
};

export const deleteRegistroTransferencia = async (id: number): Promise<void> => {
  try {
    await api.delete(`/registro-transferencias?id=${id}`);
  } catch (error) {
    console.error('Error al eliminar registro de transferencia:', error);
    throw new Error('No se pudo eliminar el registro de transferencia');
  }
};

export const getCuentasBanco = async (): Promise<CuentaBanco[]> => {
  try {
    const response = await api.get('/cuentas-banco');
    return response.data;
  } catch (error) {
    console.error('Error al obtener cuentas bancarias:', error);
    throw new Error('No se pudieron obtener las cuentas bancarias');
  }
};

export const createCuentaBanco = async (cuenta: {
  nombre: string;
  banco: string;
  numero_cuenta: string;
  activa?: boolean;
}): Promise<CuentaBanco> => {
  try {
    const response = await api.post('/cuentas-banco', cuenta);
    return response.data;
  } catch (error: any) {
    console.error('Error al crear cuenta bancaria:', error);
    throw new Error(error.response?.data?.error || 'No se pudo crear la cuenta bancaria');
  }
};

export const updateCuentaBanco = async (
  idOrCuenta: number | { id: number; nombre: string; banco: string; numero_cuenta: string; activa?: boolean },
  data?: Partial<{ nombre: string; banco: string; numero_cuenta: string; activa: boolean }>
): Promise<CuentaBanco> => {
  try {
    const payload = typeof idOrCuenta === 'number' ? { id: idOrCuenta, ...data } : idOrCuenta;
    const response = await api.put('/cuentas-banco', payload);
    return response.data;
  } catch (error: any) {
    console.error('Error al actualizar cuenta bancaria:', error);
    throw new Error(error.response?.data?.error || 'No se pudo actualizar la cuenta bancaria');
  }
};

export const deleteCuentaBanco = async (id: number): Promise<void> => {
  try {
    await api.delete(`/cuentas-banco?id=${id}`);
  } catch (error: any) {
    console.error('Error al eliminar cuenta bancaria:', error);
    throw new Error(error.response?.data?.error || 'No se pudo eliminar la cuenta bancaria');
  }
};

// ==========================================
// Recordatorios
// ==========================================

export const getRecordatorios = async (): Promise<Recordatorio[]> => {
  try {
    const response = await api.get('/recordatorios');
    return response.data;
  } catch (error) {
    console.error('Error al obtener recordatorios:', error);
    throw new Error('No se pudieron obtener los recordatorios');
  }
};

export const createRecordatorio = async (data: { texto: string; fecha: string }): Promise<Recordatorio> => {
  try {
    const response = await api.post('/recordatorios', data);
    return response.data;
  } catch (error) {
    console.error('Error al crear recordatorio:', error);
    throw new Error('No se pudo crear el recordatorio');
  }
};

export const updateRecordatorio = async (data: { id: number; texto?: string; fecha?: string; completado?: boolean }): Promise<Recordatorio> => {
  try {
    const response = await api.put('/recordatorios', data);
    return response.data;
  } catch (error) {
    console.error('Error al actualizar recordatorio:', error);
    throw new Error('No se pudo actualizar el recordatorio');
  }
};

export const deleteRecordatorio = async (id: number): Promise<void> => {
  try {
    await api.delete(`/recordatorios?id=${id}`);
  } catch (error) {
    console.error('Error al eliminar recordatorio:', error);
    throw new Error('No se pudo eliminar el recordatorio');
  }
};

export type { CuentaBanco, RegistroTransferenciaItem, RegistroTransferenciasResponse } from '@/types';
