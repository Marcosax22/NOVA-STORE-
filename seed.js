require('dotenv').config()

const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const Producto = require('./models/Producto')
const Usuario = require('./models/Usuario')
const Pedido = require('./models/Pedido')

const listaProd = [
    {
        nombre: 'Mouse inalambrico M310',
        descripcion: 'Mouse optico inalambrico, comodo y preciso para trabajar o estudiar.',
        precio: 895,
        categoria: 'accesorios',
        stock: 25,
        imagen: 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=85'
    },
    {
        nombre: 'Teclado mecanico compacto',
        descripcion: 'Teclado mecanico compacto con iluminacion y teclas resistentes.',
        precio: 2490,
        categoria: 'accesorios',
        stock: 14,
        imagen: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85'
    },
    {
        nombre: 'Audifonos Studio',
        descripcion: 'Audifonos acolchados con sonido claro para musica, clases y llamadas.',
        precio: 1890,
        categoria: 'audio',
        stock: 18,
        imagen: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85'
    },
    {
        nombre: 'Smartwatch Active',
        descripcion: 'Reloj inteligente con pantalla tactil, notificaciones y seguimiento diario.',
        precio: 3250,
        categoria: 'tecnologia',
        stock: 10,
        imagen: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85'
    },
    {
        nombre: 'Camara web HD',
        descripcion: 'Camara web para videollamadas y clases virtuales con imagen nitida.',
        precio: 1550,
        categoria: 'computacion',
        stock: 12,
        imagen: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?auto=format&fit=crop&w=900&q=85'
    },
    {
        nombre: 'Bocina Bluetooth Mini',
        descripcion: 'Bocina portatil compacta para escuchar musica en cualquier lugar.',
        precio: 1290,
        categoria: 'audio',
        stock: 20,
        imagen: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85'
    }
]

async function sembrar() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('Configura MONGODB_URI en el archivo .env')
        }

        await mongoose.connect(process.env.MONGODB_URI)

        // limpio estas colecciones para que no se dupliquen los datos
        await Pedido.deleteMany({})
        await Producto.deleteMany({})
        await Usuario.deleteMany({})

        await Producto.insertMany(listaProd)

        await Usuario.create({
            nombre: 'Administrador',
            email: 'admin@tienda.com',
            password: await bcrypt.hash('admin123', 10),
            rol: 'admin'
        })

        await Usuario.create({
            nombre: 'Cliente de prueba',
            email: 'cliente@tienda.com',
            password: await bcrypt.hash('cliente123', 10),
            rol: 'cliente'
        })

        console.log('Datos de prueba creados correctamente')
        console.log('Productos: 6 | Usuarios: 1 admin y 1 cliente')
    } catch (error) {
        console.error('Error al sembrar los datos:', error.message)
        process.exitCode = 1
    } finally {
        await mongoose.disconnect()
    }
}

sembrar()
