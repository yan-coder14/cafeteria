// SERVIDOR: entrega la página web, la lista de cafés y guarda los pedidos.
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PUERTO = process.env.PORT || 3000;
const ARCHIVO_PRODUCTOS = path.join(__dirname, 'productos.json');
const ARCHIVO_PEDIDOS = path.join(__dirname, 'pedidos.json');

const productos = JSON.parse(fs.readFileSync(ARCHIVO_PRODUCTOS, 'utf8'));

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Guardar y leer pedidos (en un archivo, sin base de datos) ---

function leerPedidos() {
  if (!fs.existsSync(ARCHIVO_PEDIDOS)) return [];
  return JSON.parse(fs.readFileSync(ARCHIVO_PEDIDOS, 'utf8'));
}

function guardarPedido(pedido) {
  const pedidos = leerPedidos();
  pedido.numero = pedidos.length + 1;
  pedidos.push(pedido);
  fs.writeFileSync(ARCHIVO_PEDIDOS, JSON.stringify(pedidos, null, 2));
  return pedido;
}

// Devuelve el texto sin espacios sobrantes, o '' si no es un texto.
function limpiar(valor) {
  return typeof valor === 'string' ? valor.trim().slice(0, 200) : '';
}

// --- Rutas de la API ---

// Lista de cafés
app.get('/api/productos', (req, res) => {
  res.json(productos);
});

// Crear un pedido
app.post('/api/pedidos', (req, res) => {
  const datos = req.body || {};
  const error = (mensaje) => res.status(400).json({ error: mensaje });

  const nombre = limpiar(datos.nombre);
  const telefono = limpiar(datos.telefono);
  const direccion = limpiar(datos.direccion);
  const indicaciones = limpiar(datos.indicaciones);

  if (!nombre) return error('Escribe tu nombre.');
  if (!telefono) return error('Escribe tu teléfono.');
  if (!['recoger', 'domicilio'].includes(datos.entrega)) {
    return error('Elige si quieres recoger el pedido o recibirlo a domicilio.');
  }
  if (datos.entrega === 'domicilio' && !direccion) {
    return error('Escribe la dirección de entrega.');
  }
  if (!Array.isArray(datos.cafes) || datos.cafes.length === 0) {
    return error('Añade al menos un café.');
  }

  // El precio se toma siempre de productos.json, nunca de lo que envía el navegador.
  const cafes = [];
  for (const linea of datos.cafes) {
    const producto = productos.find((p) => p.id === linea?.id);
    const cantidad = linea?.cantidad;
    if (!producto) return error('Uno de los cafés ya no está disponible.');
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 50) {
      return error('La cantidad de cada café debe estar entre 1 y 50.');
    }
    cafes.push({ nombre: producto.nombre, precio: producto.precio, cantidad });
  }
  const suma = cafes.reduce((total, c) => total + c.precio * c.cantidad, 0);

  const pedido = guardarPedido({
    fecha: new Date().toISOString(),
    nombre,
    telefono,
    entrega: datos.entrega,
    // La dirección solo se guarda si el pedido es a domicilio.
    ...(datos.entrega === 'domicilio' && { direccion, indicaciones }),
    cafes,
    total: Math.round(suma * 100) / 100,
  });

  res.status(201).json(pedido);
});

// Cualquier error inesperado
app.use((err, req, res, next) => {
  const estado = err.status || 500;
  if (estado === 500) console.error(err);
  res.status(estado).json({ error: 'No se pudo procesar el pedido. Inténtalo de nuevo.' });
});

app.listen(PUERTO, () => {
  console.log(`Cafetería abierta en http://localhost:${PUERTO}`);
});
