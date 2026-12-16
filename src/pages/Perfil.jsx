import { useEffect, useState } from 'react'
import MisCompaneros from './MisCompaneros'
import {
  actualizarMiPerfil,
  cambiarMiContrasena,
  obtenerMiPerfil,
} from '../services/usuario'

function Perfil({ usuario, alActualizarUsuario, alExpirarSesion }) {
  const [perfil, setPerfil] = useState(usuario)
  const [contadores, setContadores] = useState({
    followersCount: usuario.followersCount,
    followingCount: usuario.followingCount,
  })
  const [cargandoPerfil, setCargandoPerfil] = useState(true)
  const [errorPerfil, setErrorPerfil] = useState('')
  const [datosEdicion, setDatosEdicion] = useState({
    name: usuario.name || '',
    lastName: usuario.lastName || '',
    rut: usuario.rut || '',
  })
  const [guardandoPerfil, setGuardandoPerfil] = useState(false)
  const [mensajePerfil, setMensajePerfil] = useState('')
  const [errorEdicion, setErrorEdicion] = useState('')
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false)
  const [mensajeContrasena, setMensajeContrasena] = useState('')
  const [errorContrasena, setErrorContrasena] = useState('')

  useEffect(() => {
    let activa = true

    async function cargarPerfil() {
      try {
        const datos = await obtenerMiPerfil()
        if (!activa) return
        setPerfil(datos)
        setDatosEdicion({
          name: datos.name || '',
          lastName: datos.lastName || '',
          rut: datos.rut || '',
        })
      } catch (e) {
        if (!activa) return
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        setErrorPerfil(e.message)
      } finally {
        if (activa) setCargandoPerfil(false)
      }
    }

    cargarPerfil()
    return () => {
      activa = false
    }
  }, [alExpirarSesion])

  async function guardarPerfil(evento) {
    evento.preventDefault()
    setGuardandoPerfil(true)
    setErrorEdicion('')
    setMensajePerfil('')

    try {
      const actualizado = await actualizarMiPerfil(datosEdicion)
      const nuevoPerfil = { ...perfil, ...datosEdicion, ...actualizado }
      setPerfil(nuevoPerfil)
      localStorage.setItem('user', JSON.stringify(nuevoPerfil))
      alActualizarUsuario?.(nuevoPerfil)
      setMensajePerfil('Tus datos se actualizaron correctamente.')
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setErrorEdicion(
        e.status === 400
          ? `${e.message} Verifica los datos ingresados; el correo electrónico no se puede modificar.`
          : e.message,
      )
    } finally {
      setGuardandoPerfil(false)
    }
  }

  async function guardarContrasena(evento) {
    evento.preventDefault()
    setErrorContrasena('')
    setMensajeContrasena('')

    if (nueva.length < 6) {
      setErrorContrasena('La nueva contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (nueva !== confirmacion) {
      setErrorContrasena('Las contraseñas nuevas no coinciden.')
      return
    }

    setCambiandoContrasena(true)
    try {
      await cambiarMiContrasena(actual, nueva)
      setActual('')
      setNueva('')
      setConfirmacion('')
      setMensajeContrasena('Tu contraseña se cambió correctamente.')
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setErrorContrasena(e.message)
    } finally {
      setCambiandoContrasena(false)
    }
  }

  function cambiarCampo(evento) {
    const { name, value } = evento.target
    setDatosEdicion((datos) => ({ ...datos, [name]: value }))
  }

  const campoClase =
    'mt-1.5 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm text-cft-carbon outline-none transition-colors focus:border-cft-naranja focus:bg-white focus:ring-2 focus:ring-cft-naranja/20'

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-cft-naranja">
          Cuenta
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-cft-carbon">
          Mi perfil
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Administra tus datos, seguridad y conexiones con tus compañeros.
        </p>
      </header>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-cft-naranja to-cft-coral text-xl font-bold text-white">
            {perfil.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold text-cft-carbon">
              {[perfil.name, perfil.lastName].filter(Boolean).join(' ')}
            </h2>
            <p className="truncate text-sm text-neutral-500">{perfil.email}</p>
          </div>
          <div className="flex gap-5">
            <div className="text-center">
              <p className="text-xl font-bold text-cft-carbon">
                {contadores.followingCount ?? '—'}
              </p>
              <p className="text-xs text-neutral-500">Siguiendo</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-cft-carbon">
                {contadores.followersCount ?? '—'}
              </p>
              <p className="text-xs text-neutral-500">Seguidores</p>
            </div>
          </div>
        </div>
        {errorPerfil && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorPerfil}
          </p>
        )}
        {cargandoPerfil && (
          <p className="mt-4 text-sm text-neutral-500">Actualizando tu perfil…</p>
        )}
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-cft-carbon">Datos personales</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Actualiza tu nombre, apellido y RUT. El correo no se puede editar.
        </p>
        <form onSubmit={guardarPerfil} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-neutral-700">
              Nombre
              <input
                name="name"
                value={datosEdicion.name}
                onChange={cambiarCampo}
                autoComplete="given-name"
                className={campoClase}
                required
              />
            </label>
            <label className="text-sm font-medium text-neutral-700">
              Apellido
              <input
                name="lastName"
                value={datosEdicion.lastName}
                onChange={cambiarCampo}
                autoComplete="family-name"
                className={campoClase}
                required
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-neutral-700">
            RUT
            <input
              name="rut"
              value={datosEdicion.rut}
              onChange={cambiarCampo}
              autoComplete="off"
              className={campoClase}
              required
            />
          </label>
          <label className="block text-sm font-medium text-neutral-700">
            Correo electrónico (no editable)
            <input
              type="email"
              value={perfil.email || ''}
              readOnly
              aria-readonly="true"
              className={`${campoClase} cursor-not-allowed text-neutral-500`}
            />
          </label>
          {errorEdicion && (
            <p role="alert" className="text-sm text-red-700">
              {errorEdicion}
            </p>
          )}
          {mensajePerfil && (
            <p role="status" className="text-sm text-green-700">
              {mensajePerfil}
            </p>
          )}
          <button
            type="submit"
            disabled={guardandoPerfil}
            className="rounded-full bg-cft-naranja px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cft-coral disabled:cursor-wait disabled:opacity-60"
          >
            {guardandoPerfil ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-cft-carbon">Seguridad</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Confirma tu contraseña actual y elige una nueva de al menos 6 caracteres.
        </p>
        <form onSubmit={guardarContrasena} className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-neutral-700">
            Contraseña actual
            <input
              type="password"
              autoComplete="current-password"
              value={actual}
              onChange={(evento) => setActual(evento.target.value)}
              className={campoClase}
              required
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-neutral-700">
              Nueva contraseña
              <input
                type="password"
                autoComplete="new-password"
                value={nueva}
                onChange={(evento) => setNueva(evento.target.value)}
                minLength={6}
                className={campoClase}
                required
              />
            </label>
            <label className="text-sm font-medium text-neutral-700">
              Confirmar nueva contraseña
              <input
                type="password"
                autoComplete="new-password"
                value={confirmacion}
                onChange={(evento) => setConfirmacion(evento.target.value)}
                minLength={6}
                className={campoClase}
                required
              />
            </label>
          </div>
          {errorContrasena && (
            <p role="alert" className="text-sm text-red-700">
              {errorContrasena}
            </p>
          )}
          {mensajeContrasena && (
            <p role="status" className="text-sm text-green-700">
              {mensajeContrasena}
            </p>
          )}
          <button
            type="submit"
            disabled={cambiandoContrasena}
            className="rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
          >
            {cambiandoContrasena ? 'Actualizando…' : 'Cambiar contraseña'}
          </button>
        </form>
      </section>

      <MisCompaneros
        alExpirarSesion={alExpirarSesion}
        onContadoresChange={setContadores}
      />
    </div>
  )
}

export default Perfil
