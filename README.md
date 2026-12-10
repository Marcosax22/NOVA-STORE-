# NOVA Store - Tienda en linea

Proyecto final individual de Programacion Web - Full Stack. Aplicacion de tienda en linea desarrollada con Node.js, Express, MongoDB, Mongoose, arquitectura MVC, JWT, HTML, CSS y JavaScript.

## Datos del desarrollador

| Campo | Informacion |
|---|---|
| Estudiante | Marcos Ariel Encarnación Mena |
| Matricula | 2024-1785 |
| Modalidad de desarrollo | Individual |
| Responsabilidad | Desarrollo e integracion de todas las areas |

Se que dice el enunciado original que son grupos de cuatro integrantes. Pero esta version documenta el trabajo individual que hice, lo demás ya lo dejamos claro anteriormente usted y yo.


## Estilo del codigo

El backend mantiene un estilo parecido al de las practicas anteriores: `require`, `module.exports`, `async/await`, `try/catch`, funciones con nombres claros y variables abreviadas cuando tiene sentido, por ejemplo `listaProd`, `idProd`, `nomProd`, `descProd`, `precProd`, `prodNuevo`, `prodAct`, `prodElim`, `listaPed` y `totalPed`. Los comentarios son cortos y directos, en primera persona cuando ayuda a explicar lo que hace cada parte.

Los nombres que forman parte de la API y de MongoDB (por ejemplo `nombre`, `precio`, `cantidad`, `producto`, `usuario` y `estado`) se mantienen tal como estan porque son los campos que intercambian el frontend y el backend.

## Herramientas

- Node.js y npm.
- Visual Studio Code.
- Git y GitHub.
- MongoDB local o MongoDB Atlas.
- Extension Thunder Client para probar la API desde VS Code (opcional, pero recomendada).

Thunder Client es una herramienta de pruebas HTTP; no es una dependencia del backend ni se agrega a `package.json`.

## Requisitos de Node.js

El proyecto utiliza Mongoose 9, que requiere Node.js 20.19.0 o superior. Para instalar una version LTS reciente, consulta https://nodejs.org/en/download/.

Comprueba las herramientas desde una terminal:

```powershell
node -v
npm -v
git --version
```

## Base de datos

El script `backend/seed.js` elimina los documentos de las colecciones `pedidos`, `productos` y `usuarios` de la base indicada en `MONGODB_URI` antes de insertar los datos de prueba. Eso si, no elimina otras bases de datos, pero si se apunta a una base existente con esas colecciones, puede borrar sus documentos.

### 1. Instalar dependencias

Desde la carpeta `backend/` ejecuta:

```powershell
npm.cmd install
```

`npm.cmd` evita algunos problemas de politicas de ejecucion de PowerShell. Si `npm install` funciona normalmente, tambien puedes utilizarlo.

### 2. Crear datos de prueba

Primero confirma que `MONGODB_URI` apunta a `nova_store_individual`, no a la base de otra practica. Luego ejecuta:

```powershell
npm.cmd run seed
```

El seed crea los seis productos, que hice, y además un administrador y un cliente. Limpia previamente las colecciones `pedidos`, `productos` y `usuarios` de la base seleccionada. Ejecutalo al preparar la base por primera vez; no lo repitas despues de crear pedidos o datos que quieras conservar.

### 3. Iniciar el servidor

Desde `backend/`:

```powershell
npm.cmd run dev
```

Y ya al final abre:

```text
http://localhost:3000
```

Express sirve tanto el frontend como la API. No se necesita Live Server así que todo ready en este caso.

Para iniciar sin nodemon:

```powershell
npm.cmd start
```

Para detener el servidor: `Ctrl + C` en la terminal.

## Credenciales de prueba

Estas cuentas se crean con `npm.cmd run seed`:

| Rol | Correo | Contrasena |
|---|---|---|
| Administrador | admin@tienda.com | admin123 |
| Cliente | cliente@tienda.com | cliente123 |

Son credenciales academicas de demostracion. No reutilizarlas fuera del proyecto.

## Probar la API con Thunder Client

1. En VS Code pulsa `Ctrl + Shift + X`.
2. Busca **Thunder Client** y comprueba que el editor sea Ranga Vadhineni.
3. Pulsa **Install**.
4. Abre el icono de Thunder Client en la barra lateral y selecciona **New Request**.
5. Selecciona el metodo HTTP, escribe la URL y pulsa **Send**.
6. Para peticiones POST y PUT, abre **Body**, selecciona JSON y escribe el cuerpo.
7. Para rutas protegidas, agrega el encabezado `Authorization` con el valor `Bearer TU_TOKEN`, o configura Bearer Token en la seccion Auth.

