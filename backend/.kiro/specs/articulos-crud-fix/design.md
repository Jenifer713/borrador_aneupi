# Artículos CRUD Fix — Diseño Técnico del Bugfix

## Overview

Este documento formaliza el diseño técnico para corregir dos bugs relacionados en el módulo de artículos del frontend Next.js (`backend/`):

1. **Bug de URL de API**: `NEXT_PUBLIC_API_URL` no está definida en `backend/.env`, por lo que todos los componentes usan el fallback `http://localhost:4000`. En entornos distintos al desarrollo local del desarrollador, esta URL no es accesible desde el navegador del cliente, causando errores "Failed to fetch" en creación de artículos y en la carga de listados.

2. **Bug de `autorId` hardcodeado**: `news-crud-modal.tsx` envía `autorId: 1` fijo en el body del `POST /api/articulos`, en lugar de usar el `userId` del usuario administrador autenticado obtenido desde `useUser()`.

La estrategia de fix es mínima y quirúrgica: agregar la variable de entorno faltante y reemplazar el literal `1` por `userId` del contexto. No se requieren cambios de arquitectura.

---

## Glossary

- **Bug_Condition (C)**: La condición que activa el bug — ausencia de `NEXT_PUBLIC_API_URL` en el entorno del frontend, o presencia de `autorId: 1` hardcodeado en el body de creación de artículos.
- **Property (P)**: El comportamiento correcto esperado — las llamadas fetch usan la URL configurada, y el `autorId` enviado coincide con el `userId` del usuario autenticado.
- **Preservation**: Los comportamientos existentes que no deben cambiar: flujo de aprobación/rechazo, estados diferenciados `success_pending`/`success_published`, comportamiento público de la página `/articulos`, y todas las operaciones CRUD del panel de administrador.
- **`NEXT_PUBLIC_API_URL`**: Variable de entorno de Next.js con prefijo `NEXT_PUBLIC_` que se expone al bundle del cliente en tiempo de build. Debe estar definida en `backend/.env` para que `process.env.NEXT_PUBLIC_API_URL` tenga valor en el navegador.
- **`useUser()`**: Hook del contexto `backend/contexts/user-context.tsx` que expone `{ userRole, userId, token, setUserRole, login, isLoggedIn, logout }`. `userId` es `number | null`.
- **`NewsCrudModal`**: Componente `backend/components/news-crud-modal.tsx` — modal de administración de artículos para usuarios con rol `admin`. Contiene el bug de `autorId` hardcodeado.
- **`AddNewsButton`**: Componente `backend/components/add-news-button.tsx` — botón flotante para usuarios autenticados. Ya usa `userId` correctamente; solo depende de que `NEXT_PUBLIC_API_URL` esté definida.
- **`ArticulosRevisionPanel`**: Componente `backend/components/articulos-revision-panel.tsx` — panel de revisión de artículos para admin. Solo depende de que `NEXT_PUBLIC_API_URL` esté definida.
- **`API_URL`**: Constante local en cada componente: `const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"`. El bug ocurre cuando `process.env.NEXT_PUBLIC_API_URL` es `undefined`.

---

## Bug Details

### Bug Condition

El bug se manifiesta en dos condiciones independientes pero relacionadas:

**Bug A — URL de API no configurada**: Cuando `NEXT_PUBLIC_API_URL` no está definida en `backend/.env`, Next.js no inyecta el valor en el bundle del cliente. La constante `API_URL` en todos los componentes resuelve al fallback `http://localhost:4000`, que solo funciona si el navegador del cliente está en la misma máquina que el servidor Express. En cualquier otro entorno (staging, producción, otro desarrollador), todas las llamadas fetch fallan con `TypeError: Failed to fetch`.

**Bug B — `autorId` hardcodeado**: En `news-crud-modal.tsx`, la función `handleSubmit` construye el body del `POST /api/articulos` con `autorId: 1` literal, ignorando el `userId` del contexto. Cualquier administrador con `userId !== 1` crea artículos incorrectamente asignados al usuario con id=1.

