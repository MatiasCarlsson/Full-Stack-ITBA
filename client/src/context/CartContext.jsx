// context/CartContext.jsx
// Contexto global del carrito de compras y notificaciones toast
// Elimina el prop-drilling en la aplicación y optimiza re-renders

import { createContext, useContext, useState, useMemo, useCallback, useEffect, useRef } from 'react';

const CartContext = createContext(null);

// El carrito se guarda en el navegador de cada visitante, así sobrevive a recargas
// y cada persona ve el suyo (no depende del servidor ni del localhost).
const CLAVE_CARRITO = 'hermanos-jota-carrito';

function leerCarritoGuardado() {
  try {
    const crudo = window.localStorage.getItem(CLAVE_CARRITO);
    const datos = crudo ? JSON.parse(crudo) : [];
    if (!Array.isArray(datos)) return [];
    return datos.filter(
      (item) => item && (item._id || item.id) && Number.isFinite(item.cantidad) && item.cantidad > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [carrito, setCarrito] = useState(leerCarritoGuardado);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [toastMensaje, setToastMensaje] = useState(null);

  const timerToast = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
    } catch {
      // Almacenamiento lleno o bloqueado: el carrito sigue funcionando en memoria.
    }
  }, [carrito]);

  // Si otra pestaña modifica el carrito, esta se sincroniza.
  useEffect(() => {
    const alCambiar = (e) => {
      if (e.key === CLAVE_CARRITO) setCarrito(leerCarritoGuardado());
    };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, []);

  useEffect(() => () => clearTimeout(timerToast.current), []);

  const mostrarToast = useCallback((mensaje) => {
    setToastMensaje(mensaje);
    clearTimeout(timerToast.current);
    timerToast.current = setTimeout(() => setToastMensaje(null), 2500);
  }, []);

  const agregarAlCarrito = useCallback((producto, cantidad = 1) => {
    const qty = typeof cantidad === 'number' && cantidad > 0 ? cantidad : 1;
    const productoId = producto._id || producto.id;

    setCarrito((prev) => {
      const tope = producto.stock > 0 ? producto.stock : Infinity;
      const existe = prev.find((item) => (item._id || item.id) === productoId);
      if (existe) {
        return prev.map((item) =>
          (item._id || item.id) === productoId
            ? { ...item, cantidad: Math.min(item.cantidad + qty, tope) }
            : item
        );
      }
      return [...prev, { ...producto, cantidad: Math.min(qty, tope) }];
    });

    mostrarToast(
      qty > 1
        ? `${qty}x "${producto.nombre}" agregados al carrito`
        : `"${producto.nombre}" agregado al carrito`
    );
  }, [mostrarToast]);

  const modificarCantidad = useCallback((id, delta) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if ((item._id || item.id) === id) {
            const tope = item.stock > 0 ? item.stock : Infinity;
            const nuevaCantidad = Math.min(item.cantidad + delta, tope);
            return nuevaCantidad > 0 ? { ...item, cantidad: nuevaCantidad } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  }, []);

  const eliminarDelCarrito = useCallback((id) => {
    setCarrito((prev) => prev.filter((item) => (item._id || item.id) !== id));
  }, []);

  const vaciarCarrito = useCallback(() => {
    setCarrito([]);
  }, []);

  const abrirCarrito = useCallback(() => {
    setCarritoAbierto(true);
  }, []);

  const cerrarCarrito = useCallback(() => {
    setCarritoAbierto(false);
  }, []);

  const finalizarCompra = useCallback(() => {
    alert(
      '¡Muchas gracias por tu pedido en Hermanos Jota!\n\nCoordinaremos la entrega de tus piezas y los detalles de pago a la brevedad.'
    );
    setCarrito([]);
    setCarritoAbierto(false);
  }, []);

  const cantidadCarrito = useMemo(() => {
    return carrito.reduce((total, item) => total + item.cantidad, 0);
  }, [carrito]);

  const value = useMemo(() => ({
    carrito,
    carritoAbierto,
    cantidadCarrito,
    toastMensaje,
    abrirCarrito,
    cerrarCarrito,
    agregarAlCarrito,
    modificarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    finalizarCompra,
    mostrarToast,
  }), [
    carrito,
    carritoAbierto,
    cantidadCarrito,
    toastMensaje,
    abrirCarrito,
    cerrarCarrito,
    agregarAlCarrito,
    modificarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    finalizarCompra,
    mostrarToast,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart debe ser utilizado dentro de un CartProvider');
  }
  return context;
}