No necesitas instalar Postman. Ya que Thunder Client es una herramienta externa de prueba y no forma parte de las dependencias del backend así que en este caso no hay problemas con eso.

### Peticiones iniciales

| Metodo | URL | Acceso |
|---|---|---|
| GET | `http://localhost:3000/api/estado` | Publico |
| GET | `http://localhost:3000/productos` | Publico |
| GET | `http://localhost:3000/productos?buscar=mouse` | Publico |
| GET | `http://localhost:3000/productos?categoria=audio` | Publico |

### Iniciar sesion como administrador

Metodo `POST`, URL `http://localhost:3000/auth/login`, Body > JSON:

```json
{
  "email": "admin@tienda.com",
  "password": "admin123"
}
```

La respuesta incluye `token`. Copialo para las peticiones protegidas de administrador.

### Crear un producto como administrador

Metodo `POST`, URL `http://localhost:3000/productos`.

En Headers agrega:

```text
Authorization: Bearer PEGA_AQUI_LO_QUE_TE_DEN
```

En Body > JSON:

```json
{
  "nombre": "Mouse Gamer de prueba",
  "descripcion": "Mouse para probar el registro desde Thunder Client",
  "precio": 1250,
  "categoria": "accesorios",
  "stock": 15,
  "imagen": "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=85"
}
```

Guarda el `_id` que devuelve MongoDB para utilizarlo en detalle, edicion y pedidos.

### Registrar un cliente

Metodo `POST`, URL `http://localhost:3000/auth/registro`, Body > JSON:

```json
{
  "nombre": "Cliente Thunder",
  "email": "cliente.thunder@example.com",
  "password": "cliente123"
}
```

### Iniciar sesion como cliente

Metodo `POST`, URL `http://localhost:3000/auth/login`, Body > JSON:

```json
{
  "email": "cliente@tienda.com",
  "password": "cliente123"
}
```

Copia el `token` devuelto para las rutas protegidas del cliente.

### Crear un pedido

Metodo `POST`, URL `http://localhost:3000/pedidos`.

Agrega el token del cliente en `Authorization: Bearer ...` y envia:

```json
{
  "items": [
    {
      "producto": "ID_REAL_DEL_PRODUCTO",
      "cantidad": 2
    }
  ]
}
```

Sustituye `ID_REAL_DEL_PRODUCTO` por el `_id` obtenido al consultar o crear un producto. No se envian precios: el backend los obtiene de MongoDB.

### Consultar pedidos

- Cliente: `GET http://localhost:3000/pedidos/mis-pedidos`, con token de cliente.
- Administrador: `GET http://localhost:3000/pedidos`, con token de administrador.

### Cambiar el estado de un pedido

Metodo `PUT`, URL `http://localhost:3000/pedidos/ID_REAL_DEL_PEDIDO/estado`.

Usa token de administrador y Body > JSON:

```json
{
  "estado": "enviado"
}
```

Estados permitidos: `pendiente`, `enviado` y `entregado`.

## Endpoints del proyecto

| Metodo | Ruta | Acceso | Descripcion |
|---|---|---|---|
| POST | `/auth/registro` | Publico | Registrar un cliente |
| POST | `/auth/login` | Publico | Iniciar sesion y recibir JWT |
| GET | `/productos` | Publico | Listar; acepta `buscar` y `categoria` |
| GET | `/productos/:id` | Publico | Detalle de producto |
| POST | `/productos` | Admin | Crear producto |
| PUT | `/productos/:id` | Admin | Actualizar producto |
| DELETE | `/productos/:id` | Admin | Eliminar producto |
| POST | `/pedidos` | Cliente | Crear pedido |
| GET | `/pedidos/mis-pedidos` | Cliente | Historial propio |
| GET | `/pedidos` | Admin | Listar todos los pedidos |
| PUT | `/pedidos/:id/estado` | Admin | Cambiar estado |

Las rutas protegidas reciben `Authorization: Bearer TOKEN`.

## Funcionalidades

- Registro de clientes e inicio de sesion con contrasenas protegidas mediante bcryptjs.
- JWT con expiracion y middleware para comprobar token y rol.
- Catalogo con imagen, detalle, busqueda por nombre y filtro por categoria.
- Carrito con cantidades editables y persistencia en `localStorage`.
- Pedidos que recalculan precios desde MongoDB y descuentan stock.
- Historial privado por cliente.
- Panel de administracion para crear, editar y eliminar productos, y cambiar estados de pedidos.
- Seed con datos de demostracion.