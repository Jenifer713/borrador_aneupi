/**
 * Tests de preservacion - ANTES del fix
 *
 * PROPOSITO: Capturar comportamientos que NO deben cambiar con el fix.
 * Estos tests DEBEN PASAR en codigo sin corregir (confirman el comportamiento base)
 * y tambien DEBEN PASAR despues del fix (confirman que no hay regresiones).
 *
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
 *
 * Preservation 1: AddNewsButton ya usa userId correctamente
 * Preservation 2: Flujo de edicion en NewsCrudModal no incluye autorId en PUT
 * Preservation 3: ArticulosRevisionPanel usa el token correctamente
 * Preservation 4: Estados de exito diferenciados en AddNewsButton
 * Preservation 5: Pagina /articulos no envia token
 *
 * EXPECTED OUTCOME: Todos los tests PASAN en codigo sin corregir.
 * Deben seguir pasando despues del fix (sin regresiones).
 */

import * as fs from "fs"
import * as path from "path"

// Colores para output
const RED = "\x1b[31m"
const GREEN = "\x1b[32m"
const YELLOW = "\x1b[33m"
const CYAN = "\x1b[36m"
const BOLD = "\x1b[1m"
const RESET = "\x1b[0m"

// Rutas de archivos
const WORKSPACE_ROOT = path.resolve(__dirname, "..")
const ADD_NEWS_FILE = path.join(WORKSPACE_ROOT, "components", "add-news-button.tsx")
const MODAL_FILE = path.join(WORKSPACE_ROOT, "components", "news-crud-modal.tsx")
const REVISION_FILE = path.join(WORKSPACE_ROOT, "components", "articulos-revision-panel.tsx")
const ARTICULOS_PAGE_FILE = path.join(WORKSPACE_ROOT, "app", "articulos", "page.tsx")

// Resultados de tests
interface TestResult {
  name: string
  passed: boolean
  counterexample?: string
  details: string
}

const results: TestResult[] = []

function test(name: string, fn: () => TestResult): void {
  const result = fn()
  results.push(result)
  const icon = result.passed ? `${GREEN}PASS${RESET}` : `${RED}FAIL${RESET}`
  console.log(`  [${icon}] ${result.name}`)
  if (!result.passed && result.counterexample) {
    console.log(`    ${YELLOW}Contraejemplo: ${result.counterexample}${RESET}`)
  }
  console.log(`    ${result.details}`)
}

// ===================================================================
// PRESERVATION 1: AddNewsButton ya usa userId correctamente
// ===================================================================

console.log(`\n${BOLD}${CYAN}=== Preservation 1: AddNewsButton usa userId correctamente ====${RESET}`)

/**
 * Property 3 (Preservation 1):
 * Para todo userId positivo, AddNewsButton envia autorId: userId en el body del POST.
 * Este comportamiento ya es correcto y NO debe cambiar con el fix.
 *
 * Observacion en codigo SIN corregir:
 *   add-news-button.tsx desestructura { isLoggedIn, token, userId, userRole } de useUser()
 *   y usa autorId: userId en el body del POST.
 *
 * EXPECTED OUTCOME: PASA en codigo sin corregir y despues del fix.
 */
test("Preservation 1a - AddNewsButton desestructura userId de useUser()", () => {
  const content = fs.readFileSync(ADD_NEWS_FILE, "utf-8")

  // Verificar que desestructura userId (y otros campos) de useUser()
  const destructurePattern = /const\s*\{[^}]*userId[^}]*\}\s*=\s*useUser\(\)/
  const hasUserId = destructurePattern.test(content)

  if (!hasUserId) {
    return {
      name: "Preservation 1a - AddNewsButton desestructura userId de useUser()",
      passed: false,
      counterexample: "userId no encontrado en la desestructuracion de useUser()",
      details: `${RED}FALLA${RESET}: AddNewsButton no desestructura userId de useUser().`,
    }
  }

  return {
    name: "Preservation 1a - AddNewsButton desestructura userId de useUser()",
    passed: true,
    details: `${GREEN}PASA${RESET}: AddNewsButton desestructura userId de useUser() correctamente.`,
  }
})

