'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import * as XLSX from 'xlsx';
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { startOfWeek, endOfWeek, format } from 'date-fns';
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Checkbox } from "@/components/ui/checkbox"
import { Menu, Bell, ArrowUpDown, Plus, Truck, UserPlus, FileSpreadsheet, Trash2, X, Percent, ArrowLeft, ChevronDown, ImageIcon, Calendar, CalendarDays, Star, Scan, Loader2, Shield } from "lucide-react"
const BarcodeScanner = dynamic(() => import('@/components/BarcodeScanner'), { ssr: false })
import ProductoDestacadoCard from '@/components/ProductoDestacadoCard'
import ProductosDestacadosSelectionDialog from '@/components/ProductosDestacadosSelectionDialog'
import VencimientoBell from '@/components/VencimientoBell';
import NotificacionesSystem from '@/components/NotificacionesSystem';
import { getProductosDestacados, updateProductosDestacados } from '../../services/api'
import React from 'react'
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import PromocionesManager from '@/components/PromocionesManager';
import { CarruselManager } from '@/components/CarruselManager'
import { Textarea } from "@/components/ui/textarea";
import SubseccionDialog from '@/components/SubseccionDialog';
import SubseccionCard from '@/components/SubseccionCard';
import ProductSelectionForSubseccionDialog from '@/components/ProductSelectionForSubseccionDialog';
import {
  getVendedores,
  getCurrentUser,
  getInventario,
  registerUser,
  getProductosVendedor,
  getVentasVendedor,
  getAllVentas,
  agregarProducto,
  editarProducto,
  entregarProducto,
  reducirProductoVendedor,
  getTransaccionesVendedor,
  editarVendedor,
  eliminarProducto,
  deleteSale,
  createMerma,
  getMermas,
  transferProduct,
  deleteMerma,
  verificarNombreProducto,
  deleteVendor
} from '../../services/api'
import ProductDialog from '@/components/ProductDialog'
import VendorDialog from '@/components/VendedorDialog'
import SalesSection from '@/components/SalesSection'
import { ImageUpload } from '@/components/ImageUpload'
import { Producto, ProductoNuevo, Vendedor, Venta, Transaccion, Merma, Parametro } from '@/types'
import { toast } from "@/hooks/use-toast";
import { useVendorProducts } from '@/hooks/use-vendor-products';
// Agregar estos imports a los existentes
import { Seccion, Subseccion } from '@/types'
import {
  getSecciones,
  createSeccion,
  updateSeccion,
  deleteSeccion,
  getProductosBySeccion,
  updateProductosEnSeccion
} from '../../services/api'
import SeccionCard from '@/components/SeccionCard'
import SeccionDialog from '@/components/SeccionDialog'
import ProductSelectionDialog from '@/components/ProductSelectionDialog'
import { Store, Settings, LayoutGrid } from "lucide-react"
import TiendaSection from '@/components/TiendaSection'
import ReajusteUSDSection from '@/components/ReajusteUSDSection';
import ContabilidadVendedoresPage from '@/components/ContabilidadVendedoresPage';
import ComparativaGeneral from '@/components/ComparativaGeneral';
import ExportacionComparacion from '@/components/ExportacionComparacion';
import ModeradoresSection from '@/components/ModeradoresSection';
import RegistroTransferenciasSection from '@/components/RegistroTransferenciasSection';
import RecordatoriosSection from '@/components/RecordatoriosSection';


interface VentaSemana {
  fechaInicio: string
  fechaFin: string
  ventas: Venta[]
  total: number
  ganancia: number
}

interface VentaDia {
  fecha: string
  ventas: Venta[]
  total: number
}

interface NewUser {
  nombre: string;
  password: string;
  telefono: string;
  rol: string;
}

const useAlmacenData = () => {
  const router = useRouter()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [vendedores, setVendedores] = useState<Vendedor[]>([])
  const [inventario, setInventario] = useState<Producto[]>([])
  const [secciones, setSecciones] = useState<(Seccion & { productos_count?: number })[]>([])
  const [productosDestacados, setProductosDestacados] = useState<Producto[]>([])
  const [isLoading, setIsLoading] = useState(false);


  const fetchVendedores = useCallback(async () => {
    try {
      const data = await getVendedores()
      setVendedores(data)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los vendedores",
        variant: "destructive",
      })
    }
  }, [])

  const fetchInventario = useCallback(async () => {
    try {
      const data = await getInventario()
      // CAMBIAR esta línea para manejar mejor los tipos
      const productosConTipoCorregido = data.map((producto: any) => ({
        ...producto,
        tiene_parametros: producto.tiene_parametros || false,
        parametros: producto.parametros || []
      }))
      setInventario(productosConTipoCorregido as Producto[])
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al obtener el inventario",
        variant: "destructive",
      })
    }
  }, [])

  const fetchSecciones = useCallback(async () => {
    try {
      const data = await getSecciones()
      setSecciones(data)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar las secciones",
        variant: "destructive",
      })
    }
  }, [])
  const fetchProductosDestacados = useCallback(async () => {
    try {
      const data = await getProductosDestacados()
      // Asegurar que los productos tengan el tipo correcto
      const productosConTipoCorregido = data.map((producto: any) => ({
        ...producto,
        tiene_parametros: producto.tiene_parametros || false,
        parametros: producto.parametros || []
      }))
      setProductosDestacados(productosConTipoCorregido as Producto[])
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los productos destacados",
        variant: "destructive",
      })
    }
  }, [])

  // Modificar el useEffect
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await getCurrentUser()
        if (user?.rol === 'Almacen') {
          setIsAuthenticated(true)
          await Promise.all([
            fetchVendedores(),
            fetchInventario(),
            fetchSecciones(),
            fetchProductosDestacados()
          ])
        } else {
          router.push('/pages/LoginPage')
        }
      } catch (error) {
        router.push('/pages/LoginPage')
      }
    }

    checkAuth()
  }, [router, fetchVendedores, fetchInventario, fetchSecciones, fetchProductosDestacados])


  // MODIFICAR EL RETURN PARA INCLUIR setSecciones
  return {
    isAuthenticated,
    vendedores,
    inventario,
    secciones,
    productosDestacados, // AGREGAR
    fetchVendedores,
    fetchInventario,
    fetchSecciones,
    fetchProductosDestacados, // AGREGAR
    setSecciones,
    setInventario,
    setProductosDestacados,
    isLoading,
    setIsLoading // AGREGAR
  }
}

const FormSection = ({ title, children, icon: Icon }: { title: string, children: React.ReactNode, icon?: any }) => (
  <div className="space-y-4 p-4 bg-gray-50/50 border rounded-xl mb-4">
    <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
      {Icon && <Icon className="h-4 w-4 text-blue-600" />}
      <h3 className="font-bold text-sm uppercase tracking-wider text-gray-700">{title}</h3>
    </div>
    <div className="space-y-4">
      {children}
    </div>
  </div>
);

