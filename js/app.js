// El catálogo y las categorías también se editan desde admin.html.
const API_URL = "http://localhost:3000/productos";
let productos = [];
let categorias = window.NextLevelCatalogo.obtenerCategorias();

const listaProductos = document.getElementById("lista-productos");
const btnCarrito = document.getElementById("btn-carrito");
const contadorCarrito = document.getElementById("contador-carrito");
const modalCarrito = document.getElementById("modal-carrito");
const btnCerrarModal = document.getElementById("btn-cerrar-modal");
const itemsCarrito = document.getElementById("items-carrito");
const totalCarrito = document.getElementById("total-carrito");
const btnVaciar = document.getElementById("btn-vaciar");
const btnWhatsapp = document.getElementById("btn-whatsapp");
const toast = document.getElementById("toast");

// Conservamos el formato de productos que ya se guarda en el navegador.
let carrito = JSON.parse(localStorage.getItem("carritoBarberia")) || [];
let temporizadorToast;

function guardarCarrito() {
  localStorage.setItem("carritoBarberia", JSON.stringify(carrito));
}

function actualizarContador() {
  contadorCarrito.textContent = carrito.length;
  btnCarrito.setAttribute("aria-label", `Abrir carrito, ${carrito.length} productos`);
}

function mostrarToast(mensaje) {
  toast.textContent = mensaje;
  toast.classList.add("visible");
  window.clearTimeout(temporizadorToast);
  temporizadorToast = window.setTimeout(() => {
    toast.classList.remove("visible");
  }, 2600);
}

// Dibuja las tarjetas y aplica un retraso corto para su entrada escalonada.
function mostrarProductos() {
  listaProductos.innerHTML = "";

  productos.forEach((producto, indice) => {
    const tarjeta = document.createElement("article");
    tarjeta.classList.add("tarjeta-producto");
    tarjeta.style.animationDelay = `${indice * 90}ms`;
    const agotado = producto.stock <= 0;
    const disponible = producto.activo !== false && !agotado;
    const categoria = categorias.find((item) => item.id === producto.categoriaId)?.nombre || "Sin categoría";
    const etiqueta = agotado ? "AGOTADO" : producto.activo === false ? "PAUSADO" : indice === 0 ? "TOP VENTAS" : "ESENCIAL";
    const imagenWrap = document.createElement("div");
    const imagen = document.createElement("img");
    const badge = document.createElement("span");
    const informacion = document.createElement("div");
    const kicker = document.createElement("span");
    const nombre = document.createElement("h3");
    const descripcion = document.createElement("p");
    const compra = document.createElement("div");
    const precio = document.createElement("span");
    const botonAgregar = document.createElement("button");

    imagenWrap.className = "product-image-wrap";
    imagen.src = producto.imagen;
    imagen.alt = producto.nombre;
    imagen.loading = "lazy";
    badge.className = "product-badge";
    badge.textContent = etiqueta;
    imagenWrap.append(imagen, badge);

    informacion.className = "product-info";
    kicker.className = "product-kicker";
    kicker.textContent = categoria;
    nombre.textContent = producto.nombre;
    descripcion.textContent = producto.descripcion;
    compra.className = "product-purchase";
    precio.className = "precio";
    precio.textContent = `$${Number(producto.precio).toLocaleString("es-CO")}`;
    botonAgregar.className = "btn-agregar";
    botonAgregar.type = "button";
    botonAgregar.textContent = disponible ? "Agregar al carrito" : "No disponible";
    botonAgregar.disabled = !disponible;
    botonAgregar.addEventListener("click", () => agregarAlCarrito(producto.id));
    compra.append(precio, botonAgregar);
    informacion.append(kicker, nombre, descripcion, compra);
    tarjeta.append(imagenWrap, informacion);
    listaProductos.appendChild(tarjeta);
  });
}

// Agrega una unidad, actualiza el indicador y persiste el cambio.
function agregarAlCarrito(idProducto) {
  const productoEncontrado = productos.find((producto) => producto.id === idProducto);

  if (!productoEncontrado || productoEncontrado.activo === false || productoEncontrado.stock <= 0) {
    mostrarToast("Este producto no está disponible en este momento.");
    return;
  }

  carrito.push(productoEncontrado);
  guardarCarrito();
  actualizarContador();
  actualizarVistaCarrito();

  contadorCarrito.classList.remove("pulse");
  void contadorCarrito.offsetWidth;
  contadorCarrito.classList.add("pulse");
  mostrarToast("Producto agregado al carrito");
}

