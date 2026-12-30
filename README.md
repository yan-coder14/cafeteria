# Cafetería

Tienda de cafés con recogida o entrega a domicilio.

## Ponerla en marcha

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install
```

```bash
npm start
```

Abre http://localhost:3000

## Qué hace cada archivo

| Archivo | Para qué sirve |
| --- | --- |
| `productos.json` | Los cafés y sus precios. Reinicia el servidor tras cambiarlo. |
| `server.js` | El servidor: entrega la web, comprueba y guarda los pedidos. |
| `public/index.html` | La estructura de la página. |
| `public/styles.css` | Los colores y el diseño. |
| `public/app.js` | El carrito, la opción de entrega y el envío del pedido. |
| `pedidos.json` | Los pedidos recibidos. Se crea solo con el primer pedido. |

En `productos.json`, `capas` dibuja el vaso de abajo arriba: cada número es el
porcentaje de altura. Ingredientes: `cafe`, `chocolate`, `agua`, `leche`, `espuma`.

## API

- `GET /api/productos`: lista de cafés.
- `POST /api/pedidos`: crea un pedido.