**Formal Specification:**

```
FUNCTION isBugCondition(context)
  INPUT: context = { envVarDefined: boolean, componentName: string, userId: number | null, action: string }
  OUTPUT: boolean

  // Bug A: URL no configurada
  IF NOT context.envVarDefined
     AND context.action IN ['fetch_articulos', 'create_articulo', 'fetch_pendientes', 'aprobar', 'rechazar']
  THEN RETURN true

  // Bug B: autorId hardcodeado
  IF context.componentName = 'NewsCrudModal'
     AND context.action = 'create_articulo'
     AND context.userId IS NOT NULL
     AND context.userId != 1
  THEN RETURN true

  RETURN false
END FUNCTION
```

### Examples

**Bug A — Ejemplos concretos:**

- `AddNewsButton`: Usuario con `userId=5` completa el formulario y hace submit → `fetch('http://localhost:4000/api/articulos', ...)` → `TypeError: Failed to fetch` (si el backend no está en localhost:4000 del cliente)
- `ArticulosRevisionPanel`: Admin abre la pestaña "Pendientes" → `fetch('http://localhost:4000/api/articulos/pendientes', ...)` → lista vacía o error de red
- `app/articulos/page.tsx`: Visitante carga la página → `fetch('http://localhost:4000/api/articulos?take=20&orderBy=desc')` → error, página muestra "No se pudieron cargar los artículos"

**Bug B — Ejemplos concretos:**

- Admin con `userId=3` crea artículo desde `NewsCrudModal` → body enviado: `{ titulo: "...", autorId: 1, ... }` → artículo queda asignado al usuario con id=1 en la BD, no al admin con id=3
- Admin con `userId=1` crea artículo → body: `{ autorId: 1 }` → coincide por casualidad, no se manifiesta el bug
- Admin con `userId=7` crea artículo → body: `{ autorId: 1 }` → el backend puede rechazar si el usuario con id=1 no existe o tiene permisos distintos, o crea el artículo con autor incorrecto

---

## Expected Behavior

### Preservation Requirements

**Comportamientos que NO deben cambiar:**

- Los clics con mouse en botones del panel de revisión (Aprobar, Rechazar) deben continuar funcionando exactamente igual
- El flujo de `AddNewsButton` para usuarios con rol `usuario` debe continuar enviando artículos con estado `PENDIENTE_APROBACION` (el backend fuerza este estado)
- El flujo de `AddNewsButton` para usuarios con rol `admin` debe continuar mostrando `success_published` tras crear exitosamente
- El flujo de `AddNewsButton` para usuarios con rol `usuario` debe continuar mostrando `success_pending` tras enviar para revisión
- El panel `ArticulosRevisionPanel` debe continuar mostrando los filtros de estado y permitir aprobar/rechazar artículos
- La página pública `/articulos` debe continuar mostrando solo artículos con estado `PUBLICADO` para visitantes no autenticados
- El modal `NewsCrudModal` debe continuar permitiendo editar artículos (el bug de `autorId` solo afecta la creación, no la edición)
- La operación de ocultar artículos (`DELETE /api/articulos/:id`) debe continuar funcionando

**Scope:**
Todos los inputs que NO involucren la condición del bug (URL mal configurada o `autorId` hardcodeado) deben quedar completamente sin cambios. Esto incluye:
- Toda la lógica de autenticación y manejo de tokens
- El contexto `user-context.tsx` (no se modifica)
- Los componentes `add-news-button.tsx` y `articulos-revision-panel.tsx` (no requieren cambios de lógica)
- La configuración de `next.config.mjs` (no requiere cambios — `NEXT_PUBLIC_*` se expone automáticamente)

---

## Hypothesized Root Cause

### Bug A — `NEXT_PUBLIC_API_URL` no definida

