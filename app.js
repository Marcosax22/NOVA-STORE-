const API_URL = window.location.origin
const CLAVE_CARRITO = 'nova-carrito'

let token = localStorage.getItem('nova-token') || ''
let usuario = null
let productos = []
let productosCatalogo = []
let carrito = []
let toastActiva = null

try {
    usuario = JSON.parse(localStorage.getItem('nova-usuario') || 'null')
} catch (error) {
    usuario = null
}

try {
    carrito = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || '[]')
    if (!Array.isArray(carrito)) carrito = []
} catch (error) {
    carrito = []
}

const listaProductos = document.getElementById('listaProductos')
const itemsCarrito = document.getElementById('itemsCarrito')
const overlay = document.getElementById('overlay')
const cartDrawer = document.getElementById('cartDrawer')
const authModal = document.getElementById('authModal')
const detalleModal = document.getElementById('detalleModal')

function escapar(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[caracter])
}

function dinero(valor) {
    return new Intl.NumberFormat('es-DO', {
        style: 'currency',
        currency: 'DOP',
        minimumFractionDigits: 2
    }).format(Number(valor) || 0)
}

function fechaBonita(valor) {
    return new Date(valor).toLocaleDateString('es-DO', {
        day: '2-digit', month: 'short', year: 'numeric'
    })
}

function guardarCarrito() {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito))
    actualizarContadorCarrito()
}

function actualizarContadorCarrito() {
    const cantidad = carrito.reduce((total, item) => total + Number(item.cantidad || 0), 0)
    document.getElementById('contadorCarrito').textContent = cantidad
}

function mostrarToast(mensaje) {
    const toast = document.getElementById('toast')
    toast.textContent = mensaje
    toast.classList.add('show')
    clearTimeout(toastActiva)
    toastActiva = setTimeout(() => toast.classList.remove('show'), 2600)
}

function mostrarMensaje(elemento, mensaje, tipo = '') {
    elemento.textContent = mensaje
    elemento.className = `form-message ${tipo}`.trim()
}

async function api(ruta, opciones = {}) {
    const headers = { ...(opciones.headers || {}) }

    if (token) headers.Authorization = `Bearer ${token}`
    if (opciones.body && !(opciones.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json'
    }

    const respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers })
    const datos = await respuesta.json().catch(() => ({}))

    if (!respuesta.ok) {
        const error = new Error(datos.mensaje || 'Ocurrio un error al comunicarse con el servidor')
        error.status = respuesta.status
        throw error
    }

    return datos
}

function guardarSesion(datos) {
    token = datos.token
    usuario = datos.usuario
    localStorage.setItem('nova-token', token)
    localStorage.setItem('nova-usuario', JSON.stringify(usuario))
    actualizarSesion()
}

function cerrarSesion() {
    token = ''
    usuario = null
    localStorage.removeItem('nova-token')
    localStorage.removeItem('nova-usuario')
    actualizarSesion()
    mostrarVista('catalogo')
    mostrarToast('Sesion cerrada correctamente')
}

function actualizarSesion() {
    const btnLogin = document.getElementById('btnLogin')
    const btnLogout = document.getElementById('btnLogout')
    const textoUsuario = document.getElementById('textoUsuario')
    const navPedidos = document.getElementById('navPedidos')
    const navAdmin = document.getElementById('navAdmin')

    btnLogin.classList.toggle('hidden', Boolean(token && usuario))
    btnLogout.classList.toggle('hidden', !(token && usuario))
    textoUsuario.classList.toggle('hidden', !(token && usuario))
    textoUsuario.textContent = usuario ? `Hola, ${usuario.nombre.split(' ')[0]}` : ''
    navPedidos.classList.toggle('hidden', !(token && usuario && usuario.rol === 'cliente'))
    navAdmin.classList.toggle('hidden', !(token && usuario && usuario.rol === 'admin'))
}