export default function AlmacenPage() {
  // MODIFICAR esta línea
  const {
    isAuthenticated,
    vendedores,
    inventario,
    secciones,
    productosDestacados,        // AGREGAR
    fetchVendedores,
    fetchInventario,
    fetchSecciones,
    fetchProductosDestacados,   // AGREGAR
    setSecciones,
    setInventario,
    setProductosDestacados,
    isLoading,
    setIsLoading      // AGREGAR
  } = useAlmacenData()
  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [newUser, setNewUser] = useState<NewUser>({
    nombre: '',
    password: '',
    telefono: '',
    rol: ''
  })
  const [productosVendedor, setProductosVendedor] = useState<Producto[]>([])
  const [ventasVendedor, setVentasVendedor] = useState<Venta[]>([])
  const [transacciones, setTransacciones] = useState<Transaccion[]>([])
  const [vendedorSeleccionado, setVendedorSeleccionado] = useState<Vendedor | null>(null)
  const [ventasSemanales, setVentasSemanales] = useState<VentaSemana[]>([])
  const [ventasDiarias, setVentasDiarias] = useState<VentaDia[]>([])
  const [showAddProductModal, setShowAddProductModal] = useState(false)
  const [newProduct, setNewProduct] = useState({
    nombre: '',
    precio: 0,
    precioCompra: 0,
    cantidad: 0,
    foto: '',
    tieneParametros: false,
    parametros: [] as Parametro[], // Usar el tipo Parametro definido en types
    descripcion: '',
    valorCompraUSD: '',
    precioCompraUSD: '',
    precioVentaUSD: '',
    codigo_barras: '',
    fecha_vencimiento: '',
    tiene_vencimiento: false,
    stock_minimo: null as number | null
  });

  const [searchTerm, setSearchTerm] = useState("")
  const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('productos')
  const [initialNotifTab, setInitialNotifTab] = useState<'vencimientos' | 'almacen' | 'vendedores'>('vencimientos')
  const [showNotificacionesModal, setShowNotificacionesModal] = useState(false)
  const [showMassDeliveryDialog, setShowMassDeliveryDialog] = useState(false)
  const [massDeliveryStep, setMassDeliveryStep] = useState(1)
  const [selectedProducts, setSelectedProducts] = useState<{
    [productId: string]: {
      cantidad: number;
      parametros?: {
        [parametroId: string]: number;
      };
    };
  }>({});

  const [selectedVendors, setSelectedVendors] = useState<string[]>([])
  const [productSearchTerm, setProductSearchTerm] = useState("")
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [sortBy, setSortBy] = useState<'nombre' | 'cantidad'>('nombre')
  const [activeProductTab, setActiveProductTab] = useState<'inventario' | 'merma' | 'agotados'>('inventario');
  const [mermas, setMermas] = useState<Merma[]>([]);
  const [mermaToDelete, setMermaToDelete] = useState<string | null>(null);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [expandedMermas, setExpandedMermas] = useState<Set<string>>(new Set());
  const [mermaSearchTerm, setMermaSearchTerm] = useState("")
  const [mermaSortOrder, setMermaSortOrder] = useState<'asc' | 'desc'>('asc')
  const [mermaSortBy, setMermaSortBy] = useState<'nombre' | 'cantidad' | 'fecha'>('nombre')
  const [nombreExiste, setNombreExiste] = useState(false);
  const [verificandoNombre, setVerificandoNombre] = useState(false);
  const [barcodeExiste, setBarcodeExiste] = useState(false);
  const [verificandoBarcode, setVerificandoBarcode] = useState(false);
  const [showBarcodeScannerAdd, setShowBarcodeScannerAdd] = useState(false);
  const { updateProductQuantity } = useVendorProducts();
  // Agregar estos estados al inicio del componente
  const [ventasGlobales, setVentasGlobales] = useState<Venta[]>([])
  const [isLoadingContabilidad, setIsLoadingContabilidad] = useState(false)
  const [searchTermContabilidad, setSearchTermContabilidad] = useState("")
  const [sortOrderContabilidad, setSortOrderContabilidad] = useState<'asc' | 'desc'>('desc')
  const [expandedContabilidadProducts, setExpandedContabilidadProducts] = useState<Record<string, boolean>>({})
  // Agregar estos estados cerca de los otros estados de contabilidad
  const [fechaInicio, setFechaInicio] = useState<Date | null>(null)
  const [fechaFin, setFechaFin] = useState<Date | null>(null)
  const [showDatePicker, setShowDatePicker] = useState(false)
  // Agregar estos estados después de los existentes (alrededor de la línea donde están los otros useState)
  const [selectedSeccion, setSelectedSeccion] = useState<Seccion | null>(null)
  const [showSeccionDialog, setShowSeccionDialog] = useState(false)
  const [isEditingSeccion, setIsEditingSeccion] = useState(false)
  const [showProductSelectionDialog, setShowProductSelectionDialog] = useState(false)
  const [productosEnSeccion, setProductosEnSeccion] = useState<Producto[]>([])
  const [seccionParaProductos, setSeccionParaProductos] = useState<Seccion | null>(null)
  type TiendaTabType = "secciones" | "destacados" | "promociones" | "carrusel";
  const [activeTiendaTab, setActiveTiendaTab] = useState<TiendaTabType>("secciones");
  const [showProductosDestacadosDialog, setShowProductosDestacadosDialog] = useState(false)
  const [showSubsecciones, setShowSubsecciones] = useState(false);
  const [subsecciones, setSubsecciones] = useState<Subseccion[]>([]);
  const [selectedSubseccion, setSelectedSubseccion] = useState<Subseccion | null>(null);
  const [showSubseccionDialog, setShowSubseccionDialog] = useState(false);
  const [isEditingSubseccion, setIsEditingSubseccion] = useState(false);
  const [productosEnSubseccion, setProductosEnSubseccion] = useState<Producto[]>([]);
  const [showProductSelectionForSubseccionDialog, setShowProductSelectionForSubseccionDialog] = useState(false);

  // Función para cargar subsecciones de una sección
  const fetchSubsecciones = async (seccionId: string) => {
    try {
      const response = await fetch(`/api/subsecciones?seccion_id=${seccionId}`);
      if (response.ok) {
        const data = await response.json();
        setSubsecciones(data);
      } else {
        console.error('Error al cargar subsecciones');
      }
    } catch (error) {
      console.error('Error al cargar subsecciones:', error);
    }
  };

  // Función para cargar productos de una subsección
  const fetchProductosSubseccion = async (subseccionId: string) => {
    try {
      const response = await fetch(`/api/subsecciones/${subseccionId}/productos`);
      if (response.ok) {
        const data = await response.json();
        setProductosEnSubseccion(data);
      } else {
        console.error('Error al cargar productos de la subsección');
      }
    } catch (error) {
      console.error('Error al cargar productos de la subsección:', error);
    }
  };

  // Función para manejar la creación de una subsección
  const handleCreateSubseccion = () => {
    setSelectedSubseccion(null);
    setIsEditingSubseccion(false);
    setShowSubseccionDialog(true);
  };

  // Función para manejar la edición de una subsección
  const handleEditSubseccion = (subseccion: Subseccion) => {
    setSelectedSubseccion(subseccion);
    setIsEditingSubseccion(true);
    setShowSubseccionDialog(true);
  };

  // Función para manejar la eliminación de una subsección
  const handleDeleteSubseccion = async (subseccionId: string) => {
    if (confirm('¿Estás seguro de que deseas eliminar esta subsección? Los productos asociados se desasociarán de la subsección.')) {
      try {
        const response = await fetch(`/api/subsecciones/${subseccionId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          setSubsecciones(subsecciones.filter(s => s.id !== subseccionId));
          toast({
            title: "Éxito",
            description: "Subsección eliminada correctamente",
          });
        } else {
          console.error('Error al eliminar la subsección');
          toast({
            title: "Error",
            description: "Error al eliminar la subsección",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error('Error al eliminar la subsección:', error);
        toast({
          title: "Error",
          description: "Error al eliminar la subsección",
          variant: "destructive",
        });
      }
    }
  };

  // Función para guardar una subsección (crear o editar)
  const handleSaveSubseccion = async (subseccionData: { nombre: string; foto: string; seccion_id: string }) => {
    try {
      if (isEditingSubseccion && selectedSubseccion) {
        // Editar subsección existente
        const response = await fetch(`/api/subsecciones/${selectedSubseccion.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subseccionData),
        });

        if (response.ok) {
          const updatedSubseccion = await response.json();
          setSubsecciones(subsecciones.map(s =>
            s.id === selectedSubseccion.id ? updatedSubseccion : s
          ));
          toast({
            title: "Éxito",
            description: "Subsección actualizada correctamente",
          });
        } else {
          toast({
            title: "Error",
            description: "Error al actualizar la subsección",
            variant: "destructive",
          });
        }
      } else {
        // Crear nueva subsección
        const response = await fetch('/api/subsecciones', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subseccionData),
        });

        if (response.ok) {
          const newSubseccion = await response.json();
          setSubsecciones([...subsecciones, newSubseccion]);
          toast({
            title: "Éxito",
            description: "Subsección creada correctamente",
          });
        } else {
          toast({
            title: "Error",
            description: "Error al crear la subsección",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Error al guardar la subsección:', error);
      toast({
        title: "Error",
        description: "Error al guardar la subsección",
        variant: "destructive",
      });
    }
  };

  // Función para manejar el clic en una subsección
  const handleSubseccionClick = async (subseccion: Subseccion) => {
    setSelectedSubseccion(subseccion);
    await fetchProductosSubseccion(subseccion.id);
    setActiveSection('subseccion-productos');
  };

  // Función para volver a la vista de subsecciones
  const handleBackToSubsecciones = () => {
    setActiveSection('tienda');
    setShowSubsecciones(true);
  };

  // Función para gestionar productos en una subsección
  const handleManageProductsInSubseccion = () => {
    setShowProductSelectionForSubseccionDialog(true);
  };


  const handleSaveProductSelectionForSubseccion = async (productosIds: string[]) => {
    if (!selectedSubseccion) return { success: false, error: "No hay subsección seleccionada" };

    try {
      const response = await fetch(`/api/subsecciones/${selectedSubseccion.id}/productos`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productos: productosIds }),
      });

      if (response.ok) {
        await fetchProductosSubseccion(selectedSubseccion.id);
        toast({
          title: "Éxito",
          description: "Productos asignados correctamente a la subsección",
        });
        return { success: true }; // ← CAMBIAR AQUÍ
      } else {
        toast({
          title: "Error",
          description: "Error al asignar productos a la subsección",
          variant: "destructive",
        });
        return { success: false, error: "Error al asignar productos" }; // ← CAMBIAR AQUÍ
      }
    } catch (error) {
      console.error('Error al asignar productos a la subsección:', error);
      toast({
        title: "Error",
        description: "Error al asignar productos a la subsección",
        variant: "destructive",
      });
      return { success: false, error: error instanceof Error ? error.message : "Error desconocido" }; // ← CAMBIAR AQUÍ
    }
  };



  const handleManageProductosDestacados = () => {
    setShowProductosDestacadosDialog(true)
  }

  const handleSaveProductosDestacados = async (selectedProductIds: string[]) => {
    try {
      await updateProductosDestacados(selectedProductIds)
      await fetchProductosDestacados() // Esta función ahora viene del hook
      toast({
        title: "Éxito",
        description: "Productos destacados actualizados correctamente",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al actualizar los productos destacados",
        variant: "destructive",
      })
    }
  }


  // Agregar estas funciones después de las funciones existentes (antes del return)
  const handleCreateSeccion = () => {
    setSelectedSeccion(null)
    setIsEditingSeccion(false)
    setShowSeccionDialog(true)
  }

  const handleEditSeccion = (seccion: Seccion) => {
    setSelectedSeccion(seccion)
    setIsEditingSeccion(true)
    setShowSeccionDialog(true)
  }

  const handleSaveSeccion = async (seccionData: { nombre: string; foto: string }) => {
    try {
      if (isEditingSeccion && selectedSeccion) {
        await updateSeccion(selectedSeccion.id, seccionData)
        toast({
          title: "Éxito",
          description: "Sección actualizada correctamente",
        })
      } else {
        await createSeccion(seccionData)
        toast({
          title: "Éxito",
          description: "Sección creada correctamente",
        })
      }
      await fetchSecciones()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al guardar la sección",
        variant: "destructive",
      })
    }
  }

  const handleDeleteSeccion = async (seccionId: string) => {
    if (confirm('¿Estás seguro de que quieres eliminar esta sección? Los productos no se eliminarán.')) {
      try {
        await deleteSeccion(seccionId)
        await fetchSecciones()
        toast({
          title: "Éxito",
          description: "Sección eliminada correctamente",
        })
      } catch (error) {
        toast({
          title: "Error",
          description: "Error al eliminar la sección",
          variant: "destructive",
        })
      }
    }
  }

  const handleSeccionClick = async (seccion: Seccion) => {
    setSelectedSeccion(seccion);
    await fetchSubsecciones(seccion.id);
    setShowSubsecciones(true);
    setActiveSection('tienda');
  };

  const handleManageProductsInSeccion = async () => {
    if (!seccionParaProductos) return

    try {
      const productosActuales = await getProductosBySeccion(seccionParaProductos.id)
      // Filtrar TODOS los productos para que solo se muestren los de la sección actual
      const todosProdutosFiltrados = inventario.filter(producto =>
        producto.seccion_id === seccionParaProductos.id
      )

      const productosConTipoCorregido = productosActuales.map((producto: any) => ({
        ...producto,
        tiene_parametros: producto.tiene_parametros || false,
        parametros: producto.parametros || []
      }))

      setProductosEnSeccion(productosConTipoCorregido as Producto[])
      setShowProductSelectionDialog(true)
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar los productos",
        variant: "destructive",
      })
    }
  }


  const handleSaveProductSelection = async (selectedProductIds: string[]) => {
    if (!seccionParaProductos) return

    try {
      await updateProductosEnSeccion(seccionParaProductos.id, selectedProductIds)
      const productosActualizados = await getProductosBySeccion(seccionParaProductos.id)
      // AGREGAR verificación de tipos
      const productosConTipoCorregido = productosActualizados.map((producto: any) => ({
        ...producto,
        tiene_parametros: producto.tiene_parametros || false,
        parametros: producto.parametros || []
      }))
      setProductosEnSeccion(productosConTipoCorregido as Producto[])
      await fetchSecciones() // Para actualizar el contador de productos
      toast({
        title: "Éxito",
        description: "Productos actualizados correctamente",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al actualizar los productos",
        variant: "destructive",
      })
    }
  }



  const handleNotificacionesClick = () => {
    setActiveSection('notificaciones');
    setIsMenuOpen(false);
  };

  const toggleExpandContabilidad = useCallback((productName: string) => {
    setExpandedContabilidadProducts(prev => ({
      ...prev,
      [productName]: !prev[productName]
    }))
  }, [])

  // Función para obtener productos de un vendedor específico con manejo de errores mejorado
  const getVendorProducts = useCallback(async (vendorId: string): Promise<Producto[]> => {
    try {
      // Verificar que el vendedor existe
      const vendedor = vendedores.find(v => v.id === vendorId);
      if (!vendedor) {
        throw new Error(`Vendedor con ID ${vendorId} no encontrado`);
      }

      const productos = await getProductosVendedor(vendorId);

      // Asegurar que siempre retornamos un array
      return Array.isArray(productos) ? productos : [];
    } catch (error) {
      console.error(`Error al obtener productos del vendedor ${vendorId}:`, error);

      // En caso de error, retornar array vacío en lugar de lanzar error
      // para que la UI no se rompa
      return [];
    }
  }, [vendedores]);




  const fetchAllSales = useCallback(async () => {
    setIsLoadingContabilidad(true)
    try {
      // Obtener todas las ventas de la tienda desde el principio de la web
      const allSales: Venta[] = []

      const rawSales = await getAllVentas();

      for (const venta of rawSales) {
        allSales.push({
          ...venta,
          vendedor_nombre: (venta as any).vendedor_nombre || 'Vendedor',
          vendedor_id: (venta as any).vendedor || (venta as any).vendedor_id
        } as any);
      }

      // Ordenar por fecha (más recientes primero)
      allSales.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())

      setVentasGlobales(allSales)
    } catch (error) {
      console.error('Error al obtener todas las ventas:', error)
      toast({
        title: "Error",
        description: "Error al cargar la contabilidad por producto",
        variant: "destructive",
      })
    } finally {
      setIsLoadingContabilidad(false)
    }
  }, [])

  // Llamar a la función cuando se selecciona la sección de contabilidad
  useEffect(() => {
    if (activeSection === 'contabilidad') {
      fetchAllSales()
    }
  }, [activeSection, fetchAllSales])

  const getContabilidadData = useCallback(() => {
    // Filtrar ventas por rango de fechas si hay fechas seleccionadas
    const ventasFiltradas = (fechaInicio || fechaFin)
      ? ventasGlobales.filter(venta => {
        const fechaVenta = new Date(venta.fecha);
        const fechaInicioClean = fechaInicio ? new Date(fechaInicio.getFullYear(), fechaInicio.getMonth(), fechaInicio.getDate(), 0, 0, 0, 0) : null;
        const fechaFinClean = fechaFin ? new Date(fechaFin.getFullYear(), fechaFin.getMonth(), fechaFin.getDate(), 23, 59, 59, 999) : null;
        const cumpleFechaInicio = !fechaInicioClean || fechaVenta >= fechaInicioClean;
        const cumpleFechaFin = !fechaFinClean || fechaVenta <= fechaFinClean;
        return cumpleFechaInicio && cumpleFechaFin;
      })
      : ventasGlobales;
    // Resto de la lógica permanece igual...
    const ventasPorProducto = ventasFiltradas.reduce((acc, venta) => {
      const key = venta.producto_nombre

      if (!acc[key]) {
        acc[key] = {
          producto: venta.producto_nombre,
          cantidadTotal: 0,
          montoTotal: 0,
          ventas: [],
          parametros: new Map<string, { cantidad: number; monto: number }>(),
          tieneParametros: false
        }
      }

      // Verificar si tiene parámetros
      if (venta.parametros && venta.parametros.length > 0) {
        acc[key].tieneParametros = true

        // Procesar cada parámetro
        venta.parametros.forEach(param => {
          if (param.cantidad > 0) {
            const parametroKey = param.nombre
            const montoParametro = (parseFloat(venta.total.toString()) / venta.parametros!.reduce((sum, p) => sum + p.cantidad, 0)) * param.cantidad

            if (!acc[key].parametros.has(parametroKey)) {
              acc[key].parametros.set(parametroKey, { cantidad: 0, monto: 0 })
            }

            const parametroData = acc[key].parametros.get(parametroKey)!
            parametroData.cantidad += param.cantidad
            parametroData.monto += montoParametro
          }
        })

        // Calcular cantidad total de parámetros
        const cantidadVenta = venta.parametros.reduce((sum, param) => sum + param.cantidad, 0)
        acc[key].cantidadTotal += cantidadVenta
      } else {
        // Producto sin parámetros
        acc[key].cantidadTotal += venta.cantidad
      }

      acc[key].montoTotal += parseFloat(venta.total.toString())
      acc[key].ventas.push(venta)

      return acc
    }, {} as Record<string, {
      producto: string
      cantidadTotal: number
      montoTotal: number
      ventas: Venta[]
      parametros: Map<string, { cantidad: number; monto: number }>
      tieneParametros: boolean
    }>)

    // Convertir a array y filtrar por búsqueda
    const resultados = Object.values(ventasPorProducto)
      .filter(item =>
        item.producto.toLowerCase().includes(searchTermContabilidad.toLowerCase())
      )
      .sort((a, b) => {
        if (sortOrderContabilidad === 'asc') {
          return a.montoTotal - b.montoTotal
        } else {
          return b.montoTotal - a.montoTotal
        }
      })

    return resultados
  }, [ventasGlobales, searchTermContabilidad, sortOrderContabilidad, fechaInicio, fechaFin])



  const exportContabilidadToExcel = useCallback(() => {
    const data = getContabilidadData()
    const dataToExport: any[] = []

    // Agregar información del filtro de fecha al inicio
    if (fechaInicio || fechaFin) {
      let filtroTexto = 'FILTRO APLICADO - ';
      if (fechaInicio && fechaFin) {
        filtroTexto += `Desde: ${format(fechaInicio, 'dd/MM/yyyy')} hasta: ${format(fechaFin, 'dd/MM/yyyy')}`;
      } else if (fechaInicio) {
        filtroTexto += `Desde: ${format(fechaInicio, 'dd/MM/yyyy')}`;
      } else if (fechaFin) {
        filtroTexto += `Hasta: ${format(fechaFin, 'dd/MM/yyyy')}`;
      }

      dataToExport.push({
        Producto: filtroTexto,
        Parametro: '-',
        'Cantidad Total Vendida': '-',
        'Monto Total': '-',
        'Número de Ventas': '-'
      })
      dataToExport.push({}) // Fila vacía para separar
    }

    data.forEach(item => {
      if (item.tieneParametros && item.parametros.size > 0) {
        // Agregar fila principal del producto
        dataToExport.push({
          Producto: item.producto,
          Parametro: 'TOTAL',
          'Cantidad Total Vendida': item.cantidadTotal,
          'Monto Total': item.montoTotal.toFixed(2),
          'Número de Ventas': item.ventas.length
        })

        // Agregar filas de parámetros
        Array.from(item.parametros.entries()).forEach(([parametroNombre, parametroData]) => {
          dataToExport.push({
            Producto: `  └─ ${item.producto}`,
            Parametro: parametroNombre,
            'Cantidad Total Vendida': parametroData.cantidad,
            'Monto Total': parametroData.monto.toFixed(2),
            'Número de Ventas': '-'
          })
        })
      } else {
        // Producto sin parámetros
        dataToExport.push({
          Producto: item.producto,
          Parametro: '-',
          'Cantidad Total Vendida': item.cantidadTotal,
          'Monto Total': item.montoTotal.toFixed(2),
          'Número de Ventas': item.ventas.length
        })
      }
    })

    // Agregar fila de totales
    const totalCantidad = data.reduce((sum, item) => sum + item.cantidadTotal, 0)
    const totalMonto = data.reduce((sum, item) => sum + item.montoTotal, 0)

    dataToExport.push({
      Producto: 'TOTAL GENERAL',
      Parametro: '-',
      'Cantidad Total Vendida': totalCantidad,
      'Monto Total': totalMonto.toFixed(2),
      'Número de Ventas': data.reduce((sum, item) => sum + item.ventas.length, 0)
    })

    const ws = XLSX.utils.json_to_sheet(dataToExport)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Contabilidad por producto")

    let fileName = 'contabilidad_global_';
    if (fechaInicio && fechaFin) {
      fileName += `${format(fechaInicio, 'yyyy-MM-dd')}_a_${format(fechaFin, 'yyyy-MM-dd')}_`;
    } else if (fechaInicio) {
      fileName += `desde_${format(fechaInicio, 'yyyy-MM-dd')}_`;
    } else if (fechaFin) {
      fileName += `hasta_${format(fechaFin, 'yyyy-MM-dd')}_`;
    }
    fileName += `${format(new Date(), 'yyyy-MM-dd')}.xlsx`;

    XLSX.writeFile(wb, fileName)
  }, [getContabilidadData, fechaInicio, fechaFin])

  // Función para limpiar las fechas
  const limpiarFiltroFechas = () => {
    setFechaInicio(null);
    setFechaFin(null);
    setShowDatePicker(false);
  };

  // Función para validar el rango de fechas
  const validarRangoFechas = (inicio: Date | null, fin: Date | null): string | null => {
    if (inicio && fin && inicio > fin) {
      return "La fecha de inicio no puede ser posterior a la fecha de fin";
    }
    return null;
  };

  // Función helper para crear el matcher de fechas deshabilitadas
  const createDisabledMatcher = (fechaComparacion: Date | null, tipo: 'before' | 'after') => {
    return (date: Date): boolean => {
      const today = new Date();
      const minDate = new Date("1900-01-01");

      // Siempre deshabilitar fechas futuras y muy antiguas
      if (date > today || date < minDate) {
        return true;
      }

      // Deshabilitar según el tipo y la fecha de comparación
      if (fechaComparacion) {
        if (tipo === 'before') {
          return date > fechaComparacion;
        } else {
          return date < fechaComparacion;
        }
      }

      return false;
    };
  };

  const isProductoAgotado = (producto: Producto): boolean => {
    if (producto.tiene_parametros && producto.parametros) {
      // Si tiene parámetros, está agotado si todos los parámetros están en 0
      return producto.parametros.every(param => param.cantidad === 0);
    }
    // Si no tiene parámetros, está agotado si la cantidad es 0
    return producto.cantidad === 0;
  };

  const getFilteredProducts = (productos: Producto[]): Producto[] => {
    const term = searchTerm.toLowerCase();
    const filteredBySearch = productos.filter((producto: Producto) => {
      const matchNombre = producto.nombre.toLowerCase().includes(term);
      const matchCodigo = producto.codigo_barras?.toLowerCase().includes(term);
      const matchParametroCodigo = producto.parametros?.some((param: Parametro) => 
        param.codigo_barras?.toLowerCase().includes(term)
      );
      return matchNombre || matchCodigo || matchParametroCodigo;
    });

    switch (activeProductTab) {
      case 'agotados':
        return filteredBySearch.filter(isProductoAgotado);
      case 'inventario':
        return filteredBySearch.filter((producto: Producto) => !isProductoAgotado(producto));
      default:
        return filteredBySearch;
    }
  };

  const handleDeleteVendorData = async (vendorId: string) => {
    try {
      const response = await fetch(`/api/users/vendedores?id=${vendorId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Error al eliminar datos');
      }

      return await response.json();
    } catch (error) {
      console.error('Error:', error);
      throw error;
    }
  };

  const handleDeleteVendor = async (vendorId: string) => {
    try {
      await deleteVendor(vendorId);
      await fetchVendedores();
      toast({
        title: "Éxito",
        description: "Vendedor eliminado correctamente"
      });
    } catch (error) {
      console.error('Error al eliminar el vendedor:', error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el vendedor. Por favor, inténtelo de nuevo.",
        variant: "destructive"
      });
      throw error;
    }
  };

  const toggleMermaExpansion = (mermaId: string) => {
    setExpandedMermas(prev => {
      const newSet = new Set(prev);
      if (newSet.has(mermaId)) {
        newSet.delete(mermaId);
      } else {
        newSet.add(mermaId);
      }
      return newSet;
    });
  };

  const handleMermaSort = (key: 'nombre' | 'cantidad' | 'fecha') => {
    if (mermaSortBy === key) {
      setMermaSortOrder(mermaSortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setMermaSortBy(key)
      setMermaSortOrder('asc')
    }
  }

  const fetchMermas = useCallback(async () => {
    try {
      console.log('Fetching mermas...');
      const data = await getMermas();
      console.log('Mermas received:', data);
      setMermas(data);
    } catch (error) {
      console.error('Error al obtener las mermas:', error);
      toast({
        title: "Error",
        description: "Error al obtener las mermas",
        variant: "destructive",
      });
    }
  }, []);


  useEffect(() => {
    if (activeProductTab === 'merma') {
      console.log('Fetching mermas...');
      fetchMermas().then(() => {
        console.log('Mermas actualizadas:', mermas);
      });
    }
  }, [activeProductTab, fetchMermas]);

  const handleExportToExcel = () => {
    const header = ["Nombre", "Precio", "Precio Compra USD", "Precio Venta USD", "Cantidad"];
    const data = inventario.map(producto => [
      producto.nombre,
      producto.precio,
      producto.precio_compra_usd || 0,
      producto.precio_venta_usd || 0,
      producto.cantidad
    ]);

    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Productos");

    XLSX.writeFile(wb, "lista_productos.xlsx");
  };

  const handleProductMerma = async (
    productId: string,
    vendorId: string,
    cantidad: number,
    parametros?: Parametro[]
  ) => {
    try {
      // Solo llamar a createMerma, que manejará internamente la reducción
      await createMerma(productId, vendorId, cantidad, parametros);

      // Actualizar los estados después de la operación
      if (vendedorSeleccionado) {
        const updatedProducts = await getProductosVendedor(vendedorSeleccionado.id);
        setProductosVendedor(updatedProducts);
      }

      await fetchInventario();
      await fetchMermas();

      toast({
        title: "Éxito",
        description: "Merma registrada correctamente",
      });
    } catch (error) {
      console.error('Error al registrar merma:', error);
      toast({
        title: "Error",
        description: "Error al registrar la merma",
        variant: "destructive",
      });
    }
  };




  const handleDeleteProduct = async (productId: string) => {
    try {
      await eliminarProducto(productId);
      await fetchInventario();
      setSelectedProduct(null);
      alert('Producto eliminado exitosamente');
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Error al eliminar el producto. Por favor, inténtelo de nuevo.');
    }
  };


  const handleDeleteMerma = (productoId: string) => {
    setMermaToDelete(productoId);
  };


  const confirmDeleteMerma = async () => {
    if (!mermaToDelete) return;

    try {
      await deleteMerma(mermaToDelete);
      // En lugar de filtrar manualmente, volvemos a cargar todas las mermas
      await fetchMermas();

      toast({
        title: "Éxito",
        description: "Merma eliminada correctamente",
      });
    } catch (error) {
      console.error('Error al eliminar la merma:', error);
      toast({
        title: "Error",
        description: "Error al eliminar la merma",
        variant: "destructive",
      });
    } finally {
      setMermaToDelete(null);
    }
  };


  const agruparMermas = (mermas: Merma[]) => {
    return mermas.reduce((acc, merma) => {
      const key = merma.producto.id;

      // Calcular la cantidad total basada en los parámetros si existen
      const cantidadTotal = merma.producto.tiene_parametros && merma.producto.parametros
        ? merma.producto.parametros.reduce((sum, param) => sum + param.cantidad, 0)
        : merma.cantidad;

      if (!acc[key]) {
        // Primera vez que encontramos este producto
        acc[key] = {
          ...merma,
          cantidad: cantidadTotal,
          producto: {
            ...merma.producto,
            parametros: merma.producto.tiene_parametros ? (merma.producto.parametros || []) : []
          }
        };
      } else {
        // Ya existe este producto, actualizamos la cantidad
        acc[key] = {
          ...acc[key],
          cantidad: acc[key].cantidad + cantidadTotal,
          producto: {
            ...acc[key].producto,
            parametros: merma.producto.parametros || []
          }
        };
      }
      return acc;
    }, {} as { [key: string]: Merma });
  };






  const calcularCantidadTotal = (producto: Producto) => {
    if (producto.tiene_parametros && producto.parametros) {
      return producto.parametros.reduce((sum, param) => sum + param.cantidad, 0);
    }
    return producto.cantidad; // Si no tiene parámetros, usar la cantidad directa
  };

  const handleMassDelivery = async () => {
    try {
      if (Object.keys(selectedProducts).length === 0 || selectedVendors.length === 0) {
        alert('Por favor, selecciona al menos un producto y un vendedor.');
        return;
      }

      await fetchInventario();

      for (const [productId, productData] of Object.entries(selectedProducts)) {
        const { cantidad, parametros } = productData;

        const producto = inventario.find((p) => p.id.toString() === productId.toString());
        if (!producto) continue;

        // Calcular la cantidad total correctamente
        const cantidadTotal = parametros
          ? Object.values(parametros).reduce((sum, val) => sum + (Number(val) || 0), 0)
          : Number(cantidad) || 0;

        // Validar que la cantidad sea un número válido
        if (isNaN(cantidadTotal) || cantidadTotal <= 0) {
          alert(`Cantidad inválida para el producto ${producto.nombre}`);
          continue;
        }

        if (producto.cantidad < cantidadTotal) {
          alert(`Stock insuficiente para ${producto.nombre}`);
          continue;
        }

        // Transformar parámetros
        const parametrosArray = parametros
          ? Object.entries(parametros)
            .filter(([nombre]) => nombre && nombre !== '0' && nombre !== '1')
            .map(([nombre, cantidadParam]) => ({
              nombre,
              cantidad: Number(cantidadParam) || 0
            }))
          : undefined;

        for (const vendorId of selectedVendors) {
          try {
            await entregarProducto(
              productId,
              vendorId,
              cantidadTotal,
              parametrosArray
            );
          } catch (error) {
            console.error(`Error en entrega: ${error}`);
            alert(`Error al entregar ${producto.nombre} al vendedor ${vendorId}`);
          }
        }
      }

      await fetchInventario();
      setShowMassDeliveryDialog(false);
      setMassDeliveryStep(1);
      setSelectedProducts({});
      setSelectedVendors([]);
      alert('Entrega masiva realizada con éxito');

    } catch (error) {
      console.error('Error en entrega masiva:', error);
      alert('Error en la entrega masiva');
    }
  };




  const handleSort = (key: 'nombre' | 'cantidad') => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(key)
      setSortOrder('asc')
    }
  }

  const sortedInventario = [...inventario].sort((a, b) => {
    if (sortBy === 'nombre') {
      return sortOrder === 'asc'
        ? a.nombre.localeCompare(b.nombre)
        : b.nombre.localeCompare(a.nombre)
    } else {
      return sortOrder === 'asc'
        ? a.cantidad - b.cantidad
        : b.cantidad - a.cantidad
    }
  })

  const filteredInventarioForMassDelivery = inventario
    .filter((producto: Producto) => {
      // Primero verifica si el producto tiene cantidad mayor a 0
      if (producto.tiene_parametros && producto.parametros) {
        // Para productos con parámetros, verifica si al menos un parámetro tiene cantidad > 0
        return producto.parametros.some((param: Parametro) => param.cantidad > 0);
      }
      // Para productos sin parámetros, verifica si la cantidad es mayor a 0
      return producto.cantidad > 0;
    })
    .filter((producto: Producto) => {
      const term = productSearchTerm.toLowerCase();
      const matchNombre = producto.nombre.toLowerCase().includes(term);
      const matchCodigo = producto.codigo_barras?.toLowerCase().includes(term);
      const matchParametroCodigo = producto.parametros?.some((param: Parametro) => 
        param.codigo_barras?.toLowerCase().includes(term)
      );
      return matchNombre || matchCodigo || matchParametroCodigo;
    });



  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewUser({ ...newUser, [e.target.name]: e.target.value })
  }

  const handleRoleChange = (value: string) => {
    setNewUser({ ...newUser, rol: value })
  }

  const handleRegisterUser = async () => {
    try {
      await registerUser(newUser)
      setShowRegisterModal(false)
      setNewUser({
        nombre: '',
        password: '',
        telefono: '',
        rol: ''
      })
      await fetchVendedores()
    } catch (error) {
      console.error('Error al registrar usuario:', error)
    }
  }

  const calcularVentasDiarias = (ventas: Venta[]): VentaDia[] => {
    const ventasPorDia: { [key: string]: Venta[] } = {};
    ventas.forEach(venta => {
      const fecha = venta.fecha.split('T')[0];
      if (!ventasPorDia[fecha]) ventasPorDia[fecha] = [];
      ventasPorDia[fecha].push(venta);
    });

    return Object.entries(ventasPorDia).map(([fecha, ventasDelDia]) => ({
      fecha,
      ventas: ventasDelDia,
      total: ventasDelDia.reduce((sum, venta) => sum + parseFloat(venta.total.toString()), 0)
    }));
  };

  const calcularVentasSemanales = (ventas: Venta[]): VentaSemana[] => {
    const weekMap = new Map();

    const getWeekKey = (date: Date) => {
      // Asegúrate de que la semana empiece en lunes
      const mondayOfWeek = startOfWeek(date, { weekStartsOn: 1 });
      // Asegura que la semana empieza el lunes
      const sundayOfWeek = endOfWeek(date, { weekStartsOn: 1 });
      // Y termina el domingo
      return `${format(mondayOfWeek, 'yyyy-MM-dd')}_${format(sundayOfWeek, 'yyyy-MM-dd')}`;
    };

    ventas.forEach((venta) => {
      const ventaDate = new Date(venta.fecha);

      // Validar que la fecha sea válida
      if (isNaN(ventaDate.getTime())) {
        console.error(`Fecha inválida en la venta: ${venta.fecha}`);
        return;
      }

      const weekKey = getWeekKey(ventaDate);

      // Si la semana no existe en el Map, se agrega
      if (!weekMap.has(weekKey)) {
        const mondayOfWeek = startOfWeek(ventaDate, { weekStartsOn: 1 });
        const sundayOfWeek = endOfWeek(ventaDate, { weekStartsOn: 1 });
        weekMap.set(weekKey, {
          fechaInicio: format(mondayOfWeek, 'yyyy-MM-dd'),
          fechaFin: format(sundayOfWeek, 'yyyy-MM-dd'),
          ventas: [],
          total: 0,
          ganancia: 0,
        });
      }

      // Obtener la semana y agregar una copia de la venta
      const currentWeek = weekMap.get(weekKey)!;
      currentWeek.ventas.push({ ...venta });

      // Acumulación del total
      currentWeek.total += typeof venta.total === 'number' ? venta.total : parseFloat(venta.total) || 0;

      // Calcular la ganancia
      currentWeek.ganancia = parseFloat((currentWeek.total * 0.08).toFixed(2));
    });

    return Array.from(weekMap.values());
  };


  const handleVerVendedor = async (vendedor: Vendedor) => {
    try {
      const productos = await getProductosVendedor(vendedor.id);
      const ventasData = await getVentasVendedor(vendedor.id);
      const transData = await getTransaccionesVendedor(vendedor.id);
      const calcularSemanas = calcularVentasSemanales(ventasData);
      const calcularDias = calcularVentasDiarias(ventasData);

      setProductosVendedor(productos);
      setVentasVendedor(ventasData);
      setVentasSemanales(calcularSemanas);
      setVentasDiarias(calcularDias);
      setTransacciones(transData);
      setVendedorSeleccionado(vendedor);
    } catch (error) {
      console.error('Error al obtener datos del vendedor:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos del vendedor",
        variant: "destructive",
      });
    }
  };

  const handleLoadAllTransacciones = async () => {
    if (!vendedorSeleccionado) return;
    const allTrans = await getTransaccionesVendedor(vendedorSeleccionado.id, { limit: 'all' });
    setTransacciones(allTrans);
  };


  useEffect(() => {
    const verificarNombre = async () => {
      if (!newProduct.nombre.trim()) {
        setNombreExiste(false);
        return;
      }

      setVerificandoNombre(true);
      try {
        const existe = await verificarNombreProducto(newProduct.nombre);
        setNombreExiste(existe);
      } catch (error) {
        console.error('Error al verificar nombre:', error);
      } finally {
        setVerificandoNombre(false);
      }
    };

    const timeoutId = setTimeout(verificarNombre, 500);
    return () => clearTimeout(timeoutId);
  }, [newProduct.nombre]);

  useEffect(() => {
    const verificarBarcode = async () => {
      if (newProduct.codigo_barras.trim() === '') {
        setBarcodeExiste(false);
        return;
      }

      setVerificandoBarcode(true);
      try {
        const response = await fetch(`/api/productos/verificar-barcode?barcode=${encodeURIComponent(newProduct.codigo_barras)}`);
        const data = await response.json();
        setBarcodeExiste(data.exists);
      } catch (error) {
        console.error('Error verificando barcode:', error);
      } finally {
        setVerificandoBarcode(false);
      }
    };

    const timeoutId = setTimeout(verificarBarcode, 500);
    return () => clearTimeout(timeoutId);
  }, [newProduct.codigo_barras]);

  const generarBarcodeAleatorio = () => {
    // Generar un código de 12 dígitos aleatorio
    const randomDigits = Math.floor(Math.random() * 900000000000) + 100000000000;
    setNewProduct(prev => ({
      ...prev,
      codigo_barras: randomDigits.toString()
    }));
  };

  const handleProductInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    // Para campos numéricos que pueden estar vacíos
    if (name === 'valorCompraUSD' || name === 'precioCompraUSD' || name === 'precioVentaUSD') {
      setNewProduct(prev => ({
        ...prev,
        [name]: value // ← Mantener como string
      }));
      return;
    }

    // Para otros campos numéricos
    if (name === 'precio' || name === 'precioCompra' || name === 'cantidad') {
      setNewProduct(prev => ({
        ...prev,
        [name]: value === '' ? 0 : Number(value)
      }));
      return;
    }

    // Para el checkbox de vencimiento
    if (name === 'tiene_vencimiento') {
      const checked = (e.target as HTMLInputElement).checked;
      setNewProduct(prev => ({
        ...prev,
        tiene_vencimiento: checked,
        fecha_vencimiento: checked ? prev.fecha_vencimiento : ''
      }));
      return;
    }

    // Para campos de texto
    setNewProduct(prev => ({
      ...prev,
      [name]: value
    }));
  };


  const handleAddProduct = async () => {
    try {
      setIsLoading(true);

      // Verificación previa de código de barras
      if (newProduct.codigo_barras && newProduct.codigo_barras.trim() !== '') {
        try {
          const res = await fetch(`/api/productos/verificar-barcode?barcode=${encodeURIComponent(newProduct.codigo_barras.trim())}`);
          const checkData = await res.json();
          if (checkData.exists) {
            toast({
              title: "Código de barras existente",
              description: "El código de barras ya existe.",
              variant: "destructive",
            });
            setIsLoading(false);
            return;
          }
        } catch (e) {
          console.error("Error al verificar código de barras:", e);
        }
      }

      const formData = new FormData();
      formData.append('nombre', newProduct.nombre);
      formData.append('precio', newProduct.precio.toString());
      formData.append('precioCompra', newProduct.precioCompra.toString());
      formData.append('cantidad', newProduct.cantidad.toString());
      formData.append('foto', newProduct.foto);
      formData.append('tieneParametros', newProduct.tieneParametros.toString());
      formData.append('parametros', JSON.stringify(newProduct.parametros));
      formData.append('descripcion', newProduct.descripcion || '');
      formData.append('valorCompraUSD', newProduct.valorCompraUSD || '');

      // Nuevos campos
      formData.append('precioCompraUSD', newProduct.precioCompraUSD || '');
      formData.append('precioVentaUSD', newProduct.precioVentaUSD || '');
      formData.append('codigo_barras', newProduct.codigo_barras || '');
      formData.append('fecha_vencimiento', newProduct.fecha_vencimiento || '');
      formData.append('tiene_vencimiento', (newProduct.tiene_vencimiento ?? false).toString());
      formData.append('stock_minimo', newProduct.stock_minimo?.toString() || '');

      const response = await fetch('/api/productos', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Error al crear el producto');
      }

      const data = await response.json();

      // Actualizar el inventario con el nuevo producto
      setInventario([...inventario, data]);

      // Resetear el formulario
      setNewProduct({
        nombre: '',
        precio: 0,
        precioCompra: 0,
        cantidad: 0,
        foto: '',
        tieneParametros: false,
        parametros: [],
        descripcion: '',
        valorCompraUSD: '',
        precioCompraUSD: '', // Resetear nuevo campo
        precioVentaUSD: '',   // Resetear nuevo campo
        codigo_barras: '',
        fecha_vencimiento: '',
        tiene_vencimiento: false,
        stock_minimo: null
      });

      setShowAddProductModal(false);
      toast({
        title: "Éxito",
        description: "Producto creado correctamente",
        variant: "default",
      });
    } catch (error: any) {
      console.error('Error al crear producto:', error);
      const isDuplicate = error?.message?.toLowerCase().includes('código de barras') || error?.message?.toLowerCase().includes('duplicate') || error?.message?.toLowerCase().includes('existe');
      toast({
        title: isDuplicate ? "Código de barras existente" : "Error",
        description: isDuplicate ? "El código de barras ya existe." : (error?.message || "Error al crear el producto"),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleProductDelivery = async (
    productId: string,
    vendedorId: string,
    cantidad: number,
    parametros?: Parametro[]
  ) => {
    try {
      await entregarProducto(productId, vendedorId, cantidad, parametros)
      await fetchInventario()
      setSelectedProduct(null)
      alert('Producto entregado exitosamente')
    } catch (error) {
      console.error('Error entregando producto:', error)
      if (error instanceof Error) {
        alert(`Error al entregar producto: ${error.message}`)
      } else if (typeof error === 'object' && error !== null && 'response' in error) {
        const axiosError = error as any
        alert(`Error al entregar producto: ${axiosError.response?.data?.error || 'Error desconocido'}`)
      } else {
        alert('Error desconocido al entregar producto')
      }
    }
  }

  const handleAlmacenProductMerma = async (
    productId: string,
    cantidad: number,
    parametros?: Parametro[]
  ) => {
    try {
      await createMerma(productId, '1', cantidad, parametros);
      await fetchInventario();
      await fetchMermas();
      setSelectedProduct(null);
      toast({
        title: "Éxito",
        description: "Merma registrada correctamente desde el almacén",
      });
    } catch (error: any) {
      console.error('Error al registrar merma desde almacén:', error);
      toast({
        title: "Error",
        description: error?.message || "Error al registrar merma desde el almacén",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleEditProduct = async (editedProduct: Producto, imageUrl: string | undefined) => {
    try {
      const formData = new FormData();
      formData.append('nombre', editedProduct.nombre);
      formData.append('precio', editedProduct.precio.toString());
      formData.append('cantidad', editedProduct.cantidad.toString());
      formData.append('tiene_parametros', (editedProduct.tiene_parametros ?? false).toString());
      formData.append('precio_compra', (editedProduct.precio_compra || 0).toString());
      formData.append('descripcion', editedProduct.descripcion || '');

      // ✅ AGREGAR ESTOS CAMPOS USD:
      if (editedProduct.valor_compra_usd !== null && editedProduct.valor_compra_usd !== undefined) {
        formData.append('valor_compra_usd', editedProduct.valor_compra_usd.toString());
      }

      // ✅ AGREGAR PRECIO_COMPRA_USD
      if (editedProduct.precio_compra_usd !== null && editedProduct.precio_compra_usd !== undefined) {
        formData.append('precio_compra_usd', editedProduct.precio_compra_usd.toString());
      }

      // ✅ AGREGAR PRECIO_VENTA_USD
      if (editedProduct.precio_venta_usd !== null && editedProduct.precio_venta_usd !== undefined) {
        formData.append('precio_venta_usd', editedProduct.precio_venta_usd.toString());
      }

      // ✅ AGREGAR CODIGO_BARRAS
      if (editedProduct.codigo_barras) {
        formData.append('codigo_barras', editedProduct.codigo_barras);
      }

      if (editedProduct.parametros) {
        formData.append('parametros', JSON.stringify(editedProduct.parametros));
      }
      
      if (editedProduct.stock_minimo !== null && editedProduct.stock_minimo !== undefined) {
        formData.append('stock_minimo', editedProduct.stock_minimo.toString());
      }

      formData.append('tiene_vencimiento', editedProduct.tiene_vencimiento?.toString() || 'false');
      
      if (editedProduct.fecha_vencimiento) {
        formData.append('fecha_vencimiento', editedProduct.fecha_vencimiento);
      }

      if (imageUrl) {
        formData.append('fotoUrl', imageUrl);
      }

      await editarProducto(editedProduct.id, formData);
      await fetchInventario();
      setSelectedProduct(null);

      toast({
        title: "Éxito",
        description: "Producto actualizado correctamente",
      });
    } catch (error: any) {
      console.error('Error al editar producto:', error);
      toast({
        title: "Error",
        description: error?.message || "Error al actualizar el producto",
        variant: "destructive",
      });
      throw error;
    }
  };



  const handleReduceVendorProduct = async (
    productId: string,
    vendorId: string,
    cantidad: number,
    parametros?: Parametro[]
  ) => {
    try {
      // Si hay parámetros, enviarlos en la reducción
      await reducirProductoVendedor(productId, vendorId, cantidad, parametros);

      if (vendedorSeleccionado) {
        const updatedProducts = await getProductosVendedor(vendedorSeleccionado.id);
        setProductosVendedor(updatedProducts);
        const updatedTransactions = await getTransaccionesVendedor(vendedorSeleccionado.id);
        setTransacciones(updatedTransactions);
      }

      await fetchInventario();

      toast({
        title: "Éxito",
        description: "Cantidad de producto reducida exitosamente",
      });
    } catch (error) {
      console.error('Error reducing vendor product quantity:', error);
      toast({
        title: "Error",
        description: "Error al reducir la cantidad del producto",
        variant: "destructive",
      });
    }
  };


  const handleProductTransfer = async (
    productId: string,
    fromVendorId: string,
    toVendorId: string,
    cantidad: number,
    parametros?: Parametro[]

  ) => {
    console.log('handleProductTransfer recibió:', {
      productId,
      fromVendorId,
      toVendorId,
      cantidad,
      parametros
    });
    try {
      await transferProduct({
        productId,
        fromVendorId,
        toVendorId,
        cantidad,
        parametros
      });

      if (vendedorSeleccionado) {
        const updatedProducts = await getProductosVendedor(vendedorSeleccionado.id);
        setProductosVendedor(updatedProducts);

        const updatedTransactions = await getTransaccionesVendedor(vendedorSeleccionado.id);
        setTransacciones(updatedTransactions);
      }

      await fetchInventario();

      toast({
        title: "Transferencia exitosa",
        description: "El producto ha sido transferido correctamente.",
      });
    } catch (error) {
      console.error('Error en la transferencia:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al transferir el producto",
        variant: "destructive",
      });
    }
  };




  const handleEditVendedor = async (editedVendor: Vendedor & { newPassword?: string }) => {
    try {
      await editarVendedor(editedVendor.id, editedVendor);
      await fetchVendedores();
      setVendedorSeleccionado(null);
      toast({
        title: "Éxito",
        description: "Vendedor actualizado exitosamente",
      });
    } catch (error) {
      console.error('Error editing vendor:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Error desconocido al editar el vendedor',
        variant: "destructive",
      });
    }
  };

  const filteredInventario = sortedInventario.filter((producto: Producto) => {
    const term = searchTerm.toLowerCase();
    const matchNombre = producto.nombre.toLowerCase().includes(term);
    const matchCodigo = producto.codigo_barras?.toLowerCase().includes(term);
    const matchParametroCodigo = producto.parametros?.some((param: Parametro) => 
      param.codigo_barras?.toLowerCase().includes(term)
    );
    return matchNombre || matchCodigo || matchParametroCodigo;
  })

  const handleUpdateProductQuantity = async (
    vendorId: string,
    productId: string,
    newQuantity: number,
    parametros?: Parametro[]
  ) => {
    try {
      await updateProductQuantity(vendorId, productId, newQuantity, parametros);
      // Actualizar los productos del vendedor después de la actualización
      if (vendedorSeleccionado) {
        const updatedProducts = await getProductosVendedor(vendedorSeleccionado.id);
        setProductosVendedor(updatedProducts);
      }
    } catch (error) {
      console.error('Error al actualizar la cantidad:', error);
    }
  };

  if (!isAuthenticated) {
    return <div>Cargando...</div>
  }

  return (
    <div className="container mx-auto p-4 relative">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Panel de Almacén</h1>
          <VencimientoBell 
            onNavigateToNotificaciones={(tab) => {
              if (tab === 'recordatorios') {
                setActiveSection('recordatorios');
              } else {
                if (tab === 'vencimientos' || tab === 'almacen' || tab === 'vendedores') {
                  setInitialNotifTab(tab);
                }
                setActiveSection('notificaciones');
              }
            }} 
          />
        </div>
        <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="fixed top-4 right-4 z-50 bg-white">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Abrir menú</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <nav className="flex flex-col space-y-4">
              <Button
                variant="ghost"
                className={activeSection === 'productos' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('productos')
                  setIsMenuOpen(false)
                }}
              >
                Productos
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'vendedores' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('vendedores')
                  setIsMenuOpen(false)
                }}
              >
                Vendedores
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'moderadores' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('moderadores')
                  setIsMenuOpen(false)
                }}
              >
                Moderadores
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'ventas' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('ventas')
                  setIsMenuOpen(false)
                }}
              >
                Ventas
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'registro-transferencia' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('registro-transferencia')
                  setIsMenuOpen(false)
                }}
              >
                Registro de Transferencias
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'recordatorios' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('recordatorios')
                  setIsMenuOpen(false)
                }}
              >
                Recordatorios
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'contabilidad' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('contabilidad')
                  setIsMenuOpen(false)
                }}
              >
                Contabilidad por producto
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'contabilidad-vendedores' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('contabilidad-vendedores')
                  setIsMenuOpen(false)
                }}
              >
                Contabilidad de Vendedores
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'notificaciones' ? 'bg-accent' : ''}
                onClick={handleNotificacionesClick}
              >
                Notificaciones
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'tienda' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('tienda')
                  setIsMenuOpen(false)
                }}
              >
                Tienda
              </Button>
              {/* Nuevo botón para Reajuste USD */}
              <Button
                variant="ghost"
                className={activeSection === 'reajusteUSD' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('reajusteUSD')
                  setIsMenuOpen(false)
                }}
              >
                Reajuste USD
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'comparativa-general' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('comparativa-general')
                  setIsMenuOpen(false)
                }}
              >
                Comparativa general
              </Button>
              <Button
                variant="ghost"
                className={activeSection === 'exportacion-comparacion' ? 'bg-accent' : ''}
                onClick={() => {
                  setActiveSection('exportacion-comparacion')
                  setIsMenuOpen(false)
                }}
              >
                Exportación y Comparación
              </Button>
            </nav>
          </SheetContent>
        </Sheet>
      </div>



      {activeSection === 'productos' && (
        <div>
          <div className="flex flex-wrap justify-end gap-2 mb-4">
            <Button
              onClick={() => setShowAddProductModal(true)}
              className="flex-grow sm:flex-grow-0 bg-green-500 hover:bg-green-600 text-white"
            >
              <Plus className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Agregar Producto</span>
              <span className="sm:hidden">Agregar</span>
            </Button>
            <Button
              onClick={() => setShowMassDeliveryDialog(true)}
              className="flex-grow sm:flex-grow-0 bg-blue-500 hover:bg-blue-600 text-white"
            >
              <Truck className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Entrega Masiva</span>
              <span className="sm:hidden">Entregar</span>
            </Button>
            <Button
              onClick={handleExportToExcel}
              className="flex-grow sm:flex-grow-0 bg-purple-500 hover:bg-purple-600 text-white"
            >
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Exportar a Excel</span>
              <span className="sm:hidden">Exportar</span>
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-center mb-4">Lista de productos</CardTitle>
              <div className="flex justify-center space-x-2 mb-4">
                <Button
                  variant={activeProductTab === 'inventario' ? "default" : "outline"}
                  onClick={() => setActiveProductTab('inventario')}
                  size="sm"
                  className="flex-1 max-w-xs"
                >
                  Inventario
                </Button>
                <Button
                  variant={activeProductTab === 'agotados' ? "default" : "outline"}
                  onClick={() => setActiveProductTab('agotados')}
                  size="sm"
                  className="flex-1 max-w-xs relative"
                >
                  Agotados
                </Button>
                <Button
                  variant={activeProductTab === 'merma' ? "default" : "outline"}
                  onClick={() => setActiveProductTab('merma')}
                  size="sm"
                  className="flex-1 max-w-xs"
                >
                  Merma
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {activeProductTab === 'merma' ? (
                <div className="space-y-4">
                  {/* Barra de búsqueda */}
                  <div className="mb-4">
                    <Input
                      placeholder="Buscar en mermas..."
                      value={mermaSearchTerm}
                      onChange={(e) => setMermaSearchTerm(e.target.value)}
                      className="max-w-sm"
                    />
                  </div>

                  <div className="flex justify-start space-x-2 mb-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMermaSort('nombre')}
                      className="flex items-center text-xs px-2 py-1"
                    >
                      Nombre
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMermaSort('cantidad')}
                      className="flex items-center text-xs px-2 py-1"
                    >
                      Cantidad
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMermaSort('fecha')}
                      className="flex items-center text-xs px-2 py-1"
                    >
                      Fecha
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                  </div>

                  {/* Lista de mermas con filtrado y ordenamiento */}
                  <div className="space-y-4">
                    {mermas.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        No hay productos en merma registrados
                      </div>
                    ) : (
                      Object.values(agruparMermas(mermas))
                        .filter((merma: Merma) => {
                          const term = mermaSearchTerm.toLowerCase();
                          const matchNombre = merma.producto.nombre.toLowerCase().includes(term);
                          const matchCodigo = merma.producto.codigo_barras?.toLowerCase().includes(term);
                          const matchParametroCodigo = merma.producto.parametros?.some((param: Parametro) => 
                            param.codigo_barras?.toLowerCase().includes(term)
                          );
                          return matchNombre || matchCodigo || matchParametroCodigo;
                        })
                        .sort((a, b) => {
                          if (mermaSortBy === 'nombre') {
                            return mermaSortOrder === 'asc'
                              ? a.producto.nombre.localeCompare(b.producto.nombre)
                              : b.producto.nombre.localeCompare(a.producto.nombre);
                          } else if (mermaSortBy === 'cantidad') {
                            return mermaSortOrder === 'asc'
                              ? a.cantidad - b.cantidad
                              : b.cantidad - a.cantidad;
                          } else {
                            // Ordenar por fecha
                            const dateA = new Date(a.fecha).getTime();
                            const dateB = new Date(b.fecha).getTime();
                            return mermaSortOrder === 'asc'
                              ? dateA - dateB
                              : dateB - dateA;
                          }
                        })
                        .map((merma) => {
                          const tieneParametros = merma.producto.tiene_parametros;
                          const isExpanded = expandedMermas.has(merma.producto.id);

                          return (
                            <div
                              key={merma.producto.id}
                              className="p-3 rounded-lg border bg-white hover:bg-gray-50 transition-all duration-200"
                            >
                              <div
                                className={`flex items-center ${tieneParametros ? 'cursor-pointer' : ''}`}
                                onClick={(e) => {
                                  if (tieneParametros) {
                                    e.preventDefault();
                                    toggleMermaExpansion(merma.producto.id);
                                  }
                                }}
                              >
                                {/* Contenedor de la imagen */}
                                <div className="w-12 h-12 flex-shrink-0 relative mr-4">
                                  <Image
                                    src={imageErrors[merma.producto.id] ? '/placeholder.svg' : (merma.producto.foto || '/placeholder.svg')}
                                    alt={merma.producto.nombre}
                                    fill
                                    className="rounded-md object-cover"
                                    onError={() => {
                                      setImageErrors(prev => ({
                                        ...prev,
                                        [merma.producto.id]: true
                                      }));
                                    }}
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-medium text-base">{merma.producto.nombre}</h3>
                                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                                    <div>
                                      <p>${Number(merma.producto.precio).toFixed(2)}</p>
                                      <p>{new Date(merma.fecha).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                      <p>Cantidad: {merma.producto.tiene_parametros
                                        ? merma.producto.parametros?.reduce((sum, param) => sum + param.cantidad, 0)
                                        : merma.cantidad}</p>
                                      {tieneParametros && !isExpanded && (
                                        <p className="text-blue-500 text-xs">
                                          Parámetros
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteMerma(merma.producto.id);
                                  }}
                                >
                                  <Trash2 className="h-5 w-5" />
                                </Button>
                              </div>

                              {tieneParametros && isExpanded && (
                                <div className="mt-3 pl-16 border-t pt-2">
                                  <div className="space-y-1">
                                    {merma.producto.parametros?.map((parametro, index) => (
                                      <div key={`${parametro.nombre}-${index}`} className="flex justify-between text-sm">
                                        <span className="text-gray-600">{parametro.nombre}:</span>
                                        <span className="font-medium">{parametro.cantidad}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-4">
                    <Input
                      placeholder="Buscar productos..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="max-w-sm"
                    />
                  </div>
                  <div className="flex justify-start space-x-2 mb-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSort('nombre')}
                      className="flex items-center text-xs px-2 py-1"
                    >
                      Nombre
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSort('cantidad')}
                      className="flex items-center text-xs px-2 py-1"
                    >
                      Cantidad
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {getFilteredProducts(filteredInventario).length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        {activeProductTab === 'agotados'
                          ? 'No hay productos agotados'
                          : 'No se encontraron productos'}
                      </div>
                    ) : (
                      getFilteredProducts(filteredInventario).map((producto) => (
                        <div
                          key={producto.id}
                          onClick={() => setSelectedProduct(producto)}
                          className={`flex items-center p-3 rounded-lg border mb-2 bg-white hover:bg-gray-50 cursor-pointer ${activeProductTab === 'agotados' ? 'border-red-200 bg-red-50' : ''
                            }`}
                        >
                          {/* Contenedor de la imagen */}
                          <div className="w-12 h-12 flex-shrink-0 relative mr-4">
                            <Image
                              src={imageErrors[producto.id] ? '/placeholder.svg' : (producto.foto || '/placeholder.svg')}
                              alt={producto.nombre}
                              fill
                              className="rounded-md object-cover"
                              onError={() => {
                                setImageErrors(prev => ({
                                  ...prev,
                                  [producto.id]: true
                                }));
                              }}
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-gray-900 truncate">
                              {producto.nombre}
                            </h3>
                            <div className="flex flex-wrap gap-x-4 text-sm text-gray-500">
                              <p>Precio: ${Number(producto.precio).toFixed(2)}</p>
                              <p className={`${calcularCantidadTotal(producto) === 0 ? 'text-red-500 font-semibold' : ''}`}>
                                Cantidad: {calcularCantidadTotal(producto)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </CardContent>


          </Card>
        </div>
      )
      }


      {
        activeSection === 'vendedores' && (
          <div>
            <div className="flex justify-end mb-4">
              <Button
                onClick={() => setShowRegisterModal(true)}
                className="bg-purple-500 hover:bg-purple-600 text-white"
              >
                <UserPlus className="mr-2 h-4 w-4" /> Agregar Usuario
              </Button>
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Vendedores</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {vendedores.map((vendedor) => (
                    <Button
                      key={vendedor.id}
                      onClick={() => handleVerVendedor(vendedor)}
                      className="w-full h-auto p-4 flex items-center text-left bg-white hover:bg-gray-100 border border-gray-200 rounded-lg shadow-sm transition-colors"
                      variant="ghost"
                    >
                      <div className="flex-grow">
                        <span className="font-semibold text-gray-800">{vendedor.nombre}</span>
                        <div className="text-sm text-gray-600">
                          <span>Teléfono: {vendedor.telefono}</span>
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )
      }

      {
        activeSection === 'comparativa-general' && (
          <ComparativaGeneral
            inventario={inventario}
            vendedores={vendedores}
          />
        )
      }

      {
        activeSection === 'reajusteUSD' && (
          <ReajusteUSDSection />
        )
      }

      {
        activeSection === 'exportacion-comparacion' && (
          <ExportacionComparacion 
            vendedores={vendedores} 
            almacen={inventario} 
          />
        )
      }

      {
        activeSection === 'moderadores' && (
          <ModeradoresSection />
        )
      }


      {
        activeSection === 'ventas' && (
          <SalesSection userRole="Almacen" />
        )
      }

      {activeSection === 'registro-transferencia' && (
        <RegistroTransferenciasSection />
      )}

      {activeSection === 'recordatorios' && (
        <RecordatoriosSection />
      )}

      {
        activeSection === 'contabilidad' && (
          <div>
            <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
              <h2 className="text-xl font-bold">Contabilidad por producto</h2>
              <Button
                onClick={exportContabilidadToExcel}
                className="bg-green-500 hover:bg-green-600 text-white"
                disabled={isLoadingContabilidad}
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Exportar Excel
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Resumen de Ventas por Producto</CardTitle>
                <div className="flex flex-wrap gap-2">
                  <Input
                    placeholder="Buscar producto..."
                    value={searchTermContabilidad}
                    onChange={(e) => setSearchTermContabilidad(e.target.value)}
                    className="max-w-sm"
                  />

                  {/* Selector de rango de fechas CORREGIDO */}
                  <Popover open={showDatePicker} onOpenChange={setShowDatePicker}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-[280px] justify-start text-left font-normal",
                          (!fechaInicio && !fechaFin) && "text-muted-foreground"
                        )}
                      >
                        <CalendarDays className="mr-2 h-4 w-4" />
                        {fechaInicio || fechaFin ? (
                          <span className="truncate">
                            {fechaInicio && fechaFin
                              ? `${format(fechaInicio, 'dd/MM/yyyy')} - ${format(fechaFin, 'dd/MM/yyyy')}`
                              : fechaInicio
                                ? `Desde: ${format(fechaInicio, 'dd/MM/yyyy')}`
                                : fechaFin
                                  ? `Hasta: ${format(fechaFin, 'dd/MM/yyyy')}`
                                  : ""
                            }
                          </span>
                        ) : (
                          "Todo el historial (sin filtro)"
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <div className="p-4 space-y-4">
                        <div className="text-sm font-medium text-gray-700 mb-2">
                          Seleccionar rango de fechas
                        </div>

                        {/* Fecha de inicio */}
                        <div className="space-y-2">
                          <label className="text-xs text-gray-600">Fecha de inicio:</label>
                          <CalendarComponent
                            mode="single"
                            selected={fechaInicio || undefined}
                            onSelect={(date) => {
                              setFechaInicio(date || null);
                              // Validar que la fecha de inicio no sea posterior a la de fin
                              if (date && fechaFin && date > fechaFin) {
                                setFechaFin(null);
                              }
                            }}
                            disabled={createDisabledMatcher(fechaFin, 'before')}
                            initialFocus
                          />
                        </div>

                        {/* Fecha de fin */}
                        <div className="space-y-2">
                          <label className="text-xs text-gray-600">Fecha de fin:</label>
                          <CalendarComponent
                            mode="single"
                            selected={fechaFin || undefined}
                            onSelect={(date) => {
                              setFechaFin(date || null);
                              // Validar que la fecha de fin no sea anterior a la de inicio
                              if (date && fechaInicio && date < fechaInicio) {
                                setFechaInicio(null);
                              }
                            }}
                            disabled={createDisabledMatcher(fechaInicio, 'after')}
                          />
                        </div>

                        {/* Validación de rango */}
                        {validarRangoFechas(fechaInicio, fechaFin) && (
                          <div className="text-xs text-red-500 bg-red-50 p-2 rounded">
                            {validarRangoFechas(fechaInicio, fechaFin)}
                          </div>
                        )}

                        {/* Botones de acción */}
                        <div className="flex space-x-2 pt-2 border-t">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={limpiarFiltroFechas}
                          >
                            Limpiar
                          </Button>
                          <Button
                            size="sm"
                            className="flex-1"
                            onClick={() => setShowDatePicker(false)}
                            disabled={!!validarRangoFechas(fechaInicio, fechaFin)}
                          >
                            Aplicar
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>

                  <Button
                    variant="outline"
                    onClick={() => setSortOrderContabilidad(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="flex items-center"
                  >
                    Ordenar por monto
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </div>

                {/* Mostrar información del filtro aplicado */}
                {(fechaInicio || fechaFin) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-blue-700">
                        <Calendar className="mr-2 h-4 w-4" />
                        <span className="text-sm font-medium">
                          {fechaInicio && fechaFin
                            ? `Período: ${format(fechaInicio, 'dd/MM/yyyy')} - ${format(fechaFin, 'dd/MM/yyyy')}`
                            : fechaInicio
                              ? `Desde: ${format(fechaInicio, 'dd/MM/yyyy')}`
                              : fechaFin
                                ? `Hasta: ${format(fechaFin, 'dd/MM/yyyy')}`
                                : ""
                          }
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={limpiarFiltroFechas}
                        className="text-blue-700 hover:text-blue-900"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardHeader>

              <CardContent>
                {isLoadingContabilidad ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-2"></div>
                      <p>Cargando datos de contabilidad...</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Tabla de resumen expandible */}
                    <div className="overflow-x-auto">
                      <div className="border rounded-lg">
                        <div className="max-h-[500px] overflow-y-auto">
                          <table className="w-full border-collapse">
                            <thead className="sticky top-0 bg-white border-b">
                              <tr>
                                <th className="text-left p-3 font-medium">Producto</th>
                                <th className="text-right p-3 font-medium">Cantidad Total</th>
                                <th className="text-right p-3 font-medium">Monto Total</th>
                                <th className="text-right p-3 font-medium">N° Ventas</th>
                              </tr>
                            </thead>
                            <tbody>
                              {getContabilidadData().length === 0 ? (
                                <tr>
                                  <td colSpan={4} className="text-center py-8 text-gray-500">
                                    {searchTermContabilidad
                                      ? 'No se encontraron productos que coincidan con la búsqueda.'
                                      : (fechaInicio || fechaFin)
                                        ? `No hay datos de ventas en el período seleccionado.`
                                        : 'No hay datos de ventas disponibles.'}
                                  </td>
                                </tr>
                              ) : (
                                getContabilidadData().map((item, index) => (
                                  <React.Fragment key={index}>
                                    {/* Fila principal del producto */}
                                    <tr
                                      className={`border-b hover:bg-gray-50 ${item.tieneParametros ? 'cursor-pointer' : ''
                                        }`}
                                      onClick={() => {
                                        if (item.tieneParametros) {
                                          toggleExpandContabilidad(item.producto)
                                        }
                                      }}
                                    >
                                      <td className="p-3">
                                        <div className="flex items-center">
                                          <span className="font-medium">{item.producto}</span>
                                          {item.tieneParametros && (
                                            <ChevronDown
                                              className={`ml-2 h-4 w-4 transition-transform ${expandedContabilidadProducts[item.producto] ? 'rotate-180' : ''
                                                }`}
                                            />
                                          )}
                                        </div>
                                      </td>
                                      <td className="p-3 text-right font-semibold">{item.cantidadTotal}</td>
                                      <td className="p-3 text-right font-semibold text-green-600">
                                        ${item.montoTotal.toFixed(2)}
                                      </td>
                                      <td className="p-3 text-right">{item.ventas.length}</td>
                                    </tr>

                                    {/* Filas expandibles para parámetros */}
                                    {item.tieneParametros &&
                                      expandedContabilidadProducts[item.producto] &&
                                      item.parametros.size > 0 && (
                                        <tr>
                                          <td colSpan={4} className="p-0">
                                            <div className="bg-gray-50 border-t">
                                              <div className="px-6 py-3">
                                                <div className="text-sm font-medium text-gray-700 mb-2">
                                                  Desglose por parámetros:
                                                </div>
                                                <div className="space-y-1">
                                                  {Array.from(item.parametros.entries())
                                                    .sort(([, a], [, b]) => b.monto - a.monto)
                                                    .map(([parametroNombre, parametroData], paramIndex) => (
                                                      <div
                                                        key={paramIndex}
                                                        className="flex justify-between items-center py-2 px-3 bg-white rounded border"
                                                      >
                                                        <div className="flex items-center">
                                                          <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                                                          <span className="text-sm font-medium">
                                                            {parametroNombre}
                                                          </span>
                                                        </div>
                                                        <div className="flex space-x-6 text-sm">
                                                          <span className="text-gray-600">
                                                            Cantidad: <span className="font-semibold">{parametroData.cantidad}</span>
                                                          </span>
                                                          <span className="text-green-600">
                                                            Monto: <span className="font-semibold">${parametroData.monto.toFixed(2)}</span>
                                                          </span>
                                                        </div>
                                                      </div>
                                                    ))}
                                                </div>
                                              </div>
                                            </div>
                                          </td>
                                        </tr>
                                      )}
                                  </React.Fragment>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* Totales */}
                    <div className="border-t pt-4 mt-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-bold text-lg mb-2">
                          Totales Generales
                          {(fechaInicio || fechaFin) && (
                            <span className="text-sm font-normal text-gray-600 ml-2">
                              {fechaInicio && fechaFin
                                ? `(${format(fechaInicio, 'dd/MM/yyyy')} - ${format(fechaFin, 'dd/MM/yyyy')})`
                                : fechaInicio
                                  ? `(desde ${format(fechaInicio, 'dd/MM/yyyy')})`
                                  : fechaFin
                                    ? `(hasta ${format(fechaFin, 'dd/MM/yyyy')})`
                                    : ""
                              }
                            </span>
                          )}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Total Productos Vendidos</p>
                            <p className="text-2xl font-bold text-blue-600">
                              {getContabilidadData().reduce((sum, item) => sum + item.cantidadTotal, 0)}
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Total en Ventas</p>
                            <p className="text-2xl font-bold text-green-600">
                              ${getContabilidadData().reduce((sum, item) => sum + item.montoTotal, 0).toFixed(2)}
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Ganancia Bruta</p>
                            <p className="text-2xl font-bold text-indigo-600">
                              ${getContabilidadData().reduce((sum, item) => {
                                // Calcular ganancia por cada venta del producto
                                const gananciaProducto = item.ventas.reduce((gananciaSum, venta) => {
                                  const producto = inventario.find(p => p.nombre === venta.producto_nombre);
                                  if (!producto) return gananciaSum;

                                  const precioVenta = parseFloat(venta.total.toString());
                                  const precioCompra = producto.precio_compra || 0;
                                  const cantidad = venta.cantidad;

                                  return gananciaSum + ((precioVenta / cantidad) - precioCompra) * cantidad;
                                }, 0);

                                return sum + gananciaProducto;
                              }, 0).toFixed(2)}
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Total de Transacciones</p>
                            <p className="text-2xl font-bold text-purple-600">
                              {getContabilidadData().reduce((sum, item) => sum + item.ventas.length, 0)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )
      }

      {
        activeSection === 'contabilidad-vendedores' && (
          <ContabilidadVendedoresPage
            vendedores={vendedores}
            onRefresh={fetchVendedores}
          />
        )
      }

      {
        activeSection === 'notificaciones' && (
          <NotificacionesSystem 
            isFullPage={true} 
            vendedores={vendedores} 
            initialTab={initialNotifTab} 
          />
        )
      }

      {
        activeSection === 'tienda' && !showSubsecciones && (
          <TiendaSection
            activeTiendaTab={activeTiendaTab}
            setActiveTiendaTab={setActiveTiendaTab}
            secciones={secciones}
            handleCreateSeccion={handleCreateSeccion}
            handleEditSeccion={handleEditSeccion}
            handleDeleteSeccion={handleDeleteSeccion}
            handleSeccionClick={handleSeccionClick}
            productosDestacados={productosDestacados}
            handleManageProductosDestacados={() => setShowProductosDestacadosDialog(true)}
            setSelectedProduct={setSelectedProduct}
            SeccionCard={SeccionCard}
            ProductoDestacadoCard={ProductoDestacadoCard}
          />
        )
      }

      {
        activeSection === 'tienda' && activeTiendaTab === 'secciones' && showSubsecciones && selectedSeccion && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSubsecciones(false);
                    setSelectedSeccion(null);
                  }}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Volver a Secciones
                </Button>
                <div>
                  <h2 className="text-2xl font-bold">{selectedSeccion.nombre}</h2>
                  <p className="text-gray-600">{subsecciones.length} subsecciones</p>
                </div>
              </div>

              <Button
                onClick={handleCreateSubseccion}
                className="bg-green-500 hover:bg-green-600 text-white"
              >
                <Plus className="mr-2 h-4 w-4" />
                Nueva Subsección
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {subsecciones.map((subseccion) => (
                <SubseccionCard
                  key={subseccion.id}
                  subseccion={subseccion}
                  onEdit={handleEditSubseccion}
                  onDelete={handleDeleteSubseccion}
                  onClick={handleSubseccionClick}
                />
              ))}
            </div>

            {subsecciones.length === 0 && (
              <div className="text-center py-12">
                <div className="mx-auto h-12 w-12 text-gray-400 mb-4">📁</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No hay subsecciones en esta sección
                </h3>
                <p className="text-gray-500 mb-4">
                  Crea subsecciones para organizar mejor tus productos dentro de esta sección
                </p>
                <Button onClick={handleCreateSubseccion} className="bg-green-500 hover:bg-green-600">
                  <Plus className="mr-2 h-4 w-4" />
                  Crear Primera Subsección
                </Button>
              </div>
            )}
          </div>
        )
      }

      {/* Vista de productos de una subsección */}
      {
        activeSection === 'subseccion-productos' && selectedSubseccion && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <Button
                  variant="outline"
                  onClick={handleBackToSubsecciones}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Volver a Subsecciones
                </Button>
                <div>
                  <h2 className="text-2xl font-bold">{selectedSubseccion.nombre}</h2>
                  <p className="text-gray-600">{productosEnSubseccion.length} productos</p>
                </div>
              </div>

              <Button
                onClick={handleManageProductsInSubseccion}
                className="bg-green-500 hover:bg-green-600 text-white"
              >
                <Settings className="mr-2 h-4 w-4" />
                Gestionar Productos
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {productosEnSubseccion.map((producto) => (
                <div
                  key={producto.id}
                  onClick={() => setSelectedProduct(producto)}
                  className="flex items-center p-3 rounded-lg border bg-white hover:bg-gray-50 cursor-pointer"
                >
                  <div className="w-12 h-12 flex-shrink-0 relative mr-4">
                    <Image
                      src={imageErrors[producto.id] ? '/placeholder.svg' : (producto.foto || '/placeholder.svg')}
                      alt={producto.nombre}
                      fill
                      className="rounded-md object-cover"
                      onError={() => {
                        setImageErrors(prev => ({
                          ...prev,
                          [producto.id]: true
                        }));
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {producto.nombre}
                    </h3>
                    <div className="flex flex-wrap gap-x-4 text-sm text-gray-500">
                      <p>Precio: ${Number(producto.precio).toFixed(2)}</p>
                      <p>Cantidad: {calcularCantidadTotal(producto)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {productosEnSubseccion.length === 0 && (
              <div className="text-center py-12">
                <div className="mx-auto h-12 w-12 text-gray-400 mb-4">📦</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No hay productos en esta subsección
                </h3>
                <p className="text-gray-500 mb-4">
                  Usa el botón Gestionar Productos para agregar productos a esta subsección
                </p>
              </div>
            )}
          </div>
        )
      }


      {
        activeSection === 'seccion-productos' && seccionParaProductos && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <Button
                  variant="outline"
                  onClick={() => setActiveSection('tienda')}
                >
                  ← Volver a Secciones
                </Button>
                <div>
                  <h2 className="text-2xl font-bold">{seccionParaProductos.nombre}</h2>
                  <p className="text-gray-600">{productosEnSeccion.length} productos</p>
                </div>
              </div>

              <Button
                onClick={handleManageProductsInSeccion}
                className="bg-green-500 hover:bg-green-600 text-white"
              >
                <Settings className="mr-2 h-4 w-4" />
                Gestionar Productos
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {productosEnSeccion.map((producto) => (
                <div
                  key={producto.id}
                  onClick={() => setSelectedProduct(producto)}
                  className="flex items-center p-3 rounded-lg border bg-white hover:bg-gray-50 cursor-pointer"
                >
                  <div className="w-12 h-12 flex-shrink-0 relative mr-4">
                    <Image
                      src={imageErrors[producto.id] ? '/placeholder.svg' : (producto.foto || '/placeholder.svg')}
                      alt={producto.nombre}
                      fill
                      className="rounded-md object-cover"
                      onError={() => {
                        setImageErrors(prev => ({
                          ...prev,
                          [producto.id]: true
                        }));
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {producto.nombre}
                    </h3>
                    <div className="flex flex-wrap gap-x-4 text-sm text-gray-500">
                      <p>Precio: ${Number(producto.precio).toFixed(2)}</p>
                      <p>Cantidad: {calcularCantidadTotal(producto)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {productosEnSeccion.length === 0 && (
              <div className="text-center py-12">
                <div className="mx-auto h-12 w-12 text-gray-400 mb-4">📦</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No hay productos en esta sección
                </h3>
                <p className="text-gray-500 mb-4">
                  Usa el botón Gestionar Productos para agregar productos a esta sección
                </p>
              </div>
            )}
          </div>
        )
      }



      <Dialog open={showMassDeliveryDialog} onOpenChange={setShowMassDeliveryDialog}>
        <DialogContent className="max-w-[95vw] w-full md:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Entrega Masiva</DialogTitle>
          </DialogHeader>
          {massDeliveryStep === 1 ? (
            <div className="space-y-4">
              <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-2">
                {vendedores.map((vendedor) => (
                  <div key={vendedor.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded">
                    <Checkbox
                      id={`vendor-${vendedor.id}`}
                      checked={selectedVendors.includes(vendedor.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedVendors([...selectedVendors, vendedor.id])
                        } else {
                          setSelectedVendors(selectedVendors.filter(id => id !== vendedor.id))
                        }
                      }}
                    />
                    <label htmlFor={`vendor-${vendedor.id}`} className="flex-grow cursor-pointer">
                      {vendedor.nombre}
                    </label>
                  </div>
                ))}
              </div>
              <div className="sticky bottom-0 pt-2 bg-white">
                <Button
                  onClick={() => setMassDeliveryStep(2)}
                  disabled={selectedVendors.length === 0}
                  className="w-full"
                >
                  Siguiente
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Input
                placeholder="Buscar productos..."
                value={productSearchTerm}
                onChange={(e) => setProductSearchTerm(e.target.value)}
              />
              <div className="max-h-[55vh] overflow-y-auto space-y-2 pr-2">
                {filteredInventarioForMassDelivery.map((producto) => (
                  <div key={producto.id} className="flex flex-col p-3 border rounded-lg bg-white">
                    <div className="flex items-start gap-3">
                      <div className="flex items-center h-5">
                        <Checkbox
                          id={`product-${producto.id}`}
                          checked={!!selectedProducts[producto.id]}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedProducts((prev) => ({
                                ...prev,
                                [producto.id]: {
                                  cantidad: 0,
                                  parametros: producto.tiene_parametros ? {} : undefined,
                                },
                              }));
                            } else {
                              setSelectedProducts((prev) => {
                                const { [producto.id]: _, ...rest } = prev;
                                return rest;
                              });
                            }
                          }}
                        />
                      </div>

                      <div className="w-16 h-16 relative rounded-md overflow-hidden flex-shrink-0">
                        <Image
                          src={producto.foto || '/placeholder.svg'}
                          alt={producto.nombre}
                          fill
                          className="object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <label htmlFor={`product-${producto.id}`} className="font-medium text-sm block">
                          {producto.nombre}
                        </label>
                        <div className="text-xs text-gray-600 mt-1 space-y-1">
                          <p>Precio: ${producto.precio}</p>
                          <p>Disponible: {producto.cantidad}</p>
                        </div>
                      </div>
                    </div>

                    {selectedProducts[producto.id] && (
                      <div className="mt-3 pl-8 space-y-3">
                        {!producto.tiene_parametros ? (
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 flex-shrink-0">Cantidad:</label>
                            <Input
                              type="number"
                              value={selectedProducts[producto.id]?.cantidad || ''}
                              onChange={(e) =>
                                setSelectedProducts((prev) => ({
                                  ...prev,
                                  [producto.id]: {
                                    ...prev[producto.id],
                                    cantidad: parseInt(e.target.value, 10) || 0,
                                  },
                                }))
                              }
                              className="w-24 h-8"
                              min={1}
                              max={producto.cantidad}
                            />
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {producto.parametros?.map((parametro) => (
                              <div key={parametro.nombre} className="flex items-center gap-2">
                                <label className="text-sm text-gray-600 flex-1">
                                  {parametro.nombre}:
                                  <span className="text-xs text-gray-500 ml-1">
                                    (Máx: {parametro.cantidad})
                                  </span>
                                </label>
                                <Input
                                  type="number"
                                  value={selectedProducts[producto.id]?.parametros?.[parametro.nombre] || ''}
                                  onChange={(e) => {
                                    const value = parseInt(e.target.value, 10) || 0;
                                    setSelectedProducts((prev) => ({
                                      ...prev,
                                      [producto.id]: {
                                        ...prev[producto.id],
                                        parametros: {
                                          ...prev[producto.id]?.parametros,
                                          [parametro.nombre]: value,
                                        },
                                      },
                                    }));
                                  }}
                                  className="w-24 h-8"
                                  min={0}
                                  max={parametro.cantidad}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="sticky bottom-0 pt-2 bg-white flex justify-between space-x-2">
                <Button variant="outline" onClick={() => setMassDeliveryStep(1)}>
                  Atrás
                </Button>
                <Button
                  onClick={handleMassDelivery}
                  disabled={Object.keys(selectedProducts).length === 0}
                >
                  Entregar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>


      <Dialog open={showRegisterModal} onOpenChange={setShowRegisterModal}>
        <DialogContent className="sm:max-w-[400px] p-0 border-none rounded-2xl shadow-2xl overflow-hidden">
          <DialogHeader className="p-6 bg-white border-b">
            <DialogTitle className="text-xl font-black text-gray-800 uppercase tracking-tight">Nuevo Usuario</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-6">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase tracking-widest">Nombre Completo</label>
                <Input
                  name="nombre"
                  value={newUser.nombre}
                  onChange={handleInputChange}
                  placeholder="Ej: Juan Pérez"
                  className="h-12 bg-gray-50 border-gray-100 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase tracking-widest">Contraseña</label>
                <Input
                  name="password"
                  type="password"
                  value={newUser.password}
                  onChange={handleInputChange}
                  placeholder="••••••••"
                  className="h-12 bg-gray-50 border-gray-100 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase tracking-widest">Teléfono</label>
                <Input
                  name="telefono"
                  value={newUser.telefono}
                  onChange={handleInputChange}
                  placeholder="+53 5..."
                  className="h-12 bg-gray-50 border-gray-100 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase tracking-widest">Rol del Sistema</label>
                <Select onValueChange={handleRoleChange} value={newUser.rol}>
                  <SelectTrigger className="h-12 bg-gray-50 border-gray-100 rounded-xl font-bold">
                    <SelectValue placeholder="Seleccionar rol" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-gray-100">
                    <SelectItem value="Almacen" className="font-bold py-3">Administrador Almacén</SelectItem>
                    <SelectItem value="Vendedor" className="font-bold py-3">Vendedor / Punto Venta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button 
              onClick={handleRegisterUser}
              className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black uppercase tracking-widest shadow-lg shadow-blue-100 transition-all active:scale-95"
            >
              Registrar Usuario
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddProductModal} onOpenChange={setShowAddProductModal}>
        <DialogContent className="sm:max-w-[450px] max-h-[90vh] overflow-y-auto p-0 border-none rounded-2xl shadow-2xl">
          <DialogHeader className="p-6 bg-white sticky top-0 z-10 border-b">
            <DialogTitle className="text-xl font-black text-gray-800 uppercase tracking-tight">Agregar Nuevo Producto</DialogTitle>
          </DialogHeader>
          
          <div className="p-6 space-y-6 pb-24">
            {/* SECCIÓN 1: INFORMACIÓN BÁSICA */}
            <FormSection title="Información Básica" icon={Plus}>
              <div>
                <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase">Nombre del Producto</label>
                <Input
                  name="nombre"
                  value={newProduct.nombre}
                  onChange={handleProductInputChange}
                  placeholder="Ej: Camiseta Oversize"
                  className="bg-white border-gray-200"
                />
                {verificandoNombre && <p className="text-[10px] text-blue-500 mt-1 font-bold">Verificando nombre...</p>}
                {!verificandoNombre && nombreExiste && <p className="text-[10px] text-red-500 mt-1 font-bold">Este nombre ya existe</p>}
              </div>

              <div>
                <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase">Descripción</label>
                <Textarea
                  name="descripcion"
                  value={newProduct.descripcion || ''}
                  onChange={handleProductInputChange}
                  placeholder="Detalles del producto..."
                  className="min-h-[80px] bg-white text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase">Foto Principal</label>
                <div className="bg-white p-2 border rounded-xl border-dashed">
                  <ImageUpload
                    id="producto-foto-principal"
                    value={newProduct.foto}
                    onChange={(url) => setNewProduct(prev => ({ ...prev, foto: url }))}
                    disabled={false}
                  />
                </div>
              </div>
            </FormSection>

            {/* SECCIÓN 2: PRECIOS Y COSTOS */}
            <FormSection title="Precios y Costos" icon={Percent}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black mb-1.5 block text-green-700 uppercase">Precio Venta ($)</label>
                  <Input
                    name="precio"
                    type="number"
                    value={newProduct.precio}
                    onChange={handleProductInputChange}
                    className="bg-white border-green-100 font-bold text-green-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black mb-1.5 block text-red-700 uppercase">Precio Compra ($)</label>
                  <Input
                    name="precioCompra"
                    type="number"
                    value={newProduct.precioCompra}
                    onChange={handleProductInputChange}
                    className="bg-white border-red-100"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200 space-y-3">
                <p className="text-[10px] font-black text-blue-600 uppercase">Opciones en USD (Opcional)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="text-[10px] uppercase text-gray-400 font-bold">Tasa USD Hoy</label>
                    <Input
                      name="valorCompraUSD"
                      type="number"
                      value={newProduct.valorCompraUSD || ''}
                      onChange={handleProductInputChange}
                      className="bg-white h-9"
                      placeholder="Precio del USD"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-gray-400 font-bold">Costo USD</label>
                    <Input
                      name="precioCompraUSD"
                      type="number"
                      value={newProduct.precioCompraUSD || ''}
                      onChange={handleProductInputChange}
                      className="bg-white h-8 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-gray-400 font-bold">Venta USD</label>
                    <Input
                      name="precioVentaUSD"
                      type="number"
                      value={newProduct.precioVentaUSD || ''}
                      onChange={handleProductInputChange}
                      className="bg-white h-8 text-xs"
                    />
                  </div>
                </div>
              </div>
            </FormSection>

            {/* SECCIÓN 3: INVENTARIO Y VARIANTES */}
            <FormSection title="Inventario" icon={ChevronDown}>
              <div className="flex items-center justify-between bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                <label htmlFor="tieneParametros" className="text-sm font-black text-blue-900 cursor-pointer uppercase tracking-tighter">¿Tiene Variantes?</label>
                <Checkbox
                  id="tieneParametros"
                  checked={newProduct.tieneParametros}
                  onCheckedChange={(checked) => {
                    setNewProduct(prev => ({
                      ...prev,
                      tieneParametros: checked as boolean,
                      parametros: checked ? [{ nombre: '', cantidad: 0 }] : []
                    }));
                  }}
                  className="h-6 w-6 border-blue-300 data-[state=checked]:bg-blue-600"
                />
              </div>

              {!newProduct.tieneParametros ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black mb-1.5 block text-gray-500 uppercase">Stock Inicial</label>
                    <Input
                      name="cantidad"
                      type="number"
                      value={newProduct.cantidad}
                      onChange={handleProductInputChange}
                      className="bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black mb-1.5 block text-orange-600 uppercase">Alerta Mínimo</label>
                    <Input
                      name="stock_minimo"
                      type="number"
                      value={newProduct.stock_minimo || ''}
                      onChange={handleProductInputChange}
                      className="bg-white border-orange-100"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="max-h-[350px] overflow-y-auto pr-2 space-y-4">
                    {newProduct.parametros.map((param, index) => (
                      <div key={index} className="relative p-4 bg-white border rounded-2xl shadow-sm space-y-3">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute -top-2 -right-2 h-7 w-7 bg-red-50 text-red-500 rounded-full border shadow-sm"
                          onClick={() => {
                            const newParametros = newProduct.parametros.filter((_, i) => i !== index);
                            setNewProduct(prev => ({ ...prev, parametros: newParametros }));
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                        
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2">
                            <label className="text-[10px] text-gray-400 font-black uppercase mb-1 block">Variante</label>
                            <Input
                              value={param.nombre}
                              onChange={(e) => {
                                const newParametros = [...newProduct.parametros];
                                newParametros[index].nombre = e.target.value;
                                setNewProduct(prev => ({ ...prev, parametros: newParametros }));
                              }}
                              placeholder="Ej: M / Azul"
                              className="h-10"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-gray-400 font-black uppercase mb-1 block">Cant.</label>
                            <Input
                              type="number"
                              value={param.cantidad}
                              onChange={(e) => {
                                const newParametros = [...newProduct.parametros];
                                newParametros[index].cantidad = parseInt(e.target.value) || 0;
                                setNewProduct(prev => ({ ...prev, parametros: newParametros }));
                              }}
                              className="h-10"
                            />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-gray-50 flex gap-2 items-end">
                          <div className="flex-1">
                            <label className="text-[10px] text-gray-400 font-black uppercase mb-1 block">Código</label>
                            <Input
                              value={param.codigo_barras || ''}
                              onChange={(e) => {
                                const newParametros = [...newProduct.parametros];
                                newParametros[index].codigo_barras = e.target.value;
                                setNewProduct(prev => ({ ...prev, parametros: newParametros }));
                              }}
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="h-8 text-[10px] font-bold"
                            onClick={() => {
                              const random = Math.floor(Math.random() * 900000000000) + 100000000000;
                              const newParametros = [...newProduct.parametros];
                              newParametros[index].codigo_barras = random.toString();
                              setNewProduct(prev => ({ ...prev, parametros: newParametros }));
                            }}
                          >
                            GEN
                          </Button>
                        </div>

                        <div className="pt-2">
                          <label className="text-[10px] text-gray-400 font-black uppercase mb-2 block text-center">Foto Opcional</label>
                          <ImageUpload
                            id={`param-foto-${index}`}
                            value={param.foto || ''}
                            onChange={(url) => {
                              const newParametros = [...newProduct.parametros];
                              newParametros[index].foto = url;
                              setNewProduct(prev => ({ ...prev, parametros: newParametros }));
                            }}
                            disabled={false}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setNewProduct(prev => ({
                        ...prev,
                        parametros: [...prev.parametros, { nombre: '', cantidad: 0, foto: '' }]
                      }));
                    }}
                    className="w-full border-dashed border-2 py-6 text-blue-600 hover:bg-blue-50 rounded-xl"
                  >
                    + Añadir Variante
                  </Button>
                </div>
              )}
            </FormSection>

            {/* SECCIÓN 4: AVANZADO */}
            <FormSection title="Avanzado" icon={Scan}>
              <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                <div>
                  <label className="text-[10px] font-black mb-3 block text-gray-600 uppercase tracking-widest">Código Maestro</label>
                  <div className="flex gap-2">
                    <Input
                      name="codigo_barras"
                      value={newProduct.codigo_barras}
                      onChange={handleProductInputChange}
                      placeholder="Escanea o genera"
                      className="font-mono bg-gray-50"
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={generarBarcodeAleatorio}
                    >
                      GEN
                    </Button>
                  </div>
                  {barcodeExiste && (
                    <p className="text-xs text-red-500 font-bold mt-1.5 flex items-center gap-1">
                      ⚠️ Este código de barras ya está registrado en otro producto.
                    </p>
                  )}
                  <Button 
                    type="button" 
                    className="w-full mt-3 bg-blue-600 hover:bg-blue-700 h-12 rounded-xl"
                    onClick={() => setShowBarcodeScannerAdd(true)}
                  >
                    <Scan className="mr-2 h-5 w-5" />
                    Escanear Cámara
                  </Button>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <label htmlFor="tiene_vencimiento" className="text-sm font-black text-gray-700 cursor-pointer uppercase tracking-tighter">Control de Vencimiento</label>
                    <Checkbox
                      id="tiene_vencimiento"
                      checked={newProduct.tiene_vencimiento}
                      onCheckedChange={(checked) => {
                        handleProductInputChange({ target: { name: 'tiene_vencimiento', checked: checked as boolean } } as any);
                      }}
                    />
                  </div>
                  {newProduct.tiene_vencimiento && (
                    <Input
                      name="fecha_vencimiento"
                      type="date"
                      value={newProduct.fecha_vencimiento}
                      onChange={handleProductInputChange}
                      className="bg-white"
                    />
                  )}
                </div>
              </div>
            </FormSection>
          </div>

          <div className="fixed bottom-6 left-6 right-6 z-[60] sm:relative sm:bottom-0 sm:left-0 sm:right-0 sm:p-6 sm:bg-white sm:border-t">
            <Button
              onClick={handleAddProduct}
              disabled={isLoading || nombreExiste || verificandoNombre || barcodeExiste || verificandoBarcode}
              className="w-full h-14 bg-black text-white rounded-2xl font-black uppercase tracking-widest shadow-2xl active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : verificandoNombre || verificandoBarcode ? (
                'Verificando...'
              ) : barcodeExiste ? (
                'Código Duplicado'
              ) : (
                'Crear Producto'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <BarcodeScanner 
        open={showBarcodeScannerAdd}
        onClose={() => setShowBarcodeScannerAdd(false)}
        onScan={(barcode) => {
          setNewProduct(prev => ({ ...prev, codigo_barras: barcode }));
          setShowBarcodeScannerAdd(false);
          toast({
            title: "Escaneado",
            description: `Código detectado: ${barcode}`,
          });
        }}
      />




      <AlertDialog open={mermaToDelete !== null} onOpenChange={(open) => !open && setMermaToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setMermaToDelete(null)}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteMerma}
              className="bg-red-500 hover:bg-red-600"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SeccionDialog
        seccion={selectedSeccion}
        isOpen={showSeccionDialog}
        onClose={() => setShowSeccionDialog(false)}
        onSave={handleSaveSeccion}
        isEditing={isEditingSeccion}
      />

      <ProductSelectionDialog
        isOpen={showProductSelectionDialog}
        onClose={() => setShowProductSelectionDialog(false)}
        allProductos={inventario.filter(producto =>
          seccionParaProductos ? producto.seccion_id === seccionParaProductos.id : true
        )} // Solo productos de la sección actual
        currentProductos={productosEnSeccion}
        onProductosSelected={handleSaveProductSelection}
        seccionId={seccionParaProductos?.id} // Pasar el ID de la sección
      />


      <ProductosDestacadosSelectionDialog
        isOpen={showProductosDestacadosDialog}
        onClose={() => setShowProductosDestacadosDialog(false)}
        productos={inventario}
        productosDestacados={productosDestacados}
        onSave={handleSaveProductosDestacados}
      />


      {
        selectedProduct && (
          <ProductDialog
            product={{ ...selectedProduct, foto: selectedProduct.foto || '' }}
            onClose={() => setSelectedProduct(null)}
            vendedores={vendedores}
            onEdit={handleEditProduct}
            onDelete={handleDeleteProduct}
            onDeliver={handleProductDelivery}
            onMerma={handleAlmacenProductMerma}
            getVendorProducts={getVendorProducts} // NUEVA PROP AGREGADA
          />
        )
      }


      {
        vendedorSeleccionado && (
          <VendorDialog
            vendor={vendedorSeleccionado}
            almacen={inventario}
            onClose={() => setVendedorSeleccionado(null)}
            onEdit={handleEditVendedor}
            productos={productosVendedor}
            ventas={ventasVendedor}
            ventasSemanales={ventasSemanales}
            ventasDiarias={ventasDiarias}
            transacciones={transacciones}
            onLoadAllTransacciones={handleLoadAllTransacciones}
            onProductReduce={handleReduceVendorProduct}
            onDeleteSale={deleteSale}
            onProductMerma={handleProductMerma}
            vendedores={vendedores}
            onProductTransfer={handleProductTransfer}
            onDeleteVendorData={handleDeleteVendorData}
            onDeleteVendor={handleDeleteVendor}
            onUpdateProductQuantity={handleUpdateProductQuantity}
          />
        )
      }

      {/* Diálogos para subsecciones */}
      <SubseccionDialog
        subseccion={selectedSubseccion}
        isOpen={showSubseccionDialog}
        onClose={() => setShowSubseccionDialog(false)}
        onSave={handleSaveSubseccion}
        isEditing={isEditingSubseccion}
        secciones={secciones}
        seccionId={selectedSeccion?.id || ''} // ← AGREGAR ESTA LÍNEA
      />



      <ProductSelectionForSubseccionDialog
        isOpen={showProductSelectionForSubseccionDialog}
        onClose={() => setShowProductSelectionForSubseccionDialog(false)}
        productos={inventario.filter(p => p.seccion_id === selectedSubseccion?.seccion_id)}
        productosEnSubseccion={productosEnSubseccion}
        subseccion={selectedSubseccion}
        onSave={handleSaveProductSelectionForSubseccion}
      />
    </div >
  )
} 