1. **Variable de entorno faltante en `.env`**: El archivo `backend/.env` contiene `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` y `PORT`, pero no `NEXT_PUBLIC_API_URL`. Next.js solo inyecta variables con prefijo `NEXT_PUBLIC_` al bundle del cliente si están definidas en el entorno al momento del build/start. Sin esta variable, `process.env.NEXT_PUBLIC_API_URL` es `undefined` en el navegador.

2. **Fallback a localhost**: El patrón `const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"` es correcto como fallback de desarrollo, pero si la variable nunca se define, el fallback se convierte en el valor permanente. Esto funciona solo cuando el navegador del desarrollador y el servidor Express están en la misma máquina.

3. **`next.config.mjs` no requiere cambios**: Las variables `NEXT_PUBLIC_*` se exponen automáticamente al cliente en Next.js sin configuración adicional en `next.config.mjs`. La configuración actual (`ignoreBuildErrors: true`, `images.unoptimized: true`) no interfiere.

### Bug B — `autorId` hardcodeado

1. **Literal hardcodeado en el body**: En `news-crud-modal.tsx`, línea del `handleSubmit`:
   ```typescript
   body: JSON.stringify({ ...formData, autorId: 1 }), // autorId del admin actual
   ```
   El comentario indica la intención correcta ("autorId del admin actual"), pero la implementación usa el literal `1` en lugar de `userId` del contexto.

2. **`userId` disponible pero no usado**: El componente ya importa `useUser()` y desestructura `token` del contexto, pero no desestructura `userId`. La corrección es trivial: agregar `userId` a la desestructuración y usarlo en el body.

3. **`AddNewsButton` como referencia correcta**: El componente `add-news-button.tsx` implementa correctamente el mismo patrón: `const { isLoggedIn, token, userId, userRole } = useUser()` y luego `autorId: userId` en el body. `NewsCrudModal` debe seguir el mismo patrón.

---

## Correctness Properties

Property 1: Bug Condition A — URL de API correctamente configurada

_For any_ componente del módulo de artículos (`AddNewsButton`, `NewsCrudModal`, `ArticulosRevisionPanel`, `ArticulosPage`) que realice una llamada fetch a la API, cuando `NEXT_PUBLIC_API_URL` está definida en el entorno, la URL base usada en todas las llamadas fetch SHALL ser el valor de `NEXT_PUBLIC_API_URL` y no el fallback `http://localhost:4000`.

**Validates: Requirements 2.1, 2.3, 2.4, 2.5**

Property 2: Bug Condition B — `autorId` del usuario autenticado

_For any_ usuario administrador autenticado con `userId` de valor `N` (donde `N` es cualquier entero positivo) que cree un artículo desde `NewsCrudModal`, el body del `POST /api/articulos` SHALL contener `autorId: N`, siendo `N` el `userId` obtenido del contexto `useUser()`, y no el literal `1`.

**Validates: Requirements 2.2**

Property 3: Preservation — Comportamientos no afectados por el fix

_For any_ operación que NO sea la creación de artículos desde `NewsCrudModal` con `userId !== 1`, y _for any_ entorno donde `NEXT_PUBLIC_API_URL` esté correctamente configurada, el código corregido SHALL producir exactamente el mismo comportamiento observable que el código original, preservando todos los flujos de aprobación, rechazo, ocultamiento, estados de éxito diferenciados, y comportamiento público de la página `/articulos`.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**

---

## Fix Implementation

### Cambios Requeridos

Asumiendo que el análisis de causa raíz es correcto:

---

**Archivo 1**: `backend/.env`

**Cambio**: Agregar la variable de entorno faltante.

```diff
+ NEXT_PUBLIC_API_URL=http://localhost:4000
```

**Detalle**: Esta variable se agrega al final del archivo `.env`. Next.js la inyectará automáticamente en el bundle del cliente durante el build/start. El valor `http://localhost:4000` es correcto para desarrollo local. En producción/staging, este valor debe actualizarse a la URL real del backend API.

**Nota**: No se requieren cambios en `next.config.mjs`. Las variables `NEXT_PUBLIC_*` se exponen al cliente automáticamente en Next.js sin configuración adicional.