function abrirCarrito() {
  actualizarVistaCarrito();
  modalCarrito.classList.remove("oculto");
  modalCarrito.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  btnCerrarModal.focus();
}

function cerrarCarrito() {
  modalCarrito.classList.add("oculto");
  modalCarrito.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  btnCarrito.focus();
}

// Pinta el contenido del carrito y calcula el total del pedido.
function actualizarVistaCarrito() {
  itemsCarrito.innerHTML = "";
  let total = 0;

  if (carrito.length === 0) {
    itemsCarrito.innerHTML = `
      <div class="cart-empty">
        <strong>Tu carrito está vacío.</strong>
        <span>El siguiente nivel empieza con una buena elección.</span>
      </div>
    `;
  } else {
    carrito.forEach((producto) => {
      total += producto.precio;
      const fila = document.createElement("div");
      fila.classList.add("item-carrito");
      const nombre = document.createElement("span");
      const detalle = document.createElement("span");
      const precio = document.createElement("strong");
      nombre.className = "cart-item-name";
      nombre.textContent = producto.nombre;
      detalle.textContent = "Producto NextLevel";
      nombre.appendChild(detalle);
      precio.textContent = `$${Number(producto.precio).toLocaleString("es-CO")}`;
      fila.append(nombre, precio);
      itemsCarrito.appendChild(fila);
    });
  }

  totalCarrito.textContent = total.toLocaleString("es-CO");
}

btnCarrito.addEventListener("click", abrirCarrito);
btnCerrarModal.addEventListener("click", cerrarCarrito);
modalCarrito.querySelector(".modal-backdrop").addEventListener("click", cerrarCarrito);

document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !modalCarrito.classList.contains("oculto")) {
    cerrarCarrito();
  }
});

btnVaciar.addEventListener("click", () => {
  carrito = [];
  guardarCarrito();
  actualizarContador();
  actualizarVistaCarrito();
});

// Arma el mensaje del pedido y conserva el envío actual a WhatsApp.
btnWhatsapp.addEventListener("click", () => {
  if (carrito.length === 0) {
    mostrarToast("Agrega al menos un producto antes de enviar el pedido.");
    return;
  }

  let mensaje = "Hola! Quiero hacer este pedido en la barbería:\n\n";
  let total = 0;

  carrito.forEach((producto) => {
    mensaje += `- ${producto.nombre}: $${producto.precio.toLocaleString("es-CO")}\n`;
    total += producto.precio;
  });

  mensaje += `\n*Total a pagar: $${total.toLocaleString("es-CO")}*`;

  // Cambia este número por el del barbero (57 = código de Colombia).
  const telefono = "573001234567";
  const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, "_blank");
});

async function cargarProductos() {
  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) {
      throw new Error("No se pudo conectar con la API");
    }

    const data = await respuesta.json();

    // Como tu db.json tiene { "productos": [...] }, leemos data.productos
    // (Si algún día devuelves el arreglo directo [...], también funciona)
    productos = Array.isArray(data) ? data : data.productos || [];

    mostrarProductos();
  } catch (error) {
    console.error("Error cargando productos:", error);
    listaProductos.innerHTML = `
      <p class="error-api">
        No pudimos cargar los productos. Verifica que el servidor (npm run dev) esté encendido.
      </p>
    `;
  }
}

cargarProductos();
actualizarContador();

// Si el panel cambia los datos en otra pestaña, la tienda se actualiza al instante.
window.addEventListener("storage", (evento) => {
  if (evento.key === window.NextLevelCatalogo.claveProductos) {
    productos = window.NextLevelCatalogo.obtenerProductos();
    mostrarProductos();
  }
  if (evento.key === window.NextLevelCatalogo.claveCategorias) {
    categorias = window.NextLevelCatalogo.obtenerCategorias();
    mostrarProductos();
  }
});
