// Compartimos catálogo y categorías entre la tienda y el panel local.
(function () {
  const claveProductos = "nextLevelProductos";
  const claveCategorias = "nextLevelCategorias";
  const clavePedidos = "nextLevelPedidos";

  const categoriasIniciales = [
    { id: "cabello", nombre: "Cabello" },
    { id: "barba", nombre: "Barba" },
    { id: "cuidado", nombre: "Cuidado personal" }
  ];

  const productosIniciales = [
    {
      id: 1,
      nombre: "Cera Mate Profesional",
      descripcion: "Fijación fuerte con acabado natural sin brillo.",
      precio: 35000,
      imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Cera+Mate",
      categoriaId: "cabello",
      stock: 12,
      activo: true
    },
    {
      id: 2,
      nombre: "Aceite para Barba",
      descripcion: "Hidrata, suaviza y da un aroma amaderado.",
      precio: 28000,
      imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Aceite+Barba",
      categoriaId: "barba",
      stock: 10,
      activo: true
    },
    {
      id: 3,
      nombre: "Shampoo Anticaspa Barber",
      descripcion: "Limpieza profunda con extracto de menta.",
      precio: 42000,
      imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Shampoo",
      categoriaId: "cabello",
      stock: 8,
      activo: true
    },
    {
      id: 4,
      nombre: "Loción Aftershave",
      descripcion: "Calma la irritación después del afeitado.",
      precio: 30000,
      imagen: "https://via.placeholder.com/300x200/1e1e1e/d4af37?text=Aftershave",
      categoriaId: "cuidado",
      stock: 6,
      activo: true
    }
  ];

  function leerLista(clave, iniciales) {
    const guardado = localStorage.getItem(clave);

    if (guardado === null) {
      guardarLista(clave, iniciales);
      return iniciales;
    }

    const datos = JSON.parse(guardado);
    if (!Array.isArray(datos)) {
      throw new Error(`Los datos guardados en "${clave}" no tienen un formato válido.`);
    }

    return datos;
  }

  function guardarLista(clave, datos) {
    try {
      localStorage.setItem(clave, JSON.stringify(datos));
    } catch (error) {
      console.error(`No se pudo guardar la lista "${clave}".`, error);
      throw new Error("No se pudieron guardar los cambios. Revisa el espacio disponible del navegador.");
    }
  }

  window.NextLevelCatalogo = {
    obtenerProductos: () => leerLista(claveProductos, productosIniciales),
    guardarProductos: (productos) => guardarLista(claveProductos, productos),
    obtenerCategorias: () => leerLista(claveCategorias, categoriasIniciales),
    guardarCategorias: (categorias) => guardarLista(claveCategorias, categorias),
    obtenerPedidos: () => leerLista(clavePedidos, []),
    guardarPedidos: (pedidos) => guardarLista(clavePedidos, pedidos),
    claveProductos,
    claveCategorias,
    clavePedidos
  };
})();