---

**Archivo 2**: `backend/components/news-crud-modal.tsx`

**Función**: `NewsCrudModal` → `handleSubmit`

**Cambio específico**:

```diff
- const { token } = useUser()
+ const { token, userId } = useUser()
```

```diff
- body: JSON.stringify({ ...formData, autorId: 1 }), // autorId del admin actual
+ body: JSON.stringify({ ...formData, autorId: userId }), // autorId del admin autenticado
```

**Detalle**: 
1. Agregar `userId` a la desestructuración de `useUser()` en la línea donde se declara el componente.
2. Reemplazar el literal `1` por `userId` en el body del POST. El tipo de `userId` es `number | null`; dado que `handleSubmit` ya verifica `if (!token) return` antes de llegar al fetch, y el login siempre establece `userId` junto con `token`, `userId` será un número válido en ese punto.

---

**Archivos que NO requieren cambios**:
- `backend/components/add-news-button.tsx` — ya usa `userId` correctamente
- `backend/components/articulos-revision-panel.tsx` — lógica correcta, solo depende de `NEXT_PUBLIC_API_URL`
- `backend/app/articulos/page.tsx` — lógica correcta, solo depende de `NEXT_PUBLIC_API_URL`
- `backend/next.config.mjs` — no requiere cambios para exponer `NEXT_PUBLIC_*`
- `backend/contexts/user-context.tsx` — no requiere cambios

---

## Testing Strategy

### Validation Approach

La estrategia de testing sigue un enfoque de dos fases: primero, verificar el comportamiento defectuoso en el código sin corregir (exploratory checking) para confirmar la causa raíz; luego, verificar que el fix produce el comportamiento correcto (fix checking) y que no rompe comportamientos existentes (preservation checking).

---

### Exploratory Bug Condition Checking

**Goal**: Demostrar el bug ANTES de implementar el fix. Confirmar o refutar el análisis de causa raíz.

**Test Plan**: Escribir tests que simulen el entorno sin `NEXT_PUBLIC_API_URL` definida y verifiquen que la URL construida es el fallback. Para Bug B, verificar que el body enviado contiene `autorId: 1` independientemente del `userId` del usuario.

**Test Cases**:

1. **URL Fallback Test (Bug A)**: Con `process.env.NEXT_PUBLIC_API_URL = undefined`, verificar que `API_URL` resuelve a `"http://localhost:4000"` en todos los componentes afectados. (Confirma el bug en código sin corregir)

2. **autorId Hardcodeado Test (Bug B)**: Renderizar `NewsCrudModal` con un usuario autenticado con `userId=5`, simular submit del formulario de creación, capturar el body del fetch → verificar que contiene `autorId: 1` (no `5`). (Confirma el bug en código sin corregir)

3. **Fetch Failure Test (Bug A)**: Con `NEXT_PUBLIC_API_URL` no definida y un servidor mock que no escucha en `localhost:4000`, verificar que el fetch lanza `TypeError: Failed to fetch`. (Confirma el síntoma del bug)

4. **Admin con userId=1 (Edge Case)**: Verificar que el bug B no se manifiesta cuando `userId=1` — el artículo se crea correctamente pero por razón incorrecta (coincidencia del hardcode).

**Expected Counterexamples**:
- `API_URL` siempre es `"http://localhost:4000"` cuando la variable de entorno no está definida
- El body del POST desde `NewsCrudModal` siempre contiene `autorId: 1` independientemente del usuario autenticado

---

### Fix Checking

**Goal**: Verificar que para todos los inputs donde la condición del bug se cumple, el código corregido produce el comportamiento esperado.

**Pseudocode:**
```
FOR ALL context WHERE isBugCondition(context) DO
  result := fixedCode(context)
  ASSERT expectedBehavior(result)
END FOR
```

**Test Cases**:

