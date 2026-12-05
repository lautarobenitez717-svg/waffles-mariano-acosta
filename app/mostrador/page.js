"use client";

import { useState, useEffect } from "react";
import { db } from "../../firebase";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
} from "firebase/firestore";

const ESTADOS = {
  pendiente: { label: "Pendiente", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  preparando: { label: "Preparando", color: "bg-sky-500/20 text-sky-300 border-sky-500/40" },
  listo: { label: "Listo", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
};

export default function MostradorPage() {
  const [pedidos, setPedidos] = useState([]);
  const [abiertoManual, setAbiertoManual] = useState(true);

  useEffect(() => {
    // Escucha pedidos en tiempo real
    const q = query(collection(db, "pedidos"), orderBy("creadoEn", "desc"));
    const unsubPedidos = onSnapshot(q, (snapshot) => {
      const lista = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setPedidos(lista);
    });

    // Escucha el estado manual del local
    const unsubEstado = onSnapshot(doc(db, "config", "estado"), (snap) => {
      if (snap.exists()) {
        setAbiertoManual(snap.data().abierto ?? true);
      }
    });

    return () => {
      unsubPedidos();
      unsubEstado();
    };
  }, []);

  const cambiarEstadoPedido = async (id, nuevoEstado) => {
    await updateDoc(doc(db, "pedidos", id), { estado: nuevoEstado });
  };

  const eliminarPedido = async (id) => {
    await deleteDoc(doc(db, "pedidos", id));
  };

  const alternarLocal = async () => {
    await setDoc(doc(db, "config", "estado"), { abierto: !abiertoManual });
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Encabezado del mostrador */}
        <header className="flex flex-wrap justify-between items-center gap-4 pb-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Waffles Mariano Acosta"
              className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 bg-white"
            />
            <div>
              <h1 className="text-xl font-extrabold uppercase tracking-wide">
                Panel Mostrador • Waffles Mariano Acosta
              </h1>
              <p className="text-xs text-zinc-400">
                Pedidos entrantes en tiempo real ({pedidos.length})
              </p>
            </div>
          </div>

          <button
            onClick={alternarLocal}
            className={`px-4 py-2.5 rounded-xl font-bold text-sm transition cursor-pointer ${
              abiertoManual
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-red-600 hover:bg-red-700 text-white"
            }`}
          >
            {abiertoManual ? "🟢 Recibiendo pedidos (Pausar)" : "🔴 Pedidos pausados (Reanudar)"}
          </button>
        </header>

        {/* Lista de comandas */}
        {pedidos.length === 0 ? (
          <div className="text-center py-20 text-zinc-500">
            <p className="text-4xl mb-2">🧇</p>
            <p className="font-medium">Todavía no hay pedidos entrantes.</p>
            <p className="text-xs mt-1">
              Cuando un cliente confirme desde el menú, va a aparecer acá al instante.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            {pedidos.map((pedido) => {
              const infoEstado = ESTADOS[pedido.estado] || ESTADOS.pendiente;
              return (
                <div
                  key={pedido.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-lg font-extrabold text-white">
                        Mesa {pedido.mesa}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${infoEstado.color}`}
                      >
                        {infoEstado.label}
                      </span>
                    </div>

                    <ul className="space-y-1.5 text-sm text-zinc-300 border-t border-zinc-800 pt-3">
                      {pedido.items?.map((item, idx) => (
                        <li key={idx} className="flex justify-between">
                          <span>
                            <strong className="text-emerald-400">
                              {item.cantidad}x
                            </strong>{" "}
                            {item.nombre}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 pt-3 border-t border-zinc-800 flex justify-between items-center font-bold">
                      <span className="text-zinc-400 text-sm">Total</span>
                      <span className="text-emerald-400 text-lg">
                        ${pedido.total?.toLocaleString("es-AR")}
                      </span>
                    </div>
                  </div>

                  {/* Botones de acción */}
                  <div className="flex gap-2">
                    {pedido.estado === "pendiente" && (
                      <button
                        onClick={() => cambiarEstadoPedido(pedido.id, "preparando")}
                        className="flex-1 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
                      >
                        Empezar a preparar
                      </button>
                    )}
                    {pedido.estado === "preparando" && (
                      <button
                        onClick={() => cambiarEstadoPedido(pedido.id, "listo")}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
                      >
                        Marcar como listo
                      </button>
                    )}
                    <button
                      onClick={() => eliminarPedido(pedido.id)}
                      className="bg-zinc-800 hover:bg-red-600/80 text-zinc-300 hover:text-white text-xs font-bold px-3 py-2.5 rounded-xl transition cursor-pointer"
                      title="Entregado / Borrar"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}