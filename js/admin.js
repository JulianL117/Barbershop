const catalogo = window.NextLevelCatalogo;
const API_URL = "http://localhost:3000/productos";
let productos = [];
let categorias = catalogo.obtenerCategorias();
let pedidos = catalogo.obtenerPedidos();
let productosPedidoPendiente = [];
let imagenPendiente = null;
let imagenTemporalUrl = "";
let toastTimeout;

const listaProductos = document.getElementById("admin-product-list");
const listaCategorias = document.getElementById("admin-category-list");
const filtroCategorias = document.getElementById("product-filter");
const busquedaProductos = document.getElementById("product-search");
const dialogoProducto = document.getElementById("product-dialog");
const formularioProducto = document.getElementById("product-form");
const entradaImagen = document.getElementById("product-image");
const vistaPreviaImagen = document.getElementById("product-image-preview");
const toast = document.getElementById("admin-toast");

const nombresPantalla = {
  overview: "Resumen",
  products: "Productos",
  categories: "Categorías",
  orders: "Pedidos"
};

function mostrarToast(mensaje) {
  toast.textContent = mensaje;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 3000);
}

function guardarProductos(nuevosProductos = productos) {
  try {
    catalogo.guardarProductos(nuevosProductos);
  } catch (error) {
    console.error("No se pudieron guardar los productos.", error);
    mostrarToast(error.message || "No se pudieron guardar los productos.");
    return false;
  }
  productos = nuevosProductos;
  renderizarTodo();
  return true;
}

function guardarCategorias(nuevasCategorias = categorias) {
  try {
    catalogo.guardarCategorias(nuevasCategorias);
  } catch (error) {
    console.error("No se pudieron guardar las categorías.", error);
    mostrarToast(error.message || "No se pudieron guardar las categorías.");
    return false;
  }
  categorias = nuevasCategorias;
  renderizarTodo();
  return true;
}

function guardarPedidos(nuevosPedidos) {
  try {
    catalogo.guardarPedidos(nuevosPedidos);
  } catch (error) {
    console.error("No se pudieron guardar los pedidos.", error);
    mostrarToast(error.message || "No se pudieron guardar los pedidos.");
    return false;
  }
  pedidos = nuevosPedidos;
  renderizarTodo();
  return true;
}