1. **URL Correcta Post-Fix**: Con `NEXT_PUBLIC_API_URL = "http://api.example.com"` definida, verificar que `API_URL` resuelve a `"http://api.example.com"` en todos los componentes.

2. **autorId Correcto Post-Fix**: Renderizar `NewsCrudModal` con `userId=5`, simular submit → verificar que el body del fetch contiene `autorId: 5`.

3. **autorId con userId=3**: Mismo test con `userId=3` → body debe contener `autorId: 3`.

4. **Fetch Exitoso Post-Fix**: Con `NEXT_PUBLIC_API_URL` definida y un servidor mock activo en esa URL, verificar que el fetch de creación de artículo completa sin error.

---

### Preservation Checking

**Goal**: Verificar que para todos los inputs donde la condición del bug NO se cumple, el código corregido produce el mismo resultado que el código original.

**Pseudocode:**
```
FOR ALL context WHERE NOT isBugCondition(context) DO
  ASSERT originalCode(context) = fixedCode(context)
END FOR
```

**Testing Approach**: Se recomienda testing basado en propiedades para preservation checking porque:
- Genera automáticamente muchos casos de prueba a través del dominio de inputs
- Captura edge cases que los tests unitarios manuales podrían omitir
- Provee garantías fuertes de que el comportamiento es idéntico para todos los inputs no-buggy

**Test Plan**: Observar el comportamiento en código sin corregir para operaciones no afectadas, luego escribir tests de propiedad que capturen ese comportamiento.

**Test Cases**:

1. **Preservation — AddNewsButton**: Verificar que `AddNewsButton` con cualquier `userId` sigue enviando `autorId: userId` (no fue modificado, debe seguir igual).

2. **Preservation — Edición de artículos en NewsCrudModal**: Verificar que el flujo de edición (`editingId !== null`) en `NewsCrudModal` no fue afectado — el body del PUT no incluye `autorId`.

3. **Preservation — Aprobar/Rechazar en ArticulosRevisionPanel**: Verificar que las operaciones de moderación siguen funcionando con la URL correcta.

4. **Preservation — Estados de éxito diferenciados**: Verificar que `success_pending` (rol `usuario`) y `success_published` (rol `admin`) siguen mostrándose correctamente en `AddNewsButton`.

5. **Preservation — Página pública /articulos**: Verificar que la página sigue mostrando solo artículos `PUBLICADO` para visitantes sin token.

---

### Unit Tests

- Test de construcción de `API_URL` con y sin `NEXT_PUBLIC_API_URL` definida
- Test de desestructuración de `userId` en `NewsCrudModal` y su uso en el body del POST
- Test de que `handleSubmit` en `NewsCrudModal` retorna early si `!token` (guard existente)
- Test de edge case: `userId = null` en `NewsCrudModal` (no debería ocurrir si el guard de token funciona, pero verificar comportamiento)
- Test de que la edición de artículos en `NewsCrudModal` no incluye `autorId` en el body del PUT

### Property-Based Tests

- Generar valores aleatorios de `userId` (enteros positivos) y verificar que el body del POST desde `NewsCrudModal` siempre contiene `autorId === userId` (Property 2)
- Generar URLs aleatorias para `NEXT_PUBLIC_API_URL` y verificar que `API_URL` siempre usa ese valor cuando está definido (Property 1)
- Generar estados de artículo aleatorios y verificar que el panel de revisión los muestra correctamente con la URL configurada (Property 3)

### Integration Tests

- Test de flujo completo: admin con `userId=5` crea artículo desde `NewsCrudModal` → verificar en la BD que `autorId=5`
- Test de flujo completo: usuario regular con `userId=10` envía artículo desde `AddNewsButton` → artículo queda en `PENDIENTE_APROBACION` con `autorId=10`
- Test de flujo completo: admin aprueba artículo desde `ArticulosRevisionPanel` → estado cambia a `PUBLICADO`
- Test de flujo completo: página `/articulos` carga y muestra artículos `PUBLICADO` con `NEXT_PUBLIC_API_URL` configurada
