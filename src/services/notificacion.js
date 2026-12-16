import { apiFetch } from './api'

// GET /notifications → { notifications }
export async function obtenerNotificaciones() {
  const datos = await apiFetch(
    '/notifications',
    {},
    'No se pudieron obtener las notificaciones',
  )
  const lista = Array.isArray(datos) ? datos : datos?.notifications
  if (!Array.isArray(lista)) {
    throw new Error('El servidor devolvió un formato inválido de notificaciones')
  }
  return lista
}

// GET /notifications/unread-count → { unreadCount }
export async function obtenerConteoNoLeidas() {
  const datos = await apiFetch(
    '/notifications/unread-count',
    {},
    'No se pudo obtener el conteo de notificaciones',
  )
  const conteo = datos?.unreadCount ?? datos?.count
  if (!Number.isInteger(conteo) || conteo < 0) {
    throw new Error('El servidor devolvió un conteo de notificaciones inválido')
  }
  return conteo
}

// PUT /notifications/:id/read → marca una notificación como leída
export async function marcarNotificacionLeida(notificacionId) {
  return apiFetch(
    `/notifications/${encodeURIComponent(notificacionId)}/read`,
    { method: 'PUT' },
    'No se pudo marcar la notificación como leída',
  )
}

// PUT /notifications/read-all → marca todas las notificaciones como leídas
export async function marcarTodasLeidas() {
  return apiFetch(
    '/notifications/read-all',
    { method: 'PUT' },
    'No se pudieron marcar todas las notificaciones como leídas',
  )
}
