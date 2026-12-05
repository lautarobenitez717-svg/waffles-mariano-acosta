"use client";

import { useState, useEffect } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  onSnapshot,
} from "firebase/firestore";

// Horario automático del local (formato 24hs)
const HORA_APERTURA = 10;
const HORA_CIERRE = 23;

const PRODUCTOS = [
  {
    id: 1,
    nombre: "Waffle Dulce de Leche y Banana",
    descripcion: "Waffle recién hecho con abundante dulce de leche, rodajas de banana y salsa de chocolate.",
    precio: 6500,
    categoria: "Waffles Dulces",
  },
  {
    id: 2,
    nombre: "Waffle Oreo & Nutella",
    descripcion: "Nutella, crema chantilly, galletitas Oreo trituradas y lluvia de chocolate.",
    precio: 7800,
    categoria: "Waffles Dulces",
  },
  {
    id: 3,
    nombre: "Waffle Frutilla y Crema",
    descripcion: "Frutillas frescas, crema batida y salsa de frutos rojos.",
    precio: 7200,
    categoria: "Waffles Dulces",
  },
  {
    id: 4,
    nombre: "Waffle Jamón y Queso",
    descripcion: "Masa neutra crocante con jamón cocido natural y queso fundido.",
    precio: 6800,
    categoria: "Waffles Salados",
  },
  {
    id: 5,
    nombre: "Waffle Cheddar y Panceta",
    descripcion: "Queso cheddar tibio, panceta crocante y verdeo.",
    precio: 7500,
    categoria: "Waffles Salados",
  },
  {
    id: 6,
    nombre: "Licuado de Frutilla / Banana",
    descripcion: "Vaso grande de 500ml, con agua o leche.",
    precio: 3800,
    categoria: "Bebidas",
  },
  {
    id: 7,
    nombre: "Café con Leche / Latte",
    descripcion: "Café recién molido, opción frío o caliente.",
    precio: 3200,
    categoria: "Bebidas",
  },
];

const CATEGORIAS = ["Todos", "Waffles Dulces", "Waffles Salados", "Bebidas"];

function verificarHorario() {
  const horaActual = new Date().getHours();
  if (HORA_APERTURA < HORA_CIERRE) {
    return horaActual >= HORA_APERTURA && horaActual < HORA_CIERRE;
  } else {
    return horaActual >= HORA_APERTURA || horaActual < HORA_CIERRE;
  }
}