function mostrarVista(vista) {
    const vistas = {
        catalogo: document.getElementById('vistaCatalogo'),
        pedidos: document.getElementById('vistaPedidos'),
        admin: document.getElementById('vistaAdmin')
    }

    if (vista === 'pedidos' && (!token || !usuario)) {
        abrirAuth('login')
        mostrarMensaje(document.getElementById('mensajeAuth'), 'Inicia sesion para consultar tus pedidos', 'error')
        return
    }

    if (vista === 'pedidos' && usuario.rol !== 'cliente') {
        mostrarToast('Esta seccion es solo para clientes')
        return
    }

    if (vista === 'admin' && (!token || !usuario)) {
        abrirAuth('login')
        mostrarMensaje(document.getElementById('mensajeAuth'), 'Inicia sesion con una cuenta de administrador para entrar al panel', 'error')
        return
    }

    if (vista === 'admin' && usuario.rol !== 'admin') {
        mostrarToast('Esta seccion es solo para administradores')
        return
    }

    Object.entries(vistas).forEach(([nombre, elemento]) => {
        elemento.classList.toggle('hidden', nombre !== vista)
    })

    document.getElementById('heroCatalogo').classList.toggle('hidden', vista !== 'catalogo')
    document.querySelectorAll('[data-view]').forEach(boton => {
        boton.classList.toggle('active', boton.dataset.view === vista)
    })

    if (vista === 'pedidos') cargarMisPedidos()
    if (vista === 'admin') cargarPanelAdmin()
    window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function cargarProductos() {
    const buscar = document.getElementById('inputBuscar').value.trim()
    const categoria = document.getElementById('filtroCategoria').value
    const parametros = new URLSearchParams()

    if (buscar) parametros.set('buscar', buscar)
    if (categoria !== 'todas') parametros.set('categoria', categoria)

    listaProductos.innerHTML = '<p class="loading-message">Cargando productos...</p>'

    try {
        productosCatalogo = await api(`/productos?${parametros.toString()}`)
        productos = await api('/productos')
        actualizarCategorias()
        document.getElementById('cantidadResultados').textContent = `${productosCatalogo.length} producto${productosCatalogo.length === 1 ? '' : 's'}`
        dibujarProductos()
        if (usuario && usuario.rol === 'admin' && !document.getElementById('vistaAdmin').classList.contains('hidden')) {
            dibujarTablaProductos()
        }
    } catch (error) {
        listaProductos.innerHTML = `<p class="empty-state">${escapar(error.message)}. Revisa que el servidor este iniciado.</p>`
    }
}

function actualizarCategorias() {
    const select = document.getElementById('filtroCategoria')
    const valorActual = select.value
    const categorias = [...new Set(productos.map(item => item.categoria).filter(Boolean))].sort()
    const opcionesBase = ['todas', ...categorias]

    select.innerHTML = opcionesBase.map(categoria => {
        const texto = categoria === 'todas' ? 'Todas' : categoria.charAt(0).toUpperCase() + categoria.slice(1)
        return `<option value="${escapar(categoria)}">${escapar(texto)}</option>`
    }).join('')

    select.value = opcionesBase.includes(valorActual) ? valorActual : 'todas'
}

function dibujarProductos() {
    if (!productosCatalogo.length) {
        listaProductos.innerHTML = '<p class="empty-state">No encontramos productos con esa busqueda.</p>'
        return
    }

    listaProductos.innerHTML = productosCatalogo.map(producto => `
        <article class="product-card">
            <img class="product-image" src="${escapar(producto.imagen)}" alt="${escapar(producto.nombre)}" data-detail="${producto._id}">
            <div class="product-info">
                <span class="product-category">${escapar(producto.categoria)}</span>
                <h3 class="product-name">${escapar(producto.nombre)}</h3>
                <p class="product-description">${escapar(producto.descripcion)}</p>
                <div class="product-bottom">
                    <div><span class="product-price">${dinero(producto.precio)}</span><span class="stock-note">${producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}</span></div>
                    <button class="add-button" data-add="${producto._id}" aria-label="Agregar ${escapar(producto.nombre)} al carrito" ${producto.stock < 1 ? 'disabled' : ''}>+</button>
                </div>
            </div>
        </article>
    `).join('')

    listaProductos.querySelectorAll('img').forEach(img => {
        img.addEventListener('error', () => {
            img.src = 'https://placehold.co/800x600/e9ebed/6d747a?text=NOVA+Store'
        }, { once: true })
    })
}

function agregarAlCarrito(idProd) {
    const producto = productos.find(item => item._id === idProd) || productosCatalogo.find(item => item._id === idProd)

    if (!producto) return
    if (producto.stock < 1) {
        mostrarToast('Este producto no tiene stock disponible')
        return
    }

    const item = carrito.find(item => item.producto === idProd)

    if (item) {
        if (item.cantidad >= producto.stock) {
            mostrarToast('No hay mas unidades disponibles de este producto')
            return
        }
        item.cantidad++
    } else {
        carrito.push({ producto: idProd, cantidad: 1 })
    }

    guardarCarrito()
    dibujarCarrito()
    mostrarToast('Producto agregado al carrito')
}

function dibujarCarrito() {
    let total = 0
    let contenido = ''

    carrito = carrito.filter(item => Number.isInteger(Number(item.cantidad)) && Number(item.cantidad) > 0)

    carrito.forEach(item => {
        const producto = productos.find(prod => prod._id === item.producto) || productosCatalogo.find(prod => prod._id === item.producto)
        if (!producto) return

        total += producto.precio * item.cantidad
        contenido += `
            <article class="cart-item">
                <img src="${escapar(producto.imagen)}" alt="${escapar(producto.nombre)}">
                <div>
                    <h4>${escapar(producto.nombre)}</h4>
                    <p>${dinero(producto.precio)}</p>
                    <div class="quantity-control">
                        <button data-cart-action="menos" data-id="${producto._id}" aria-label="Restar">−</button>
                        <span>${item.cantidad}</span>
                        <button data-cart-action="mas" data-id="${producto._id}" aria-label="Sumar" ${item.cantidad >= producto.stock ? 'disabled' : ''}>+</button>
                    </div>
                </div>
                <button class="remove-item" data-cart-action="quitar" data-id="${producto._id}">Quitar</button>
            </article>
        `
    })

    itemsCarrito.innerHTML = contenido || '<p class="empty-state">Tu carrito esta vacio por ahora.</p>'
    document.getElementById('totalCarrito').textContent = dinero(total)
    guardarCarrito()
}

function cambiarCantidadCarrito(accion, idProd) {
    const item = carrito.find(prod => prod.producto === idProd)
    const producto = productos.find(prod => prod._id === idProd)
    if (!item) return

    if (accion === 'quitar') {
        carrito = carrito.filter(prod => prod.producto !== idProd)
    } else if (accion === 'mas' && producto && item.cantidad < producto.stock) {
        item.cantidad++
    } else if (accion === 'menos') {
        item.cantidad--
        if (item.cantidad <= 0) carrito = carrito.filter(prod => prod.producto !== idProd)
    }

    guardarCarrito()
    dibujarCarrito()
}

function abrirCarrito() {
    cartDrawer.classList.add('open')
    cartDrawer.setAttribute('aria-hidden', 'false')
    overlay.classList.remove('hidden')
    dibujarCarrito()
}

function cerrarCarrito() {
    cartDrawer.classList.remove('open')
    cartDrawer.setAttribute('aria-hidden', 'true')
    comprobarOverlay()
}

function comprobarOverlay() {
    const hayModal = !authModal.classList.contains('hidden') || !detalleModal.classList.contains('hidden')
    const hayCarrito = cartDrawer.classList.contains('open')
    overlay.classList.toggle('hidden', !(hayModal || hayCarrito))
}

function abrirAuth(tipo = 'login') {
    cerrarCarrito()
    authModal.classList.remove('hidden')
    overlay.classList.remove('hidden')
    cambiarPestanaAuth(tipo)
    document.getElementById('mensajeAuth').textContent = ''
}

function cerrarAuth() {
    authModal.classList.add('hidden')
    comprobarOverlay()
}

function cambiarPestanaAuth(tipo) {
    const esLogin = tipo === 'login'
    document.getElementById('formLogin').classList.toggle('hidden', !esLogin)
    document.getElementById('formRegistro').classList.toggle('hidden', esLogin)
    document.querySelectorAll('.auth-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.auth === tipo))
    document.getElementById('tituloAuth').innerHTML = esLogin ? 'Qué bueno tenerte aquí<span class="heading-point">.</span>' : 'Crea tu cuenta<span class="heading-point">.</span>'
    document.getElementById('mensajeAuth').textContent = ''
}

function abrirDetalle(idProd) {
    const producto = productos.find(item => item._id === idProd) || productosCatalogo.find(item => item._id === idProd)
    if (!producto) return

    document.getElementById('contenidoDetalle').innerHTML = `
        <div class="detail-layout">
            <img src="${escapar(producto.imagen)}" alt="${escapar(producto.nombre)}">
            <div>
                <span class="eyebrow">${escapar(producto.categoria)}</span>
                <h2 id="detalleNombre">${escapar(producto.nombre)}<span class="heading-point">.</span></h2>
                <p>${escapar(producto.descripcion)}</p>
                <span class="stock-note">${producto.stock > 0 ? `Stock disponible: ${producto.stock}` : 'Producto agotado'}</span>
                <strong class="detail-price">${dinero(producto.precio)}</strong>
                <button class="button button-yellow button-full" data-add-detalle="${producto._id}" ${producto.stock < 1 ? 'disabled' : ''}>Agregar al carrito</button>
            </div>
        </div>
    `
    detalleModal.classList.remove('hidden')
    overlay.classList.remove('hidden')
}

function cerrarDetalle() {
    detalleModal.classList.add('hidden')
    comprobarOverlay()
}

async function cargarMisPedidos() {
    const contenedor = document.getElementById('listaMisPedidos')
    contenedor.innerHTML = '<p class="loading-message">Cargando pedidos...</p>'

    try {
        const pedidos = await api('/pedidos/mis-pedidos')

        if (!pedidos.length) {
            contenedor.innerHTML = '<p class="empty-state">Todavia no has realizado ningun pedido.</p>'
            return
        }

        contenedor.innerHTML = pedidos.map(pedido => `
            <article class="order-card">
                <div>
                    <h3>Pedido #${String(pedido._id).slice(-6).toUpperCase()}</h3>
                    <p>${fechaBonita(pedido.fecha)} · ${pedido.items.reduce((suma, item) => suma + item.cantidad, 0)} articulo(s)</p>
                    <p>${pedido.items.map(item => `${escapar(item.nombre)} × ${item.cantidad}`).join(' · ')}</p>
                    <strong>${dinero(pedido.total)}</strong>
                </div>
                <span class="order-state ${escapar(pedido.estado)}">${escapar(pedido.estado)}</span>
            </article>
        `).join('')
    } catch (error) {
        contenedor.innerHTML = `<p class="empty-state">${escapar(error.message)}</p>`
        if (error.status === 401) cerrarSesion()
    }
}

async function realizarPedido() {
    if (!usuario || usuario.rol !== 'cliente') {
        abrirAuth('login')
        mostrarMensaje(document.getElementById('mensajeAuth'), 'Inicia sesion con una cuenta de cliente para realizar tu pedido', 'error')
        return
    }

    if (!carrito.length) {
        mostrarToast('Agrega productos antes de realizar el pedido')
        return
    }

    const boton = document.getElementById('btnRealizarPedido')
    boton.disabled = true
    boton.textContent = 'Procesando...'

    try {
        const datos = await api('/pedidos', {
            method: 'POST',
            body: JSON.stringify({ items: carrito })
        })

        carrito = []
        guardarCarrito()
        cerrarCarrito()
        await cargarProductos()
        mostrarToast(datos.mensaje)
        mostrarVista('pedidos')
    } catch (error) {
        document.getElementById('mensajeCarrito').textContent = error.message
        if (error.status === 401) cerrarSesion()
    } finally {
        boton.disabled = false
        boton.innerHTML = 'Realizar pedido <span>→</span>'
        dibujarCarrito()
    }
}

async function cargarPanelAdmin() {
    try {
        productos = await api('/productos')
        dibujarTablaProductos()
        const pedidos = await api('/pedidos')
        dibujarTablaPedidos(pedidos)
    } catch (error) {
        mostrarToast(error.message)
        if (error.status === 401) cerrarSesion()
    }
}

function dibujarTablaProductos() {
    const tabla = document.getElementById('tablaProductosAdmin')
    document.getElementById('totalAdminProductos').textContent = productos.length

    if (!productos.length) {
        tabla.innerHTML = '<tr><td colspan="4">No hay productos registrados.</td></tr>'
        return
    }

    tabla.innerHTML = productos.map(producto => `
        <tr>
            <td><img src="${escapar(producto.imagen)}" alt=""><span class="table-name">${escapar(producto.nombre)}</span></td>
            <td>${dinero(producto.precio)}</td>
            <td>${producto.stock}</td>
            <td><div class="table-actions"><button data-editar="${producto._id}">Editar</button><button class="delete-button" data-eliminar="${producto._id}">Eliminar</button></div></td>
        </tr>
    `).join('')
}

function dibujarTablaPedidos(pedidos) {
    const tabla = document.getElementById('tablaPedidosAdmin')

    if (!pedidos.length) {
        tabla.innerHTML = '<tr><td colspan="5">Todavia no hay pedidos.</td></tr>'
        return
    }

    tabla.innerHTML = pedidos.map(pedido => `
        <tr>
            <td>#${String(pedido._id).slice(-6).toUpperCase()}</td>
            <td>${escapar(pedido.usuario ? pedido.usuario.nombre : 'Usuario')}</td>
            <td>${fechaBonita(pedido.fecha)}</td>
            <td>${dinero(pedido.total)}</td>
            <td><select class="status-select" data-estado-pedido="${pedido._id}">
                <option value="pendiente" ${pedido.estado === 'pendiente' ? 'selected' : ''}>pendiente</option>
                <option value="enviado" ${pedido.estado === 'enviado' ? 'selected' : ''}>enviado</option>
                <option value="entregado" ${pedido.estado === 'entregado' ? 'selected' : ''}>entregado</option>
            </select></td>
        </tr>
    `).join('')
}

function limpiarFormularioProducto() {
    document.getElementById('formProducto').reset()
    document.getElementById('productoId').value = ''
    document.getElementById('tituloFormProducto').textContent = 'Agregar producto'
    document.getElementById('btnGuardarProducto').textContent = 'Guardar producto'
    document.getElementById('btnCancelarEdicion').classList.add('hidden')
    document.getElementById('mensajeProducto').textContent = ''
}

function editarProducto(idProd) {
    const producto = productos.find(item => item._id === idProd)
    if (!producto) return

    document.getElementById('productoId').value = producto._id
    document.getElementById('prodNombre').value = producto.nombre
    document.getElementById('prodDescripcion').value = producto.descripcion
    document.getElementById('prodPrecio').value = producto.precio
    document.getElementById('prodStock').value = producto.stock
    document.getElementById('prodCategoria').value = producto.categoria
    document.getElementById('prodImagen').value = producto.imagen
    document.getElementById('tituloFormProducto').textContent = 'Editar producto'
    document.getElementById('btnGuardarProducto').textContent = 'Guardar cambios'
    document.getElementById('btnCancelarEdicion').classList.remove('hidden')
    document.getElementById('formProducto').scrollIntoView({ behavior: 'smooth', block: 'center' })
}

async function eliminarProducto(idProd) {
    if (!confirm('Seguro que deseas eliminar este producto?')) return

    try {
        await api(`/productos/${idProd}`, { method: 'DELETE' })
        mostrarToast('Producto eliminado')
        await cargarProductos()
        await cargarPanelAdmin()
    } catch (error) {
        mostrarToast(error.message)
    }
}

// eventos de navegacion
document.querySelectorAll('[data-view]').forEach(boton => {
    boton.addEventListener('click', () => mostrarVista(boton.dataset.view))
})

document.getElementById('btnLogin').addEventListener('click', () => abrirAuth('login'))
document.getElementById('btnLogout').addEventListener('click', cerrarSesion)
document.getElementById('btnCarrito').addEventListener('click', abrirCarrito)
document.getElementById('cerrarCarrito').addEventListener('click', cerrarCarrito)
document.getElementById('cerrarAuth').addEventListener('click', cerrarAuth)
document.getElementById('cerrarDetalle').addEventListener('click', cerrarDetalle)
document.getElementById('btnRealizarPedido').addEventListener('click', realizarPedido)
document.getElementById('btnCancelarEdicion').addEventListener('click', limpiarFormularioProducto)

overlay.addEventListener('click', () => {
    cerrarCarrito()
    cerrarAuth()
    cerrarDetalle()
})

document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => cambiarPestanaAuth(tab.dataset.auth))
})

