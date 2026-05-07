# Implementation Plan

- [x] 1. Escribir test de exploración de condición de bug (ANTES del fix)
  - **Property 1: Bug Condition** - autorId Hardcodeado en NewsCrudModal
  - **CRITICAL**: Este test DEBE FALLAR en el código sin corregir — el fallo confirma que el bug existe
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: Este test codifica el comportamiento esperado — validará el fix cuando pase tras la implementación
  - **GOAL**: Exponer contraejemplos que demuestren que el bug existe
  - **Scoped PBT Approach**: Para Bug B (determinístico), acotar la propiedad a casos concretos: cualquier `userId` distinto de `1` (enteros positivos ≥ 2)
  - Renderizar `NewsCrudModal` con un usuario autenticado cuyo `userId = N` (N ≠ 1, e.g. N = 5)
  - Simular el submit del formulario de creación (editingId = null)
  - Capturar el body enviado al `POST /api/articulos`
  - Verificar que el body contiene `autorId: N` — en el código sin corregir, el body contiene `autorId: 1` (hardcodeado), por lo que el test FALLA
  - Para Bug A: con `process.env.NEXT_PUBLIC_API_URL = undefined`, verificar que `API_URL` resuelve al fallback `"http://localhost:4000"` en lugar de la URL configurada
  - Documentar los contraejemplos encontrados (e.g., `NewsCrudModal con userId=5 envía autorId: 1 en lugar de autorId: 5`)
  - Ejecutar el test en código SIN corregir
  - **EXPECTED OUTCOME**: Test FALLA (esto es correcto — prueba que el bug existe)
  - Marcar la tarea como completa cuando el test esté escrito, ejecutado y el fallo documentado
  - _Requirements: 1.2, 1.5_

- [x] 2. Escribir tests de preservación (ANTES de implementar el fix)
  - **Property 2: Preservation** - Comportamientos no afectados por el fix
  - **IMPORTANT**: Seguir la metodología observation-first
  - Observar el comportamiento en código SIN corregir para inputs que NO activan la condición del bug:
    - Observar: `AddNewsButton` con `userId=5` envía `autorId: 5` (ya correcto, no cambia)
    - Observar: flujo de edición en `NewsCrudModal` (`editingId !== null`) envía `PUT` sin `autorId` en el body
    - Observar: `ArticulosRevisionPanel` llama a `aprobar`/`rechazar` con el token correcto
    - Observar: `AddNewsButton` con rol `usuario` muestra `success_pending`; con rol `admin` muestra `success_published`
    - Observar: la página `/articulos` solicita solo artículos `PUBLICADO` sin token de autenticación
  - Escribir tests de propiedad que capturen el comportamiento observado:
    - Para todo `userId` positivo, `AddNewsButton` envía `autorId: userId` (no fue modificado)
    - Para toda operación de edición en `NewsCrudModal`, el body del `PUT` no incluye `autorId`
    - Para toda operación de moderación, las URLs de `aprobar`/`rechazar` usan `API_URL` correctamente
    - Para todo rol de usuario, los estados de éxito diferenciados se muestran correctamente
  - Ejecutar los tests en código SIN corregir
  - **EXPECTED OUTCOME**: Tests PASAN (confirma el comportamiento base a preservar)
  - Marcar la tarea como completa cuando los tests estén escritos, ejecutados y pasando en código sin corregir
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [x] 3. Fix: NEXT_PUBLIC_API_URL hardcodeada y autorId hardcodeado

  - [x] 3.1 Agregar `NEXT_PUBLIC_API_URL` en `backend/.env`
    - Agregar al final del archivo `backend/.env`:
      ```
      NEXT_PUBLIC_API_URL=http://localhost:4000
      ```
    - Esta variable es inyectada automáticamente por Next.js al bundle del cliente en tiempo de build/start
    - No se requieren cambios en `next.config.mjs` — las variables `NEXT_PUBLIC_*` se exponen al cliente automáticamente
    - Tras este cambio, `process.env.NEXT_PUBLIC_API_URL` tendrá valor en el navegador y `API_URL` dejará de usar el fallback
    - _Bug_Condition: `NOT context.envVarDefined AND context.action IN ['fetch_articulos', 'create_articulo', 'fetch_pendientes', 'aprobar', 'rechazar']`_
    - _Expected_Behavior: `API_URL === process.env.NEXT_PUBLIC_API_URL` cuando la variable está definida_
    - _Preservation: Todos los fetch de `AddNewsButton`, `ArticulosRevisionPanel` y `ArticulosPage` siguen usando `API_URL` sin cambios de lógica_
    - _Requirements: 2.1, 2.3, 2.4, 2.5_

  - [x] 3.2 Corregir `autorId` hardcodeado en `backend/components/news-crud-modal.tsx`
    - En la desestructuración de `useUser()`, agregar `userId`:
      ```diff
      - const { token } = useUser()
      + const { token, userId } = useUser()
      ```
    - En el body del POST de creación de artículo, reemplazar `autorId: 1` por `autorId: userId`:
      ```diff
      - body: JSON.stringify({ ...formData, autorId: 1 }), // autorId del admin actual
      + body: JSON.stringify({ ...formData, autorId: userId }), // autorId del admin autenticado
      ```
    - El tipo de `userId` es `number | null`; el guard `if (!token) return` existente garantiza que `userId` es un número válido en ese punto (el login siempre establece `userId` junto con `token`)
    - El flujo de edición (`editingId !== null`) no se ve afectado — el body del `PUT` no incluye `autorId`
    - _Bug_Condition: `context.componentName = 'NewsCrudModal' AND context.action = 'create_articulo' AND context.userId IS NOT NULL AND context.userId != 1`_
    - _Expected_Behavior: `body.autorId === userId` donde `userId` proviene de `useUser()`_
    - _Preservation: El flujo de edición, las operaciones de moderación y los estados de éxito diferenciados no cambian_
    - _Requirements: 2.2_

  - [x] 3.3 Verificar que el test de exploración de condición de bug ahora pasa
    - **Property 1: Expected Behavior** - autorId del usuario autenticado en NewsCrudModal
    - **IMPORTANT**: Re-ejecutar el MISMO test de la tarea 1 — NO escribir un nuevo test
    - El test de la tarea 1 codifica el comportamiento esperado
    - Cuando este test pasa, confirma que el comportamiento esperado se cumple
    - Ejecutar el test de exploración de condición de bug del paso 1
    - **EXPECTED OUTCOME**: Test PASA (confirma que el bug está corregido)
    - _Requirements: 2.2, 2.5_

  - [x] 3.4 Verificar que los tests de preservación siguen pasando
    - **Property 2: Preservation** - Comportamientos no afectados por el fix
    - **IMPORTANT**: Re-ejecutar los MISMOS tests de la tarea 2 — NO escribir nuevos tests
    - Ejecutar los tests de preservación del paso 2
    - **EXPECTED OUTCOME**: Tests PASAN (confirma que no hay regresiones)
    - Confirmar que todos los tests siguen pasando tras el fix (sin regresiones)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [x] 4. Checkpoint — Asegurar que todos los tests pasan
  - Ejecutar la suite completa de tests del proyecto
  - Verificar que el test de exploración (Property 1) pasa con el código corregido
  - Verificar que los tests de preservación (Property 2) siguen pasando
  - Confirmar que no hay errores de TypeScript en los archivos modificados (`backend/.env` y `backend/components/news-crud-modal.tsx`)
  - Consultar al usuario si surgen dudas o comportamientos inesperados