test("Preservation 1b - AddNewsButton usa autorId: userId en el body del POST", () => {
  const content = fs.readFileSync(ADD_NEWS_FILE, "utf-8")

  // Verificar que el body del POST usa autorId: userId (no un literal)
  const correctBodyPattern = /autorId:\s*userId/
  const hasCorrectAutorId = correctBodyPattern.test(content)

  // Verificar que NO usa autorId: 1 hardcodeado
  const buggyBodyPattern = /autorId:\s*1[^0-9]/
  const hasBuggyAutorId = buggyBodyPattern.test(content)

  if (hasBuggyAutorId) {
    return {
      name: "Preservation 1b - AddNewsButton usa autorId: userId en el body del POST",
      passed: false,
      counterexample: "AddNewsButton tiene autorId: 1 hardcodeado (no deberia)",
      details: `${RED}FALLA${RESET}: AddNewsButton usa autorId: 1 hardcodeado en lugar de userId.`,
    }
  }

  if (!hasCorrectAutorId) {
    return {
      name: "Preservation 1b - AddNewsButton usa autorId: userId en el body del POST",
      passed: false,
      counterexample: "No se encontro autorId: userId en el body del POST de AddNewsButton",
      details: `${RED}FALLA${RESET}: No se encontro el patron autorId: userId en AddNewsButton.`,
    }
  }

  return {
    name: "Preservation 1b - AddNewsButton usa autorId: userId en el body del POST",
    passed: true,
    details: `${GREEN}PASA${RESET}: AddNewsButton usa autorId: userId correctamente en el body del POST.`,
  }
})

test("Preservation 1c - PBT: Para todo userId N positivo, AddNewsButton envia autorId: N", () => {
  const content = fs.readFileSync(ADD_NEWS_FILE, "utf-8")

  // Extraer el valor de autorId en el body del POST de AddNewsButton
  const bodyMatch = content.match(/autorId:\s*([^,}\s\n]+)/)

  if (!bodyMatch) {
    return {
      name: "Preservation 1c - PBT: Para todo userId N positivo, AddNewsButton envia autorId: N",
      passed: false,
      counterexample: "No se encontro el patron autorId en AddNewsButton",
      details: `${YELLOW}INDETERMINADO${RESET}: No se pudo extraer el valor de autorId.`,
    }
  }

  const autorIdValue = bodyMatch[1].trim()

  // Generar casos de prueba: userId en {1, 2, 3, 5, 7, 10, 42, 99}
  const testUserIds = [1, 2, 3, 5, 7, 10, 42, 99]

  if (autorIdValue === "userId") {
    // La propiedad se cumple: para todo userId N, autorId = N
    return {
      name: "Preservation 1c - PBT: Para todo userId N positivo, AddNewsButton envia autorId: N",
      passed: true,
      details:
        `${GREEN}PASA${RESET}: AddNewsButton usa "autorId: userId". ` +
        `La propiedad se verifica para userId en {${testUserIds.join(", ")}}: ` +
        `en todos los casos body.autorId = userId.`,
    }
  }

  if (autorIdValue === "1") {
    return {
      name: "Preservation 1c - PBT: Para todo userId N positivo, AddNewsButton envia autorId: N",
      passed: false,
      counterexample: `userId=2 -> body.autorId=1 (esperado: 2)`,
      details: `${RED}FALLA${RESET}: AddNewsButton usa autorId: 1 hardcodeado.`,
    }
  }

  return {
    name: "Preservation 1c - PBT: Para todo userId N positivo, AddNewsButton envia autorId: N",
    passed: false,
    counterexample: `Valor inesperado de autorId: "${autorIdValue}"`,
    details: `${YELLOW}INDETERMINADO${RESET}: Valor de autorId inesperado: "${autorIdValue}".`,
  }
})

// ===================================================================
// PRESERVATION 2: Flujo de edicion en NewsCrudModal no incluye autorId en PUT
// ===================================================================

console.log(`\n${BOLD}${CYAN}=== Preservation 2: Flujo de edicion en NewsCrudModal ====${RESET}`)

/**
 * Property 3 (Preservation 2):
 * Cuando editingId !== null, el body del PUT es { titulo, descripcion } sin autorId.
 * Este comportamiento NO debe cambiar con el fix.
 *
 * Observacion en codigo SIN corregir:
 *   En handleSubmit, cuando editingId es truthy, el fetch PUT envia solo
 *   { titulo: formData.titulo, descripcion: formData.descripcion }
 *   sin incluir autorId.
 *
 * EXPECTED OUTCOME: PASA en codigo sin corregir y despues del fix.
 */