function crearIdCategoria() {
  return `categoria-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function formatearPrecio(precio) {
  return `$${Number(precio).toLocaleString("es-CO")}`;
}

function mostrarPantalla(pantalla) {
  document.querySelectorAll(".admin-screen").forEach((seccion) => {
    seccion.classList.toggle("is-hidden", seccion.id !== `screen-${pantalla}`);
  });
  document.querySelectorAll(".nav-item").forEach((boton) => {
    const activo = boton.dataset.screen === pantalla;
    boton.classList.toggle("active", activo);
    if (activo) boton.setAttribute("aria-current", "page");
    else boton.removeAttribute("aria-current");
  });
  document.getElementById("page-title").textContent = nombresPantalla[pantalla];
  if (pantalla === "products") renderizarProductos();
  if (pantalla === "categories") renderizarCategorias();
  if (pantalla === "overview") renderizarResumen();
  if (pantalla === "orders") renderizarPedidos();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderizarResumen() {
  document.getElementById("metric-products").textContent = productos.filter((producto) => producto.activo !== false).length;
  document.getElementById("metric-categories").textContent = categorias.length;
  document.getElementById("metric-low-stock").textContent = productos.filter(
    (producto) => producto.stock <= 2 || producto.activo === false
  ).length;
  document.getElementById("metric-orders").textContent = pedidos.filter((pedido) => pedido.estado === "pendiente").length;
}

function renderizarFiltroCategorias() {
  const seleccionActual = filtroCategorias.value;
  filtroCategorias.replaceChildren(new Option("Todas las categorías", ""));
  categorias.forEach((categoria) => {
    filtroCategorias.add(new Option(categoria.nombre, categoria.id));
  });
  filtroCategorias.value = categorias.some((categoria) => categoria.id === seleccionActual) ? seleccionActual : "";
}

function crearBoton(texto, accion, clase, etiqueta) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = texto;
  boton.dataset.action = accion;
  if (clase) boton.className = clase;
  if (etiqueta) boton.setAttribute("aria-label", etiqueta);
  return boton;
}

function crearFilaProducto(producto) {
  const fila = document.createElement("article");
  fila.className = "admin-product-row";
  fila.dataset.id = producto.id;

  const imagen = document.createElement("img");
  imagen.className = "row-image";
  imagen.src = producto.imagen || "img/nextlevel-logo.png";
  imagen.alt = "";
  imagen.onerror = () => {
    imagen.onerror = null;
    imagen.src = "img/nextlevel-logo.png";
  };

  const resumen = document.createElement("div");
  resumen.className = "row-summary";
  const lineaNombre = document.createElement("div");
  lineaNombre.className = "row-name-line";
  const nombre = document.createElement("h3");
  nombre.textContent = producto.nombre;
  const publicado = producto.activo !== false;
  const disponible = publicado && producto.stock > 0;
  const estado = document.createElement("span");
  estado.className = `availability-pill${disponible ? "" : producto.stock <= 0 ? " is-empty" : " is-paused"}`;
  estado.textContent = disponible ? "PUBLICADO" : producto.stock <= 0 ? "AGOTADO" : "PAUSADO";
  lineaNombre.append(nombre, estado);

  const detalle = document.createElement("p");
  const categoria = categorias.find((item) => item.id === producto.categoriaId)?.nombre || "Sin categoría";
  detalle.textContent = `${categoria} · ${formatearPrecio(producto.precio)}`;
  resumen.append(lineaNombre, detalle);

  const inventario = document.createElement("div");
  inventario.className = "stock-control";
  const etiquetaStock = document.createElement("span");
  etiquetaStock.textContent = "STOCK";
  const botonesStock = document.createElement("div");
  botonesStock.className = "stock-buttons";
  const stockActual = Number(producto.stock) || 0;
  botonesStock.append(
    crearBoton("−", "stock-down", "", `Reducir stock de ${producto.nombre}`),
    Object.assign(document.createElement("strong"), { textContent: stockActual }),
    crearBoton("+", "stock-up", "", `Aumentar stock de ${producto.nombre}`)
  );
  inventario.append(etiquetaStock, botonesStock);

  const acciones = document.createElement("div");
  acciones.className = "row-actions";
  acciones.append(
    crearBoton("Editar", "edit", "", `Editar ${producto.nombre}`),
    crearBoton(publicado ? "Pausar" : "Publicar", "toggle", "", `${publicado ? "Pausar" : "Publicar"} ${producto.nombre}`),
    crearBoton("Eliminar", "delete", "delete-product", `Eliminar ${producto.nombre}`)
  );

  fila.append(imagen, resumen, inventario, acciones);
  return fila;
}

function renderizarProductos() {
  renderizarFiltroCategorias();
  const busqueda = busquedaProductos.value.trim().toLocaleLowerCase("es");
  const categoriaSeleccionada = filtroCategorias.value;
  const filtrados = productos.filter((producto) => {
    const categoria = categorias.find((item) => item.id === producto.categoriaId)?.nombre || "";
    const coincideTexto = `${producto.nombre} ${producto.descripcion} ${categoria}`.toLocaleLowerCase("es").includes(busqueda);
    return coincideTexto && (!categoriaSeleccionada || producto.categoriaId === categoriaSeleccionada);
  });

  listaProductos.replaceChildren(...filtrados.map(crearFilaProducto));
  document.getElementById("product-result-count").textContent = `${filtrados.length} ${filtrados.length === 1 ? "producto" : "productos"}`;
  document.getElementById("products-empty").classList.toggle("is-hidden", filtrados.length > 0);
}

function renderizarCategorias() {
  listaCategorias.replaceChildren();
  document.getElementById("category-total").textContent = categorias.length;

  categorias.forEach((categoria) => {
    const fila = document.createElement("form");
    fila.className = "category-item";
    fila.dataset.id = categoria.id;
    const nombre = document.createElement("input");
    nombre.type = "text";
    nombre.value = categoria.nombre;
    nombre.maxLength = 40;
    nombre.required = true;
    nombre.setAttribute("aria-label", `Nombre de categoría ${categoria.nombre}`);
    const cantidad = productos.filter((producto) => producto.categoriaId === categoria.id).length;
    const conteo = document.createElement("small");
    conteo.textContent = `${cantidad} ${cantidad === 1 ? "producto" : "productos"}`;
    const guardar = document.createElement("button");
    guardar.type = "submit";
    guardar.textContent = "Guardar";
    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "remove-category";
    eliminar.dataset.action = "delete-category";
    eliminar.textContent = "Eliminar";
    eliminar.setAttribute("aria-label", `Eliminar categoría ${categoria.nombre}`);
    fila.append(nombre, conteo, guardar, eliminar);
    listaCategorias.appendChild(fila);
  });
}

function renderizarTodo() {
  renderizarResumen();
  renderizarProductos();
  renderizarCategorias();
  llenarSelectorCategorias();
  llenarSelectorProductosPedido();
  renderizarBorradorPedido();
  renderizarPedidos();
}

function llenarSelectorProductosPedido() {
  const selector = document.getElementById("order-product");
  const seleccionActual = selector.value;
  selector.replaceChildren(new Option("Selecciona un producto", ""));
  productos
    .filter((producto) => producto.activo !== false && Number(producto.stock) > 0)
    .forEach((producto) => {
      selector.add(new Option(`${producto.nombre} · ${formatearPrecio(producto.precio)} · stock ${producto.stock}`, producto.id));
    });
  selector.value = productos.some((producto) => String(producto.id) === seleccionActual && producto.activo !== false && producto.stock > 0)
    ? seleccionActual
    : "";
}

function renderizarBorradorPedido() {
  const contenedor = document.getElementById("order-draft");
  const totalElemento = document.getElementById("order-draft-total");
  contenedor.replaceChildren();
  const total = productosPedidoPendiente.reduce((suma, item) => suma + item.precio * item.cantidad, 0);
  totalElemento.textContent = formatearPrecio(total);

  if (productosPedidoPendiente.length === 0) {
    const mensaje = document.createElement("span");
    mensaje.textContent = "Selecciona un producto para empezar.";
    contenedor.appendChild(mensaje);
    return;
  }

  productosPedidoPendiente.forEach((item, indice) => {
    const fila = document.createElement("div");
    fila.className = "order-draft-item";
    const texto = document.createElement("span");
    texto.textContent = `${item.nombre} × ${item.cantidad}`;
    const precio = document.createElement("strong");
    precio.textContent = formatearPrecio(item.precio * item.cantidad);
    const quitar = crearBoton("×", "remove-draft-item", "", `Quitar ${item.nombre} del pedido`);
    quitar.dataset.index = indice;
    fila.append(texto, precio, quitar);
    contenedor.appendChild(fila);
  });
}

function crearFilaPedido(pedido) {
  const fila = document.createElement("article");
  fila.className = "admin-order-row";
  fila.dataset.id = pedido.id;

  const detalle = document.createElement("div");
  detalle.className = "order-summary";
  const titulo = document.createElement("h4");
  titulo.textContent = pedido.cliente ? pedido.cliente : `Pedido #${String(pedido.id).slice(-6)}`;
  const items = document.createElement("p");
  items.textContent = pedido.items.map((item) => `${item.nombre} × ${item.cantidad}`).join(" · ");
  const fecha = document.createElement("small");
  fecha.textContent = new Date(pedido.fecha).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
  detalle.append(titulo, items, fecha);

  const total = document.createElement("strong");
  total.className = "order-row-total";
  total.textContent = formatearPrecio(pedido.total);

  const estado = document.createElement("select");
  estado.className = "order-status";
  estado.setAttribute("aria-label", `Estado del pedido ${pedido.id}`);
  [
    ["pendiente", "Pendiente"],
    ["preparando", "En preparación"],
    ["completado", "Completado"],
    ["cancelado", "Cancelado"]
  ].forEach(([valor, etiqueta]) => estado.add(new Option(etiqueta, valor)));
  estado.value = pedido.estado;

  const eliminar = crearBoton("Eliminar", "delete-order", "delete-product", `Eliminar pedido ${pedido.id}`);
  fila.append(detalle, total, estado, eliminar);
  return fila;
}