// busqueda y filtro del catalogo
document.getElementById('inputBuscar').addEventListener('input', cargarProductos)
document.getElementById('filtroCategoria').addEventListener('change', cargarProductos)

listaProductos.addEventListener('click', evento => {
    const botonAgregar = evento.target.closest('[data-add]')
    const elementoDetalle = evento.target.closest('[data-detail]')

    if (botonAgregar) agregarAlCarrito(botonAgregar.dataset.add)
    else if (elementoDetalle) abrirDetalle(elementoDetalle.dataset.detail)
})

itemsCarrito.addEventListener('click', evento => {
    const boton = evento.target.closest('[data-cart-action]')
    if (boton) cambiarCantidadCarrito(boton.dataset.cartAction, boton.dataset.id)
})

document.getElementById('contenidoDetalle').addEventListener('click', evento => {
    const boton = evento.target.closest('[data-add-detalle]')
    if (boton) {
        agregarAlCarrito(boton.dataset.addDetalle)
        cerrarDetalle()
    }
})

// registro de clientes
document.getElementById('formRegistro').addEventListener('submit', async evento => {
    evento.preventDefault()
    const mensaje = document.getElementById('mensajeAuth')

    try {
        const datos = {
            nombre: document.getElementById('registroNombre').value.trim(),
            email: document.getElementById('registroEmail').value.trim(),
            password: document.getElementById('registroPassword').value
        }

        const resultado = await api('/auth/registro', {
            method: 'POST',
            body: JSON.stringify(datos)
        })

        document.getElementById('formRegistro').reset()
        document.getElementById('loginEmail').value = datos.email
        cambiarPestanaAuth('login')
        mostrarMensaje(mensaje, `${resultado.mensaje}. Ahora puedes iniciar sesion.`, 'success')
    } catch (error) {
        mostrarMensaje(mensaje, error.message, 'error')
    }
})