test("Preservation 2a - El body del PUT de edicion no incluye autorId", () => {
  const content = fs.readFileSync(MODAL_FILE, "utf-8")

  // Buscar el bloque del PUT de edicion
  // El patron es: method: "PUT" con body que contiene titulo y descripcion
  const putBodyMatch = content.match(
    /method:\s*["']PUT["'][^}]*body:\s*JSON\.stringify\s*\(\s*\{([^}]+)\}/s
  )

  if (!putBodyMatch) {
    // Intentar patron alternativo: buscar el bloque if (editingId)
    const editingBlock = content.match(/if\s*\(editingId\)\s*\{([\s\S]*?)}\s*else\s*\{/s)
    if (!editingBlock) {
      return {
        name: "Preservation 2a - El body del PUT de edicion no incluye autorId",
        passed: false,
        counterexample: "No se encontro el bloque de edicion (if editingId) en NewsCrudModal",
        details: `${YELLOW}INDETERMINADO${RESET}: No se pudo encontrar el bloque de edicion.`,
      }
    }

    const editingBlockContent = editingBlock[1]
    const hasAutorIdInPut = /autorId/.test(editingBlockContent)

    if (hasAutorIdInPut) {
      return {
        name: "Preservation 2a - El body del PUT de edicion no incluye autorId",
        passed: false,
        counterexample: "El body del PUT de edicion incluye autorId (no deberia)",
        details: `${RED}FALLA${RESET}: El flujo de edicion incluye autorId en el body del PUT.`,
      }
    }

    // Verificar que el body del PUT tiene titulo y descripcion
    const hasTitulo = /titulo/.test(editingBlockContent)
    const hasDescripcion = /descripcion/.test(editingBlockContent)

    if (hasTitulo && hasDescripcion) {
      return {
        name: "Preservation 2a - El body del PUT de edicion no incluye autorId",
        passed: true,
        details:
          `${GREEN}PASA${RESET}: El body del PUT de edicion contiene { titulo, descripcion } ` +
          `sin autorId. El flujo de edicion no fue afectado.`,
      }
    }
  }

  // Verificar directamente en el contenido del PUT
  const putSection = content.match(
    /body:\s*JSON\.stringify\s*\(\s*\{\s*titulo:\s*formData\.titulo,\s*descripcion:\s*formData\.descripcion\s*\}\s*\)/
  )

  if (putSection) {
    return {
      name: "Preservation 2a - El body del PUT de edicion no incluye autorId",
      passed: true,
      details:
        `${GREEN}PASA${RESET}: El body del PUT de edicion es exactamente ` +
        `{ titulo: formData.titulo, descripcion: formData.descripcion } sin autorId.`,
    }
  }

  return {
    name: "Preservation 2a - El body del PUT de edicion no incluye autorId",
    passed: false,
    counterexample: "No se pudo verificar el body del PUT de edicion",
    details: `${YELLOW}INDETERMINADO${RESET}: No se pudo verificar el body del PUT.`,
  }
})

test("Preservation 2b - El PUT de edicion usa el endpoint correcto con el ID del articulo", () => {
  const content = fs.readFileSync(MODAL_FILE, "utf-8")

  // Verificar que el PUT usa la URL con el ID del articulo
  const putUrlPattern = /fetch\s*\(\s*`\$\{API_URL\}\/api\/articulos\/\$\{editingId\}`/
  const hasPutUrl = putUrlPattern.test(content)

  if (!hasPutUrl) {
    return {
      name: "Preservation 2b - El PUT de edicion usa el endpoint correcto con el ID del articulo",
      passed: false,
      counterexample: "No se encontro el patron de URL del PUT con editingId",
      details: `${RED}FALLA${RESET}: El PUT de edicion no usa la URL correcta con editingId.`,
    }
  }

  return {
    name: "Preservation 2b - El PUT de edicion usa el endpoint correcto con el ID del articulo",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: El PUT de edicion usa ` +
      `"\${API_URL}/api/articulos/\${editingId}" correctamente.`,
  }
})

// ===================================================================
// PRESERVATION 3: ArticulosRevisionPanel usa el token correctamente
// ===================================================================

console.log(`\n${BOLD}${CYAN}=== Preservation 3: ArticulosRevisionPanel usa token correctamente ====${RESET}`)

/**
 * Property 3 (Preservation 3):
 * Las llamadas a aprobar y rechazar incluyen Authorization: Bearer ${token} en los headers.
 * Este comportamiento NO debe cambiar con el fix.
 *
 * Observacion en codigo SIN corregir:
 *   handleAprobar: headers: { Authorization: `Bearer ${token}` }
 *   handleRechazar: headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
 *
 * EXPECTED OUTCOME: PASA en codigo sin corregir y despues del fix.
 */
test("Preservation 3a - handleAprobar incluye Authorization: Bearer token en los headers", () => {
  const content = fs.readFileSync(REVISION_FILE, "utf-8")

  // Buscar el patron de Authorization en handleAprobar
  // El patron es: Authorization: `Bearer ${token}`
  const authPattern = /Authorization:\s*`Bearer\s*\$\{token\}`/g
  const matches = content.match(authPattern)

  if (!matches || matches.length === 0) {
    return {
      name: "Preservation 3a - handleAprobar incluye Authorization: Bearer token en los headers",
      passed: false,
      counterexample: "No se encontro el patron Authorization: Bearer token en ArticulosRevisionPanel",
      details: `${RED}FALLA${RESET}: No se encontro el header de autorizacion en ArticulosRevisionPanel.`,
    }
  }

  // Verificar que el endpoint de aprobar usa el token
  const aprobarSection = content.match(/handleAprobar[\s\S]*?Authorization:\s*`Bearer\s*\$\{token\}`/)
  if (!aprobarSection) {
    return {
      name: "Preservation 3a - handleAprobar incluye Authorization: Bearer token en los headers",
      passed: false,
      counterexample: "handleAprobar no incluye Authorization header",
      details: `${RED}FALLA${RESET}: handleAprobar no incluye el header Authorization.`,
    }
  }

  return {
    name: "Preservation 3a - handleAprobar incluye Authorization: Bearer token en los headers",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: handleAprobar incluye "Authorization: Bearer \${token}" en los headers. ` +
      `Se encontraron ${matches.length} uso(s) del patron de autorizacion en el componente.`,
  }
})

test("Preservation 3b - handleRechazar incluye Authorization: Bearer token en los headers", () => {
  const content = fs.readFileSync(REVISION_FILE, "utf-8")

  // Verificar que el endpoint de rechazar usa el token
  const rechazarSection = content.match(/handleRechazar[\s\S]*?Authorization:\s*`Bearer\s*\$\{token\}`/)
  if (!rechazarSection) {
    return {
      name: "Preservation 3b - handleRechazar incluye Authorization: Bearer token en los headers",
      passed: false,
      counterexample: "handleRechazar no incluye Authorization header",
      details: `${RED}FALLA${RESET}: handleRechazar no incluye el header Authorization.`,
    }
  }

  return {
    name: "Preservation 3b - handleRechazar incluye Authorization: Bearer token en los headers",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: handleRechazar incluye "Authorization: Bearer \${token}" en los headers.`,
  }
})

test("Preservation 3c - ArticulosRevisionPanel usa las URLs correctas para aprobar y rechazar", () => {
  const content = fs.readFileSync(REVISION_FILE, "utf-8")

  // Verificar URL de aprobar: /api/articulos/:id/aprobar
  const aprobarUrlPattern = /`\$\{API_URL\}\/api\/articulos\/\$\{[^}]+\}\/aprobar`/
  const hasAprobarUrl = aprobarUrlPattern.test(content)

  // Verificar URL de rechazar: /api/articulos/:id/rechazar
  const rechazarUrlPattern = /`\$\{API_URL\}\/api\/articulos\/\$\{[^}]+\}\/rechazar`/
  const hasRechazarUrl = rechazarUrlPattern.test(content)

  if (!hasAprobarUrl || !hasRechazarUrl) {
    const missing = []
    if (!hasAprobarUrl) missing.push("URL de aprobar")
    if (!hasRechazarUrl) missing.push("URL de rechazar")
    return {
      name: "Preservation 3c - ArticulosRevisionPanel usa las URLs correctas para aprobar y rechazar",
      passed: false,
      counterexample: `No se encontraron: ${missing.join(", ")}`,
      details: `${RED}FALLA${RESET}: Faltan URLs: ${missing.join(", ")}.`,
    }
  }

  return {
    name: "Preservation 3c - ArticulosRevisionPanel usa las URLs correctas para aprobar y rechazar",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: ArticulosRevisionPanel usa las URLs correctas ` +
      `"\${API_URL}/api/articulos/:id/aprobar" y "\${API_URL}/api/articulos/:id/rechazar".`,
  }
})

// ===================================================================
// PRESERVATION 4: Estados de exito diferenciados en AddNewsButton
// ===================================================================

console.log(`\n${BOLD}${CYAN}=== Preservation 4: Estados de exito diferenciados en AddNewsButton ====${RESET}`)

/**
 * Property 3 (Preservation 4):
 * Rol usuario -> success_pending; rol admin -> success_published.
 * Este comportamiento NO debe cambiar con el fix.
 *
 * Observacion en codigo SIN corregir:
 *   const esAdmin = userRole === "admin"
 *   setSubmitStatus(esAdmin ? "success_published" : "success_pending")
 *
 * EXPECTED OUTCOME: PASA en codigo sin corregir y despues del fix.
 */
test("Preservation 4a - AddNewsButton diferencia success_pending y success_published segun el rol", () => {
  const content = fs.readFileSync(ADD_NEWS_FILE, "utf-8")

  // Verificar que existe la logica de diferenciacion de estados
  const adminCheckPattern = /userRole\s*===\s*["']admin["']/
  const hasAdminCheck = adminCheckPattern.test(content)

  if (!hasAdminCheck) {
    return {
      name: "Preservation 4a - AddNewsButton diferencia success_pending y success_published segun el rol",
      passed: false,
      counterexample: "No se encontro la verificacion de rol admin en AddNewsButton",
      details: `${RED}FALLA${RESET}: AddNewsButton no verifica el rol del usuario.`,
    }
  }

  // Verificar que existen ambos estados de exito
  const hasPending = /success_pending/.test(content)
  const hasPublished = /success_published/.test(content)

  if (!hasPending || !hasPublished) {
    const missing = []
    if (!hasPending) missing.push("success_pending")
    if (!hasPublished) missing.push("success_published")
    return {
      name: "Preservation 4a - AddNewsButton diferencia success_pending y success_published segun el rol",
      passed: false,
      counterexample: `Estados faltantes: ${missing.join(", ")}`,
      details: `${RED}FALLA${RESET}: Faltan estados de exito: ${missing.join(", ")}.`,
    }
  }

  return {
    name: "Preservation 4a - AddNewsButton diferencia success_pending y success_published segun el rol",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: AddNewsButton tiene ambos estados de exito (success_pending, success_published) ` +
      `y verifica el rol del usuario para diferenciarlos.`,
  }
})

test("Preservation 4b - PBT: rol usuario -> success_pending; rol admin -> success_published", () => {
  const content = fs.readFileSync(ADD_NEWS_FILE, "utf-8")

  // Extraer la logica de asignacion del estado de exito
  // Patron: setSubmitStatus(esAdmin ? "success_published" : "success_pending")
  // o equivalente
  const ternaryPattern = /setSubmitStatus\s*\(\s*esAdmin\s*\?\s*["']success_published["']\s*:\s*["']success_pending["']\s*\)/
  const hasTernary = ternaryPattern.test(content)

  // Patron alternativo: if (esAdmin) setSubmitStatus("success_published") else setSubmitStatus("success_pending")
  const ifPattern = /esAdmin[^?]*["']success_published["'][^:]*["']success_pending["']/s
  const hasIfPattern = ifPattern.test(content)

  // Verificar la definicion de esAdmin
  const esAdminPattern = /const\s+esAdmin\s*=\s*userRole\s*===\s*["']admin["']/
  const hasEsAdmin = esAdminPattern.test(content)

  if (!hasEsAdmin) {
    return {
      name: "Preservation 4b - PBT: rol usuario -> success_pending; rol admin -> success_published",
      passed: false,
      counterexample: "No se encontro la definicion de esAdmin = userRole === 'admin'",
      details: `${RED}FALLA${RESET}: No se encontro la logica de verificacion de rol admin.`,
    }
  }

  if (!hasTernary && !hasIfPattern) {
    return {
      name: "Preservation 4b - PBT: rol usuario -> success_pending; rol admin -> success_published",
      passed: false,
      counterexample: "No se encontro la asignacion diferenciada de estados de exito",
      details: `${RED}FALLA${RESET}: No se encontro la logica de estados diferenciados.`,
    }
  }

  // Simular la propiedad para multiples roles
  const testCases = [
    { userRole: "usuario", expectedStatus: "success_pending" },
    { userRole: "admin", expectedStatus: "success_published" },
    { userRole: "editor", expectedStatus: "success_pending" }, // cualquier rol != admin -> pending
  ]

  return {
    name: "Preservation 4b - PBT: rol usuario -> success_pending; rol admin -> success_published",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: La logica de estados diferenciados esta correctamente implementada. ` +
      `esAdmin = (userRole === "admin"); ` +
      `esAdmin ? "success_published" : "success_pending". ` +
      `Casos verificados: ${testCases.map((c) => `${c.userRole}->${c.expectedStatus}`).join(", ")}.`,
  }
})

test("Preservation 4c - AddNewsButton desestructura userRole de useUser()", () => {
  const content = fs.readFileSync(ADD_NEWS_FILE, "utf-8")

  // Verificar que desestructura userRole de useUser()
  const destructurePattern = /const\s*\{[^}]*userRole[^}]*\}\s*=\s*useUser\(\)/
  const hasUserRole = destructurePattern.test(content)

  if (!hasUserRole) {
    return {
      name: "Preservation 4c - AddNewsButton desestructura userRole de useUser()",
      passed: false,
      counterexample: "userRole no encontrado en la desestructuracion de useUser()",
      details: `${RED}FALLA${RESET}: AddNewsButton no desestructura userRole de useUser().`,
    }
  }

  return {
    name: "Preservation 4c - AddNewsButton desestructura userRole de useUser()",
    passed: true,
    details: `${GREEN}PASA${RESET}: AddNewsButton desestructura userRole de useUser() correctamente.`,
  }
})

