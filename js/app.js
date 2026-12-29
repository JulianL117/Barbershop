// Catálogo de productos disponibles en la tienda.
const productos = [
  {
    id: 1,
    nombre: "Cera Mate Profesional",
    descripcion: "Fijación fuerte con acabado natural sin brillo.",
    precio: 35000,
    imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Cera+Mate"
  },
  {
    id: 2,
    nombre: "Aceite para Barba",
    descripcion: "Hidrata, suaviza y da un aroma amaderado.",
    precio: 28000,
    imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Aceite+Barba"
  },
  {
    id: 3,
    nombre: "Shampoo Anticaspa Barber",
    descripcion: "Limpieza profunda con extracto de menta.",
    precio: 42000,
    imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Shampoo"
  },
  {
    id: 4,
    nombre: "Loción Aftershave",
    descripcion: "Calma la irritación después del afeitado.",
    precio: 30000,
    imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Aftershave"
  }
];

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
  productos.forEach((producto, indice) => {
    const tarjeta = document.createElement("article");
    const etiqueta = indice === 0 ? "TOP VENTAS" : indice === 1 ? "FAVORITO" : indice === 2 ? "PRO" : "ESENCIAL";
    tarjeta.classList.add("tarjeta-producto");
    tarjeta.style.animationDelay = `${indice * 90}ms`;
    tarjeta.innerHTML = `
      <div class="product-image-wrap">
        <img src="${producto.imagen}" alt="${producto.nombre}" loading="lazy">
        <span class="product-badge">${etiqueta}</span>
      </div>
      <div class="product-info">
        <span class="product-kicker">NEXTLEVEL / ${String(producto.id).padStart(2, "0")}</span>
        <h3>${producto.nombre}</h3>
        <p>${producto.descripcion}</p>
        <div class="product-purchase">
          <span class="precio">$${producto.precio.toLocaleString("es-CO")}</span>
          <button class="btn-agregar" type="button" onclick="agregarAlCarrito(${producto.id})">
            Agregar al carrito
          </button>
        </div>
      </div>
    `;
    listaProductos.appendChild(tarjeta);
  });
}

// Agrega una unidad, actualiza el indicador y persiste el cambio.
function agregarAlCarrito(idProducto) {
  const productoEncontrado = productos.find((producto) => producto.id === idProducto);

  if (!productoEncontrado) {
    console.error(`No se encontró el producto con ID ${idProducto}.`);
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
      fila.innerHTML = `
        <span class="cart-item-name">${producto.nombre}<span>Producto NextLevel</span></span>
        <strong>$${producto.precio.toLocaleString("es-CO")}</strong>
      `;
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

mostrarProductos();
actualizarContador();
