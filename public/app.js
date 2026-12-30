// PÁGINA: muestra los cafés, maneja el carrito y envía el pedido al servidor.

const $ = (id) => document.getElementById(id);
const dinero = (cantidad) => '$' + cantidad.toFixed(2);

let productos = [];
const carrito = {}; // Ejemplo: { 1: 2 } significa "2 unidades del café con id 1"

// --- 1. Mostrar los cafés ---

async function cargarMenu() {
  try {
    const respuesta = await fetch('/api/productos');
    if (!respuesta.ok) throw new Error();
    productos = await respuesta.json();
  } catch {
    $('menu').innerHTML = '<li>No se pudo cargar el menú. Recarga la página.</li>';
    return;
  }

  $('menu').innerHTML = productos.map((cafe) => `
    <li class="cafe">
      <div class="dibujo" aria-hidden="true"><div class="vaso">
        ${Object.entries(cafe.capas).map(([ingrediente, alto]) =>
          `<div class="capa-${ingrediente}" style="height:${alto}%"></div>`).join('')}
      </div></div>
      <h3>${cafe.nombre}</h3>
      <p>${cafe.descripcion}</p>
      <div class="cafe-pie">
        <span class="precio">${dinero(cafe.precio)}</span>
        <button class="anadir" data-id="${cafe.id}" data-cambio="1" aria-label="Añadir ${cafe.nombre}">Añadir</button>
      </div>
    </li>`).join('');
}

// --- 2. Carrito ---

function mostrarCarrito() {
  const lineas = productos.filter((cafe) => carrito[cafe.id]);
  const total = lineas.reduce((suma, cafe) => suma + cafe.precio * carrito[cafe.id], 0);
  const unidades = lineas.reduce((suma, cafe) => suma + carrito[cafe.id], 0);

  $('carrito').innerHTML = lineas.map((cafe) => `
    <li>
      <span class="nombre">${cafe.nombre}</span>
      <div class="cantidad">
        <button data-id="${cafe.id}" data-cambio="-1" aria-label="Quitar un ${cafe.nombre}">−</button>
        <span>${carrito[cafe.id]}</span>
        <button data-id="${cafe.id}" data-cambio="1" aria-label="Añadir un ${cafe.nombre}">+</button>
      </div>
      <span class="precio">${dinero(cafe.precio * carrito[cafe.id])}</span>
    </li>`).join('');

  $('total').textContent = dinero(total);
  $('carrito-vacio').hidden = unidades > 0;
  $('enviar').disabled = unidades === 0;
  $('barra-movil').hidden = unidades === 0;
  $('barra-movil').textContent = `Ver pedido (${unidades}): ${dinero(total)}`;
}

// Un solo "click" para todos los botones de añadir y quitar
document.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-cambio]');
  if (!boton) return;
  const { id, cambio } = boton.dataset;
  if (!$('confirmacion').hidden) empezarOtroPedido();
  carrito[id] = Math.min(50, Math.max(0, (carrito[id] || 0) + Number(cambio)));
  mostrarCarrito();
  // Al redibujar se pierde el foco del teclado: lo devolvemos al mismo botón.
  if (!boton.isConnected) {
    $('carrito').querySelector(`[data-id="${id}"][data-cambio="${cambio}"]`)?.focus();
  }
});

// --- 3. Recoger o a domicilio ---

function mostrarDireccion() {
  const esDomicilio = $('formulario').elements.entrega.value === 'domicilio';
  $('datos-domicilio').hidden = !esDomicilio;
  $('datos-domicilio').disabled = !esDomicilio; // desactivado = ni se exige ni se envía
}
document.querySelectorAll('[name="entrega"]').forEach((opcion) => {
  opcion.addEventListener('change', mostrarDireccion);
});

// --- 4. Enviar el pedido ---

$('formulario').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  $('error').textContent = '';
  $('enviar').disabled = true;

  const datos = Object.fromEntries(new FormData($('formulario')));
  datos.cafes = Object.entries(carrito)
    .filter(([, cantidad]) => cantidad > 0)
    .map(([id, cantidad]) => ({ id: Number(id), cantidad }));

  try {
    const respuesta = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
    const resultado = await respuesta.json();
    if (respuesta.ok) mostrarConfirmacion(resultado);
    else $('error').textContent = resultado.error;
  } catch {
    $('error').textContent = 'No hay conexión con la cafetería. Inténtalo de nuevo.';
  }
  $('enviar').disabled = !Object.values(carrito).some((cantidad) => cantidad > 0);
});

function mostrarConfirmacion(pedido) {
  $('confirmacion-titulo').textContent = `Pedido n.º ${pedido.numero} recibido`;
  $('confirmacion-texto').textContent = pedido.entrega === 'domicilio'
    ? `Gracias, ${pedido.nombre}. Lo llevaremos a ${pedido.direccion}. Total: ${dinero(pedido.total)}.`
    : `Gracias, ${pedido.nombre}. Di tu número de pedido al recogerlo. Total: ${dinero(pedido.total)}.`;
  $('zona-pedido').hidden = true;
  $('confirmacion').hidden = false;
  Object.keys(carrito).forEach((id) => delete carrito[id]);
  mostrarCarrito();
  $('confirmacion').focus();
}

function empezarOtroPedido() {
  $('confirmacion').hidden = true;
  $('zona-pedido').hidden = false;
}
$('nuevo-pedido').addEventListener('click', empezarOtroPedido);

// En el móvil, la barra "Ver pedido" se esconde cuando el pedido ya está a la vista.
new IntersectionObserver(([pedido]) => {
  $('barra-movil').classList.toggle('escondida', pedido.isIntersecting);
}).observe($('pedido'));

// --- Inicio ---
mostrarDireccion();
mostrarCarrito();
cargarMenu();