function renderizarPedidos() {
  const lista = document.getElementById("admin-order-list");
  if (!lista) return;
  lista.replaceChildren(...[...pedidos].reverse().map(crearFilaPedido));
  const cantidad = pedidos.length;
  document.getElementById("order-total-count").textContent = `${cantidad} ${cantidad === 1 ? "pedido" : "pedidos"}`;
  document.getElementById("orders-empty").classList.toggle("is-hidden", cantidad > 0);
}

function llenarSelectorCategorias(categoriaId = "") {
  const selector = document.getElementById("product-category");
  selector.replaceChildren(new Option("Selecciona una categoría", ""));
  categorias.forEach((categoria) => selector.add(new Option(categoria.nombre, categoria.id)));
  selector.value = categorias.some((categoria) => categoria.id === categoriaId) ? categoriaId : "";
}

function abrirDialogoProducto(producto = null) {
  formularioProducto.reset();
  imagenPendiente = null;
  if (imagenTemporalUrl) URL.revokeObjectURL(imagenTemporalUrl);
  imagenTemporalUrl = "";

  document.getElementById("product-dialog-title").textContent = producto ? "Editar producto" : "Nuevo producto";
  document.getElementById("btn-save-product").textContent = producto ? "Guardar cambios" : "Guardar producto";
  document.getElementById("product-id").value = producto ? producto.id : "";
  document.getElementById("product-name").value = producto?.nombre || "";
  document.getElementById("product-description").value = producto?.descripcion || "";
  document.getElementById("product-price").value = producto?.precio ?? "";
  document.getElementById("product-stock").value = producto?.stock ?? 0;
  document.getElementById("product-active").checked = producto ? producto.activo !== false : true;
  llenarSelectorCategorias(producto?.categoriaId || "");
  vistaPreviaImagen.src = producto?.imagen || "img/nextlevel-logo.png";

  dialogoProducto.classList.remove("is-hidden");
  dialogoProducto.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  document.getElementById("product-name").focus();
}