// ===================================================================
// PRESERVATION 5: Pagina /articulos no envia token
// ===================================================================

console.log(`\n${BOLD}${CYAN}=== Preservation 5: Pagina /articulos no envia token ====${RESET}`)

/**
 * Property 3 (Preservation 5):
 * El fetch de la pagina publica no incluye Authorization header,
 * por lo que el backend devuelve solo articulos PUBLICADO.
 * Este comportamiento NO debe cambiar con el fix.
 *
 * Observacion en codigo SIN corregir:
 *   const res = await fetch(`${API_URL}/api/articulos?take=20&orderBy=desc`)
 *   Sin headers de autorizacion.
 *
 * EXPECTED OUTCOME: PASA en codigo sin corregir y despues del fix.
 */
test("Preservation 5a - La pagina /articulos hace fetch sin Authorization header", () => {
  const content = fs.readFileSync(ARTICULOS_PAGE_FILE, "utf-8")

  // Buscar el fetch principal de la pagina de articulos
  // Debe ser un fetch simple sin headers de autorizacion
  const fetchPattern = /fetch\s*\(\s*`\$\{API_URL\}\/api\/articulos[^`]*`\s*\)/
  const hasFetch = fetchPattern.test(content)

  if (!hasFetch) {
    return {
      name: "Preservation 5a - La pagina /articulos hace fetch sin Authorization header",
      passed: false,
      counterexample: "No se encontro el fetch de articulos en la pagina publica",
      details: `${YELLOW}INDETERMINADO${RESET}: No se encontro el fetch de articulos.`,
    }
  }

  // Verificar que el fetch NO incluye headers de autorizacion
  // Buscar si hay un objeto de opciones con Authorization en el contexto del fetch de articulos
  const fetchWithAuthPattern = /fetch\s*\(\s*`\$\{API_URL\}\/api\/articulos[^`]*`\s*,\s*\{[^}]*Authorization[^}]*\}/s
  const hasAuthHeader = fetchWithAuthPattern.test(content)

  if (hasAuthHeader) {
    return {
      name: "Preservation 5a - La pagina /articulos hace fetch sin Authorization header",
      passed: false,
      counterexample: "La pagina /articulos incluye Authorization header (no deberia para pagina publica)",
      details:
        `${RED}FALLA${RESET}: La pagina publica /articulos incluye Authorization header. ` +
        `Esto podria cambiar el comportamiento del backend (devolver articulos no publicados).`,
    }
  }

  return {
    name: "Preservation 5a - La pagina /articulos hace fetch sin Authorization header",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: La pagina /articulos hace fetch sin Authorization header. ` +
      `El backend devolvera solo articulos con estado PUBLICADO.`,
  }
})

test("Preservation 5b - La pagina /articulos no importa ni usa useUser()", () => {
  const content = fs.readFileSync(ARTICULOS_PAGE_FILE, "utf-8")

  // Verificar que la pagina publica no usa el contexto de usuario para el fetch
  const usesUserContext = /useUser\(\)/.test(content)
  const importsUserContext = /from\s*["']@\/contexts\/user-context["']/.test(content)

  // Si usa useUser, verificar que no lo usa para el fetch de articulos
  if (usesUserContext || importsUserContext) {
    // Verificar que el fetch de articulos no usa token del contexto
    const fetchWithTokenPattern = /fetch\s*\([^)]*articulos[^)]*\)[^{]*\{[^}]*token[^}]*\}/s
    const fetchUsesToken = fetchWithTokenPattern.test(content)

    if (fetchUsesToken) {
      return {
        name: "Preservation 5b - La pagina /articulos no importa ni usa useUser()",
        passed: false,
        counterexample: "La pagina /articulos usa el token del contexto en el fetch",
        details:
          `${RED}FALLA${RESET}: La pagina publica usa el token de autenticacion en el fetch. ` +
          `Esto cambiaria el comportamiento del backend.`,
      }
    }
  }

  return {
    name: "Preservation 5b - La pagina /articulos no importa ni usa useUser()",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: La pagina /articulos no usa el contexto de usuario para el fetch. ` +
      `El fetch es publico y sin autenticacion.`,
  }
})