// inicio de sesion para clientes y administradores
document.getElementById('formLogin').addEventListener('submit', async evento => {
    evento.preventDefault()
    const mensaje = document.getElementById('mensajeAuth')

    try {
        const resultado = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: document.getElementById('loginEmail').value.trim(),
                password: document.getElementById('loginPassword').value
            })
        })

        guardarSesion(resultado)
        document.getElementById('formLogin').reset()
        authModal.classList.add('hidden')
        comprobarOverlay()
        mostrarToast(`Bienvenido, ${usuario.nombre}`)
        if (usuario.rol === 'admin') mostrarVista('admin')
        else mostrarVista('catalogo')
    } catch (error) {
        mostrarMensaje(mensaje, error.message, 'error')
    }
})

// crear y editar productos desde el panel
document.getElementById('formProducto').addEventListener('submit', async evento => {
    evento.preventDefault()
    const mensaje = document.getElementById('mensajeProducto')
    const idProd = document.getElementById('productoId').value
    const datos = {
        nombre: document.getElementById('prodNombre').value.trim(),
        descripcion: document.getElementById('prodDescripcion').value.trim(),
        precio: Number(document.getElementById('prodPrecio').value),
        stock: Number(document.getElementById('prodStock').value),
        categoria: document.getElementById('prodCategoria').value.trim(),
        imagen: document.getElementById('prodImagen').value.trim()
    }

    try {
        const resultado = await api(idProd ? `/productos/${idProd}` : '/productos', {
            method: idProd ? 'PUT' : 'POST',
            body: JSON.stringify(datos)
        })

        mostrarMensaje(mensaje, idProd ? 'Producto actualizado correctamente' : 'Producto creado correctamente', 'success')
        limpiarFormularioProducto()
        await cargarProductos()
        await cargarPanelAdmin()
        mostrarToast(resultado.nombre ? 'Cambios guardados' : 'Producto guardado')
    } catch (error) {
        mostrarMensaje(mensaje, error.message, 'error')
    }
})

// botones de editar y eliminar de la tabla
document.getElementById('tablaProductosAdmin').addEventListener('click', evento => {
    const editar = evento.target.closest('[data-editar]')
    const eliminar = evento.target.closest('[data-eliminar]')
    if (editar) editarProducto(editar.dataset.editar)
    if (eliminar) eliminarProducto(eliminar.dataset.eliminar)
})

// cambio de estado de pedidos
document.getElementById('tablaPedidosAdmin').addEventListener('change', async evento => {
    const selector = evento.target.closest('[data-estado-pedido]')
    if (!selector) return

    try {
        await api(`/pedidos/${selector.dataset.estadoPedido}/estado`, {
            method: 'PUT',
            body: JSON.stringify({ estado: selector.value })
        })
        mostrarToast('Estado del pedido actualizado')
    } catch (error) {
        mostrarToast(error.message)
        await cargarPanelAdmin()
    }
})

// inicio de la aplicacion
actualizarSesion()
actualizarContadorCarrito()
cargarProductos().then(dibujarCarrito)