function cerrarDialogoProducto() {
  dialogoProducto.classList.add("is-hidden");
  dialogoProducto.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  imagenPendiente = null;
  if (imagenTemporalUrl) URL.revokeObjectURL(imagenTemporalUrl);
  imagenTemporalUrl = "";
  document.getElementById("btn-new-product").focus();
}

async function comprimirImagen(archivo) {
  const mapaBits = await createImageBitmap(archivo);
  const limite = 1200;
  const escala = Math.min(1, limite / Math.max(mapaBits.width, mapaBits.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(mapaBits.width * escala));
  canvas.height = Math.max(1, Math.round(mapaBits.height * escala));
  const contexto = canvas.getContext("2d");

  if (!contexto) {
    mapaBits.close();
    throw new Error("No se pudo preparar la imagen en este navegador.");
  }

  contexto.fillStyle = "#151517";
  contexto.fillRect(0, 0, canvas.width, canvas.height);
  contexto.drawImage(mapaBits, 0, 0, canvas.width, canvas.height);
  mapaBits.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

async function manejarAccionesProducto(evento) {
  const boton = evento.target.closest("button[data-action]");
  const fila = evento.target.closest(".admin-product-row");
  if (!boton || !fila) return;

  const producto = productos.find((item) => String(item.id) === fila.dataset.id);
  if (!producto) return;

  if (boton.dataset.action === "edit") {
    abrirDialogoProducto(producto);
    return;
  }
  try {
    if (boton.dataset.action === "delete") {
      if (!window.confirm(`¿Eliminar "${producto.nombre}" del catálogo?`)) return;
        const res = await fetch(`${API_URL}/${producto.id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("No se pudo eliminar el producto.");
        productos = productos.filter((item) => item.id !== producto.id);
        renderizarTodo();
        mostrarToast("Producto eliminado del catálogo.");
        return;
    }

    if (boton.dataset.action === "toggle") {
      const activo = producto.activo === false;
      const res = await fetch(`${API_URL}/${producto.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo })
      });
      if (!res.ok) throw new Error("No se pudo actualizar el estado.");
      const data = await res.json();
      const actualizado = data.producto || { ...producto, activo };
      productos = productos.map((item) => item.id === producto.id ? actualizado : item);
      renderizarTodo();
      mostrarToast(activo ? "Producto publicado en la tienda." : "Producto pausado.");
      return;
    }

    if (boton.dataset.action === "stock-up" || boton.dataset.action === "stock-down") {
      const cambio = boton.dataset.action === "stock-up" ? 1 : -1;
      const stock = Math.max(0, (Number(producto.stock) || 0) + cambio);
      const res = await fetch(`${API_URL}/${producto.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock })
      });
      if (!res.ok) throw new Error("No se pudo actualizar el stock.");
      const data = await res.json();
      const actualizado = data.producto || { ...producto, stock };
      productos = productos.map((item) => item.id === producto.id ? actualizado : item);
      renderizarTodo();
    }
  } catch (error) {
    console.error(error);
    mostrarToast(error.message || "Error al conectar con la API.");
  }
}

function manejarGuardarProducto(evento) {
  evento.preventDefault();
  if (!formularioProducto.reportValidity()) return;

  const idActual = document.getElementById("product-id").value;
  const existente = productos.find((producto) => String(producto.id) === idActual);
  const categoriaId = document.getElementById("product-category").value;
  if (!categorias.some((categoria) => categoria.id === categoriaId)) {
    mostrarToast("Crea o selecciona una categoría antes de guardar.");
    return;
  }

  const datos = {
    nombre: document.getElementById("product-name").value.trim(),
    descripcion: document.getElementById("product-description").value.trim(),
    precio: Number(document.getElementById("product-price").value),
    stock: Number(document.getElementById("product-stock").value),
    categoriaId,
    activo: document.getElementById("product-active").checked,
    imagen: existente?.imagen || "img/nextlevel-logo.png"
  };

  const guardar = async () => {
    if (imagenPendiente) datos.imagen = await comprimirImagen(imagenPendiente);
    const url = existente ? `${API_URL}/${existente.id}` : API_URL;
    const metodo = existente ? "PUT" : "POST";

    const res = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos)
    });

    if (!res.ok) throw new Error("No se pudo guardar el producto en la API.");
    const data = await res.json();
    const productoGuardado = data.producto || data;

    productos = existente
      ? productos.map((producto) => producto.id === existente.id ? productoGuardado : producto)
      : [...productos, productoGuardado];

    renderizarTodo();
    cerrarDialogoProducto();
    mostrarToast(existente ? "Cambios guardados." : "Producto añadido a la tienda.");
  };
  guardar().catch((error) => {
    console.error("No se pudo guardar el producto.", error);
    mostrarToast(error.message || "No se pudo guardar el producto.");
  });
}

document.querySelectorAll(".nav-item").forEach((boton) => {
  boton.addEventListener("click", () => mostrarPantalla(boton.dataset.screen));
});

document.querySelectorAll("[data-go]").forEach((boton) => {
  boton.addEventListener("click", () => mostrarPantalla(boton.dataset.go));
});

document.getElementById("btn-new-product").addEventListener("click", () => abrirDialogoProducto());
document.getElementById("product-form").addEventListener("submit", manejarGuardarProducto);
listaProductos.addEventListener("click", manejarAccionesProducto);
busquedaProductos.addEventListener("input", renderizarProductos);
filtroCategorias.addEventListener("change", renderizarProductos);

document.querySelectorAll("[data-close-dialog]").forEach((boton) => {
  boton.addEventListener("click", cerrarDialogoProducto);
});

document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !dialogoProducto.classList.contains("is-hidden")) {
    cerrarDialogoProducto();
  }
});

entradaImagen.addEventListener("change", () => {
  const archivo = entradaImagen.files[0];
  if (!archivo) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
    entradaImagen.value = "";
    mostrarToast("Elige una imagen JPG, PNG o WebP.");
    return;
  }
  if (archivo.size > 8 * 1024 * 1024) {
    entradaImagen.value = "";
    mostrarToast("La imagen debe pesar menos de 8 MB.");
    return;
  }

  imagenPendiente = archivo;
  if (imagenTemporalUrl) URL.revokeObjectURL(imagenTemporalUrl);
  imagenTemporalUrl = URL.createObjectURL(archivo);
  vistaPreviaImagen.src = imagenTemporalUrl;
});

document.getElementById("category-form").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const entrada = document.getElementById("category-name");
  const nombre = entrada.value.trim();
  if (!nombre) return;

  if (categorias.some((categoria) => categoria.nombre.toLocaleLowerCase("es") === nombre.toLocaleLowerCase("es"))) {
    mostrarToast("Ya existe una categoría con ese nombre.");
    return;
  }

  if (!guardarCategorias([...categorias, { id: crearIdCategoria(), nombre }])) return;
  entrada.value = "";
  mostrarToast("Categoría creada.");
});

listaCategorias.addEventListener("submit", (evento) => {
  const fila = evento.target.closest(".category-item");
  if (!fila) return;
  evento.preventDefault();

  const categoria = categorias.find((item) => item.id === fila.dataset.id);
  const nombre = fila.querySelector("input").value.trim();
  if (!categoria || !nombre) return;
  if (categorias.some((item) => item.id !== categoria.id && item.nombre.toLocaleLowerCase("es") === nombre.toLocaleLowerCase("es"))) {
    mostrarToast("Ya existe una categoría con ese nombre.");
    return;
  }

  if (guardarCategorias(categorias.map((item) => item.id === categoria.id ? { ...item, nombre } : item))) {
    mostrarToast("Nombre de categoría actualizado.");
  }
});

listaCategorias.addEventListener("click", (evento) => {
  const boton = evento.target.closest('[data-action="delete-category"]');
  const fila = evento.target.closest(".category-item");
  if (!boton || !fila) return;

  const categoria = categorias.find((item) => item.id === fila.dataset.id);
  if (!categoria) return;
  if (categorias.length <= 1) {
    mostrarToast("Mantén al menos una categoría para organizar los productos.");
    return;
  }
  const asignados = productos.filter((producto) => producto.categoriaId === categoria.id).length;
  if (asignados > 0) {
    mostrarToast(`Reasigna los ${asignados} productos antes de eliminar esta categoría.`);
    return;
  }
  if (!window.confirm(`¿Eliminar la categoría "${categoria.nombre}"?`)) return;

  if (guardarCategorias(categorias.filter((item) => item.id !== categoria.id))) {
    mostrarToast("Categoría eliminada.");
  }
});

document.getElementById("btn-add-order-item").addEventListener("click", () => {
  const productoId = document.getElementById("order-product").value;
  const producto = productos.find((item) => String(item.id) === productoId);
  const cantidad = Number(document.getElementById("order-quantity").value);

  if (!producto || !Number.isInteger(cantidad) || cantidad < 1) {
    mostrarToast("Selecciona un producto y una cantidad válida.");
    return;
  }

  const existente = productosPedidoPendiente.find((item) => item.id === producto.id);
  const cantidadActual = existente?.cantidad || 0;
  if (cantidadActual + cantidad > Number(producto.stock)) {
    mostrarToast(`Sólo hay ${producto.stock} unidades de ${producto.nombre} disponibles.`);
    return;
  }

  const itemPedido = { id: producto.id, nombre: producto.nombre, precio: Number(producto.precio), cantidad: cantidadActual + cantidad };
  productosPedidoPendiente = existente
    ? productosPedidoPendiente.map((item) => item.id === producto.id ? itemPedido : item)
    : [...productosPedidoPendiente, itemPedido];
  renderizarBorradorPedido();
  document.getElementById("order-quantity").value = 1;
});

document.getElementById("order-draft").addEventListener("click", (evento) => {
  const boton = evento.target.closest('[data-action="remove-draft-item"]');
  if (!boton) return;
  productosPedidoPendiente = productosPedidoPendiente.filter((_, indice) => indice !== Number(boton.dataset.index));
  renderizarBorradorPedido();
});

document.getElementById("order-form").addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (productosPedidoPendiente.length === 0) {
    mostrarToast("Añade al menos un producto al pedido.");
    return;
  }

  const cliente = document.getElementById("order-customer").value.trim();
  const nuevoPedido = {
    id: `pedido-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fecha: new Date().toISOString(),
    cliente,
    estado: "pendiente",
    items: productosPedidoPendiente.map((item) => ({ ...item })),
    total: productosPedidoPendiente.reduce((suma, item) => suma + item.precio * item.cantidad, 0)
  };

  if (!guardarPedidos([...pedidos, nuevoPedido])) return;
  productosPedidoPendiente = [];
  evento.currentTarget.reset();
  document.getElementById("order-quantity").value = 1;
  mostrarToast("Pedido registrado como pendiente.");
});

document.getElementById("admin-order-list").addEventListener("change", (evento) => {
  const selector = evento.target.closest(".order-status");
  const fila = evento.target.closest(".admin-order-row");
  if (!selector || !fila) return;
  const estado = selector.value;
  if (!["pendiente", "preparando", "completado", "cancelado"].includes(estado)) return;
  const pedidoId = fila.dataset.id;
  const pedidosActualizados = pedidos.map((pedido) => pedido.id === pedidoId ? { ...pedido, estado } : pedido);
  if (guardarPedidos(pedidosActualizados)) mostrarToast("Estado del pedido actualizado.");
});

document.getElementById("admin-order-list").addEventListener("click", (evento) => {
  const boton = evento.target.closest('[data-action="delete-order"]');
  const fila = evento.target.closest(".admin-order-row");
  if (!boton || !fila) return;
  if (!window.confirm("¿Eliminar este pedido del registro local?")) return;
  if (guardarPedidos(pedidos.filter((pedido) => pedido.id !== fila.dataset.id))) {
    mostrarToast("Pedido eliminado del registro.");
  }
});

window.addEventListener("storage", (evento) => {
  if (evento.key === catalogo.claveProductos) productos = catalogo.obtenerProductos();
  if (evento.key === catalogo.claveCategorias) categorias = catalogo.obtenerCategorias();
  if (evento.key === catalogo.clavePedidos) pedidos = catalogo.obtenerPedidos();
  renderizarTodo();
});

async function cargarProductosDesdeAPI() {
  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) throw new Error("Error al conectar con la API");
    const data = await respuesta.json();
    productos = Array.isArray(data) ? data : data.productos || [];
  } catch (error) {
    console.error("No se pudieron cargar los productos de la API.", error);
    mostrarToast("No se pudo conectar con el servidor (npm run dev).");
  }
  renderizarTodo();
}

cargarProductosDesdeAPI();