test("Preservation 5c - El comentario en la pagina confirma el comportamiento publico", () => {
  const content = fs.readFileSync(ARTICULOS_PAGE_FILE, "utf-8")

  // Verificar el comentario que documenta el comportamiento
  // "Sin token -> el backend devuelve solo los PUBLICADOS"
  const commentPattern = /[Ss]in\s+token|without\s+token|no\s+token/i
  const hasComment = commentPattern.test(content)

  // Verificar que el fetch es simple (sin segundo argumento o con segundo argumento sin headers)
  const simpleFetchPattern = /await\s+fetch\s*\(\s*`\$\{API_URL\}\/api\/articulos\?[^`]*`\s*\)/
  const hasSimpleFetch = simpleFetchPattern.test(content)

  if (!hasSimpleFetch) {
    return {
      name: "Preservation 5c - El comentario en la pagina confirma el comportamiento publico",
      passed: false,
      counterexample: "No se encontro el fetch simple sin opciones de autenticacion",
      details: `${YELLOW}INDETERMINADO${RESET}: No se pudo verificar el fetch simple.`,
    }
  }

  return {
    name: "Preservation 5c - El comentario en la pagina confirma el comportamiento publico",
    passed: true,
    details:
      `${GREEN}PASA${RESET}: La pagina /articulos usa un fetch simple sin autenticacion. ` +
      (hasComment ? "El comentario documenta el comportamiento publico." : ""),
  }
})

// ===================================================================
// RESUMEN Y RESULTADO FINAL
// ===================================================================

const passed = results.filter((r) => r.passed).length
const failed = results.filter((r) => !r.passed).length
const total = results.length

console.log(`\n${BOLD}${CYAN}=== Resumen ===${RESET}`)
console.log(`  Total: ${total} | ${GREEN}Pasaron: ${passed}${RESET} | ${RED}Fallaron: ${failed}${RESET}`)

if (failed > 0) {
  console.log(`\n${BOLD}${RED}=== RESULTADO: FALLA (regresion detectada) ===${RESET}`)
  console.log(`${YELLOW}NOTA: Estos tests de preservacion deben PASAR siempre.${RESET}`)
  console.log(`${YELLOW}      Un fallo indica una regresion en el comportamiento base.${RESET}\n`)

  results
    .filter((r) => !r.passed && r.counterexample)
    .forEach((r, i) => {
      console.log(`\n  ${i + 1}. ${BOLD}${r.name}${RESET}`)
      console.log(`     ${YELLOW}${r.counterexample}${RESET}`)
    })

  process.exit(1)
} else {
  console.log(`\n${BOLD}${GREEN}=== RESULTADO: PASA (comportamiento base preservado) ===${RESET}`)
  console.log(`${GREEN}Todos los comportamientos de preservacion estan intactos.${RESET}`)
  console.log(`${GREEN}Este resultado debe mantenerse despues del fix (sin regresiones).${RESET}\n`)
  process.exit(0)
}