export default function MenuPage() {
  const [enHorario, setEnHorario] = useState(true);
  const [abiertoManual, setAbiertoManual] = useState(true);
  const [mesa, setMesa] = useState("1");
  const [categoriaActiva, setCategoriaActiva] = useState("Todos");
  const [carrito, setCarrito] = useState([]);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [pedidoEnviado, setPedidoEnviado] = useState(false);

  const estaAbierto = enHorario && abiertoManual;

  useEffect(() => {
    // Lee el número de mesa desde la URL (ej: ?mesa=4)
    const params = new URLSearchParams(window.location.search);
    const mesaUrl = params.get("mesa");
    if (mesaUrl) setMesa(mesaUrl);

    // Chequea el horario automático cada minuto
    setEnHorario(verificarHorario());
    const intervalo = setInterval(() => {
      setEnHorario(verificarHorario());
    }, 60000);

    // Escucha en tiempo real si el mostrador pausó los pedidos
    const unsubEstado = onSnapshot(doc(db, "config", "estado"), (snap) => {
      if (snap.exists()) {
        setAbiertoManual(snap.data().abierto ?? true);
      }
    });

    return () => {
      clearInterval(intervalo);
      unsubEstado();
    };
  }, []);

  const productosFiltrados =
    categoriaActiva === "Todos"
      ? PRODUCTOS
      : PRODUCTOS.filter((p) => p.categoria === categoriaActiva);

  const agregarAlCarrito = (producto) => {
    if (!estaAbierto) return;
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const quitarDelCarrito = (id) => {
    setCarrito((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, cantidad: item.cantidad - 1 } : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const obtenerCantidad = (id) => {
    const item = carrito.find((i) => i.id === id);
    return item ? item.cantidad : 0;
  };

  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const totalPrecio = carrito.reduce(
    (acc, item) => acc + item.precio * item.cantidad,
    0
  );

  const confirmarPedido = async () => {
    if (!estaAbierto || carrito.length === 0 || enviando) return;
    setEnviando(true);
    try {
      await addDoc(collection(db, "pedidos"), {
        mesa: mesa,
        items: carrito.map((i) => ({
          id: i.id,
          nombre: i.nombre,
          cantidad: i.cantidad,
          precio: i.precio,
        })),
        total: totalPrecio,
        estado: "pendiente",
        creadoEn: serverTimestamp(),
      });

      setPedidoEnviado(true);
      setCarrito([]);
      setTimeout(() => {
        setMostrarCarrito(false);
        setPedidoEnviado(false);
      }, 2500);
    } catch (error) {
      console.error("Error al enviar pedido:", error);
      alert("Hubo un error al enviar el pedido. Intentá de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  const formatoHora = (h) => `${String(h).padStart(2, "0")}:00`;

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 pb-28">
      {/* Encabezado */}
      <header className="bg-black text-white px-4 py-4 sticky top-0 z-10 shadow-md border-b-2 border-emerald-600">
        <div className="max-w-md mx-auto flex justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Waffles Mariano Acosta"
              className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 bg-white"
            />
            <div>
              <h1 className="text-base font-extrabold tracking-wide uppercase leading-tight">
                Waffles Mariano Acosta
              </h1>
              <p className="text-xs text-zinc-400">Menú Digital • Mesa {mesa}</p>
            </div>
          </div>
          <span
            className={`text-xs px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${
              estaAbierto
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : "bg-red-500/20 text-red-400 border border-red-500/30"
            }`}
          >
            {estaAbierto ? "Abierto" : "Cerrado"}
          </span>
        </div>
      </header>

      {/* Aviso de cerrado */}
      {!estaAbierto && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3">
          <p className="max-w-md mx-auto text-xs text-red-700 text-center font-medium">
            {!abiertoManual
              ? "⏸️ Los pedidos están pausados temporalmente desde el mostrador."
              : `🕒 El local está cerrado. Horario de pedidos: ${formatoHora(HORA_APERTURA)} a ${formatoHora(HORA_CIERRE)} hs.`}
          </p>
        </div>
      )}

      {/* Filtros de categoría */}
      <div className="max-w-md mx-auto px-4 py-4 flex gap-2 overflow-x-auto">
        {CATEGORIAS.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoriaActiva(cat)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition ${
              categoriaActiva === cat
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Lista de productos */}
      <main className="max-w-md mx-auto px-4 space-y-3">
        {productosFiltrados.map((producto) => {
          const cantidad = obtenerCantidad(producto.id);
          return (
            <div
              key={producto.id}
              className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs flex justify-between items-center gap-4"
            >
              <div className="flex-1">
                <h2 className="font-bold text-base text-zinc-900">
                  {producto.nombre}
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                  {producto.descripcion}
                </p>
                <p className="font-extrabold text-emerald-700 mt-2">
                  ${producto.precio.toLocaleString("es-AR")}
                </p>
              </div>

              <div>
                {!estaAbierto ? (
                  <button
                    disabled
                    className="bg-zinc-200 text-zinc-400 text-sm font-medium px-4 py-2 rounded-xl cursor-not-allowed"
                  >
                    Cerrado
                  </button>
                ) : cantidad === 0 ? (
                  <button
                    onClick={() => agregarAlCarrito(producto)}
                    className="bg-black text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-zinc-800 active:scale-95 transition"
                  >
                    + Agregar
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-zinc-100 rounded-xl p-1">
                    <button
                      onClick={() => quitarDelCarrito(producto.id)}
                      className="w-8 h-8 flex items-center justify-center bg-white rounded-lg font-bold shadow-xs"
                    >
                      -
                    </button>
                    <span className="w-5 text-center font-bold text-sm">
                      {cantidad}
                    </span>
                    <button
                      onClick={() => agregarAlCarrito(producto)}
                      className="w-8 h-8 flex items-center justify-center bg-emerald-600 text-white rounded-lg font-bold shadow-xs"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </main>

      {/* Barra flotante inferior */}
      {estaAbierto && totalItems > 0 && (
        <div className="fixed bottom-4 left-0 right-0 px-4 z-20">
          <button
            onClick={() => setMostrarCarrito(true)}
            className="max-w-md mx-auto w-full bg-black text-white p-4 rounded-2xl shadow-xl border border-emerald-500/40 flex justify-between items-center active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-3">
              <span className="bg-emerald-500 text-black font-extrabold text-xs w-6 h-6 rounded-full flex items-center justify-center">
                {totalItems}
              </span>
              <span className="font-semibold text-sm">Ver mi pedido</span>
            </div>
            <span className="font-bold text-emerald-400">
              ${totalPrecio.toLocaleString("es-AR")}
            </span>
          </button>
        </div>
      )}

      {/* Modal del carrito */}
      {mostrarCarrito && (
        <div className="fixed inset-0 bg-black/60 z-30 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto">
            {pedidoEnviado ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-4xl">✅</p>
                <h3 className="text-xl font-bold">¡Pedido enviado!</h3>
                <p className="text-sm text-zinc-500">
                  Ya estamos preparando tus waffles para la Mesa {mesa}.
                </p>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold">Tu pedido • Mesa {mesa}</h3>
                  <button
                    onClick={() => setMostrarCarrito(false)}
                    className="text-zinc-400 hover:text-zinc-700 text-xl font-bold px-2"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3 divide-y divide-zinc-100">
                  {carrito.map((item) => (
                    <div
                      key={item.id}
                      className="pt-3 flex justify-between items-center"
                    >
                      <div>
                        <p className="font-semibold text-sm">{item.nombre}</p>
                        <p className="text-xs text-zinc-500">
                          ${(item.precio * item.cantidad).toLocaleString("es-AR")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => quitarDelCarrito(item.id)}
                          className="w-7 h-7 bg-zinc-100 rounded-lg font-bold"
                        >
                          -
                        </button>
                        <span className="text-sm font-bold w-4 text-center">
                          {item.cantidad}
                        </span>
                        <button
                          onClick={() => agregarAlCarrito(item)}
                          className="w-7 h-7 bg-emerald-600 text-white rounded-lg font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-200 flex justify-between items-center text-lg font-extrabold">
                  <span>Total</span>
                  <span className="text-emerald-700">
                    ${totalPrecio.toLocaleString("es-AR")}
                  </span>
                </div>

                <button
                  onClick={confirmarPedido}
                  disabled={enviando}
                  className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-400 text-white font-bold py-3.5 rounded-xl transition"
                >
                  {enviando ? "Enviando..." : "Confirmar pedido"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}