# Bugfix Requirements Document

## Introduction

Dos bugs relacionados afectan el módulo de artículos (`/articulos`) de la aplicación Next.js + Prisma:

1. **Error "Failed to fetch" al crear artículos**: Tanto usuarios regulares (a través del botón flotante `AddNewsButton`) como administradores (a través del modal `NewsCrudModal`) reciben el error `⚠️ Failed to fetch` al enviar el formulario de creación de artículos, aunque todos los campos estén correctamente completados. La causa raíz es que `NEXT_PUBLIC_API_URL` no está definida en el entorno del frontend, por lo que las llamadas `fetch` apuntan al fallback `http://localhost:4000` en lugar de al servidor backend real. Adicionalmente, el modal de administrador envía `autorId: 1` hardcodeado en lugar del ID del usuario autenticado.

2. **Lista de artículos no carga datos reales**: La página pública `/articulos` no muestra artículos reales de la base de datos. El panel de revisión de administrador (`ArticulosRevisionPanel`) tampoco muestra datos reales por el mismo problema de URL. Ambos componentes dependen de `NEXT_PUBLIC_API_URL` para construir las URLs de la API.

---

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN un usuario autenticado (rol `usuario` o `admin`) completa el formulario de creación de artículo y lo envía THEN el sistema muestra el error "⚠️ Failed to fetch" y no crea el artículo

1.2 WHEN el administrador crea un artículo desde `NewsCrudModal` THEN el sistema envía `autorId: 1` hardcodeado en el body en lugar del ID del usuario administrador autenticado

1.3 WHEN la página pública `/articulos` carga THEN el sistema no muestra artículos reales de la base de datos (la lista aparece vacía o con error de red)

1.4 WHEN el administrador abre el panel de revisión de artículos (`ArticulosRevisionPanel`) y selecciona cualquier pestaña de estado (Pendientes, Publicados, Rechazados, Ocultos, Todos) THEN el sistema no muestra artículos reales de la base de datos

1.5 WHEN `NEXT_PUBLIC_API_URL` no está definida en el entorno del frontend THEN el sistema usa el fallback `http://localhost:4000`, que no es accesible desde el navegador del cliente en entornos de producción o staging

### Expected Behavior (Correct)

2.1 WHEN un usuario autenticado completa el formulario de creación de artículo y lo envía THEN el sistema SHALL realizar la petición `POST /api/articulos` al backend correcto y crear el artículo exitosamente

2.2 WHEN el administrador crea un artículo desde `NewsCrudModal` THEN el sistema SHALL enviar el `autorId` del usuario administrador actualmente autenticado (obtenido desde el contexto `useUser`)

2.3 WHEN la página pública `/articulos` carga THEN el sistema SHALL obtener y mostrar únicamente los artículos con estado `PUBLICADO` desde la base de datos real

2.4 WHEN el administrador abre el panel de revisión y selecciona una pestaña de estado THEN el sistema SHALL mostrar los artículos reales de la base de datos filtrados por ese estado

2.5 WHEN `NEXT_PUBLIC_API_URL` está correctamente configurada en el entorno del frontend THEN el sistema SHALL usar esa URL para todas las llamadas a la API del módulo de artículos

### Unchanged Behavior (Regression Prevention)

3.1 WHEN un usuario regular envía un artículo THEN el sistema SHALL CONTINUE TO asignar automáticamente el estado `PENDIENTE_APROBACION` (el backend fuerza este estado para rol `usuario`)

3.2 WHEN un administrador crea un artículo THEN el sistema SHALL CONTINUE TO permitir especificar el estado en el body de la petición

3.3 WHEN el administrador aprueba un artículo desde el panel de revisión THEN el sistema SHALL CONTINUE TO cambiar el estado del artículo a `PUBLICADO` mediante `PUT /api/articulos/:id/aprobar`

3.4 WHEN el administrador rechaza un artículo con o sin motivo THEN el sistema SHALL CONTINUE TO cambiar el estado a `RECHAZADO` y guardar el motivo mediante `PUT /api/articulos/:id/rechazar`

3.5 WHEN el administrador oculta un artículo desde la lista THEN el sistema SHALL CONTINUE TO cambiar el estado a `OCULTO` mediante `DELETE /api/articulos/:id`

3.6 WHEN un usuario no autenticado visita la página `/articulos` THEN el sistema SHALL CONTINUE TO mostrar únicamente artículos con estado `PUBLICADO` (comportamiento público del endpoint `GET /api/articulos`)

3.7 WHEN el formulario de creación muestra el estado de éxito THEN el sistema SHALL CONTINUE TO diferenciar entre `success_pending` (usuario regular) y `success_published` (administrador)
