import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePostStream } from '../hooks/usePostStream'
import {
  marcarNotificacionLeida,
  marcarTodasLeidas,
  obtenerConteoNoLeidas,
  obtenerNotificaciones,
} from '../services/notificacion'

function normalizarNotificacion(notificacion) {
  return {
    ...notificacion,
    id: notificacion.id ?? notificacion._id,
    leida: Boolean(
      notificacion.read ?? notificacion.isRead ?? notificacion.readAt,
    ),
  }
}

function fechaNotificacion(fecha) {
  if (!fecha) return ''
  const valor = new Date(fecha)
  if (Number.isNaN(valor.getTime())) return ''
  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(valor)
}

function Notificaciones({ alExpirarSesion }) {
  const navegar = useNavigate()
  const panelRef = useRef(null)
  const [abiertas, setAbiertas] = useState(false)
  const [notificaciones, setNotificaciones] = useState([])
  const [noLeidas, setNoLeidas] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState('')

  async function cargarNotificaciones() {
    try {
      const [lista, conteo] = await Promise.all([
        obtenerNotificaciones(),
        obtenerConteoNoLeidas(),
      ])
      setNotificaciones(lista.map(normalizarNotificacion))
      setNoLeidas(conteo)
      setError('')
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    let activa = true

    Promise.all([obtenerNotificaciones(), obtenerConteoNoLeidas()])
      .then(([lista, conteo]) => {
        if (!activa) return
        setNotificaciones(lista.map(normalizarNotificacion))
        setNoLeidas(conteo)
      })
      .catch((e) => {
        if (!activa) return
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        setError(e.message)
      })
      .finally(() => {
        if (activa) setCargando(false)
      })

    return () => {
      activa = false
    }
  }, [alExpirarSesion])

  usePostStream(cargarNotificaciones)

  useEffect(() => {
    if (!abiertas) return undefined

    function cerrarAlHacerClickFuera(evento) {
      if (!panelRef.current?.contains(evento.target)) setAbiertas(false)
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') setAbiertas(false)
    }

    document.addEventListener('pointerdown', cerrarAlHacerClickFuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('pointerdown', cerrarAlHacerClickFuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [abiertas])

  async function marcarComoLeida(notificacion) {
    if (notificacion.leida || actualizando) return
    setActualizando(true)
    setError('')
    try {
      await marcarNotificacionLeida(notificacion.id)
      setNotificaciones((actuales) =>
        actuales.map((item) =>
          item.id === notificacion.id ? { ...item, leida: true } : item,
        ),
      )
      setNoLeidas((cantidad) => Math.max(0, cantidad - 1))
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setActualizando(false)
    }
  }

  async function marcarTodoComoLeido() {
    if (noLeidas === 0 || actualizando) return
    setActualizando(true)
    setError('')
    try {
      await marcarTodasLeidas()
      setNotificaciones((actuales) =>
        actuales.map((item) => ({ ...item, leida: true })),
      )
      setNoLeidas(0)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setActualizando(false)
    }
  }

  function abrirNotificacion(notificacion) {
    if (notificacion.link) navegar(notificacion.link)
    else navegar('/')
    setAbiertas(false)
    marcarComoLeida(notificacion)
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setAbiertas((actual) => !actual)}
        aria-label={
          noLeidas
            ? `Notificaciones, ${noLeidas} sin leer`
            : 'Notificaciones'
        }
        aria-expanded={abiertas}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-cft-carbon"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.8}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9a6 6 0 0 0-12 0v.75a8.967 8.967 0 0 1-2.311 6.022 23.848 23.848 0 0 0 5.455 1.31m5.713 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
          />
        </svg>
        {noLeidas > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {noLeidas > 99 ? '99+' : noLeidas}
          </span>
        )}
      </button>

      {abiertas && (
        <section
          aria-label="Notificaciones"
          className="absolute top-11 right-0 z-30 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-cft-carbon">
              Notificaciones
            </h2>
            <button
              type="button"
              onClick={marcarTodoComoLeido}
              disabled={actualizando || noLeidas === 0}
              className="text-xs font-medium text-neutral-500 hover:text-cft-naranja disabled:cursor-not-allowed disabled:opacity-50"
            >
              Marcar todas como leídas
            </button>
          </div>

          {error && (
            <div className="px-4 pt-3" role="alert">
              <div className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2">
                <p className="text-xs text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setCargando(true)
                    cargarNotificaciones()
                  }}
                  className="shrink-0 text-xs font-semibold text-red-700 underline"
                >
                  Reintentar
                </button>
              </div>
            </div>
          )}

          {cargando ? (
            <p className="px-4 py-8 text-center text-sm text-neutral-500">
              Cargando notificaciones…
            </p>
          ) : notificaciones.length === 0 && !error ? (
            <p className="px-4 py-8 text-center text-sm text-neutral-500">
              Aún no tienes notificaciones.
            </p>
          ) : notificaciones.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto">
              {notificaciones.map((item) => (
                <li
                  key={item.id}
                  className="border-b border-neutral-100 last:border-0"
                >
                  <button
                    type="button"
                    onClick={() => abrirNotificacion(item)}
                    disabled={actualizando}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-neutral-50 disabled:opacity-60"
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        item.leida ? 'bg-neutral-200' : 'bg-cft-naranja'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-cft-carbon">
                        {item.title || item.titulo || 'Notificación'}
                      </span>
                      <span className="mt-0.5 block text-xs text-neutral-600">
                        {item.message || item.mensaje || item.body || item.content}
                      </span>
                      <time
                        dateTime={item.createdAt || item.created_at}
                        className="mt-1 block text-[11px] text-neutral-400"
                      >
                        {fechaNotificacion(item.createdAt || item.created_at)}
                      </time>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      )}
    </div>
  )
}

export default Notificaciones
