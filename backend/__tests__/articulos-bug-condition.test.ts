/**
 * Test de exploración de condición de bug — ANTES del fix
 *
 * PROPÓSITO: Confirmar que los bugs existen en el código sin corregir.
 * Este test DEBE FALLAR en el código sin corregir — ese fallo es la evidencia del bug.
 *
 * Validates: Requirements 1.2, 1.5
 *
 * Bug A: NEXT_PUBLIC_API_URL no está definida en backend/.env
 *        → API_URL resuelve al fallback "http://localhost:4000"
 *
 * Bug B: news-crud-modal.tsx hardcodea autorId: 1 en el body del POST
 *        → Para cualquier userId N ≠ 1, el body contiene autorId: 1 en lugar de autorId: N
 *
 * EXPECTED OUTCOME: Este script termina con exit code 1 (FALLA) en código sin corregir.
 * Cuando el fix esté implementado, terminará con exit code 0 (PASA).
 */

import * as fs from "fs"
import * as path from "path"

// ─── Colores para output ───────────────────────────────────────────────────
const RED = "\x1b[31m"
const GREEN = "\x1b[32m"
const YELLOW = "\x1b[33m"
const CYAN = "\x1b[36m"
const BOLD = "\x1b[1m"
const RESET = "\x1b[0m"

// ─── Rutas de archivos ─────────────────────────────────────────────────────
const WORKSPACE_ROOT = path.resolve(__dirname, "..")
const ENV_FILE = path.join(WORKSPACE_ROOT, ".env")
const MODAL_FILE = path.join(WORKSPACE_ROOT, "components", "news-crud-modal.tsx")

// ─── Resultados de tests ───────────────────────────────────────────────────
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
  const icon = result.passed ? `${GREEN}✓${RESET}` : `${RED}✗${RESET}`
  console.log(`  ${icon} ${result.name}`)
  if (!result.passed && result.counterexample) {
    console.log(`    ${YELLOW}Contraejemplo: ${result.counterexample}${RESET}`)
  }
  console.log(`    ${result.details}`)
}

// ═══════════════════════════════════════════════════════════════════════════
// BUG A: NEXT_PUBLIC_API_URL no definida en .env
// ═══════════════════════════════════════════════════════════════════════════

console.log(`\n${BOLD}${CYAN}═══ Bug A: NEXT_PUBLIC_API_URL no configurada ═══${RESET}`)

/**
 * Property 1 (Bug Condition A):
 * Cuando NEXT_PUBLIC_API_URL no está definida en .env,
 * API_URL resuelve al fallback "http://localhost:4000".
 *
 * En código SIN corregir: la variable NO está en .env → FALLA (confirma el bug)
 * En código corregido: la variable SÍ está en .env → PASA
 */
test("Bug A — NEXT_PUBLIC_API_URL debe estar definida en backend/.env", () => {
  const envContent = fs.readFileSync(ENV_FILE, "utf-8")
  const lines = envContent.split("\n")

  // Buscar la variable NEXT_PUBLIC_API_URL (no comentada)
  const defined = lines.some((line) => {
    const trimmed = line.trim()
    return (
      !trimmed.startsWith("#") &&
      trimmed.startsWith("NEXT_PUBLIC_API_URL=") &&
      trimmed.split("=")[1]?.trim().length > 0
    )
  })

  if (!defined) {
    // Simular el comportamiento del código: API_URL resuelve al fallback
    const simulatedApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
    return {
      name: "Bug A — NEXT_PUBLIC_API_URL debe estar definida en backend/.env",
      passed: false,
      counterexample:
        `NEXT_PUBLIC_API_URL no está en .env → ` +
        `API_URL = "${simulatedApiUrl}" (fallback hardcodeado)`,
      details:
        `${RED}FALLA${RESET}: La variable NEXT_PUBLIC_API_URL no está definida en backend/.env. ` +
        `Todos los componentes usan el fallback "http://localhost:4000". ` +
        `En entornos distintos al desarrollo local, todas las llamadas fetch fallan con TypeError: Failed to fetch.`,
    }
  }

  const apiUrlLine = lines.find((l) => l.trim().startsWith("NEXT_PUBLIC_API_URL="))!
  const apiUrlValue = apiUrlLine.split("=").slice(1).join("=").trim()
  return {
    name: "Bug A — NEXT_PUBLIC_API_URL debe estar definida en backend/.env",
    passed: true,
    details: `${GREEN}PASA${RESET}: NEXT_PUBLIC_API_URL="${apiUrlValue}" está definida en .env.`,
  }
})

/**
 * Property 1b (Bug Condition A — verificación en código fuente):
 * El patrón `process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"` existe en el modal.
 * Cuando la variable no está definida, el fallback se activa.
 */
test("Bug A — Verificar patrón de fallback en news-crud-modal.tsx", () => {
  const modalContent = fs.readFileSync(MODAL_FILE, "utf-8")
  const fallbackPattern = /const API_URL\s*=\s*process\.env\.NEXT_PUBLIC_API_URL\s*\|\|\s*["']http:\/\/localhost:4000["']/
  const hasFallback = fallbackPattern.test(modalContent)

  if (!hasFallback) {
    return {
      name: "Bug A — Verificar patrón de fallback en news-crud-modal.tsx",
      passed: false,
      counterexample: "No se encontró el patrón esperado de API_URL en el componente",
      details: `${RED}FALLA${RESET}: El patrón de API_URL no fue encontrado en news-crud-modal.tsx.`,
    }
  }

  // Verificar si la variable está definida en el entorno actual
  const envContent = fs.readFileSync(ENV_FILE, "utf-8")
  const envVarDefined = envContent
    .split("\n")
    .some(
      (line) =>
        !line.trim().startsWith("#") &&
        line.trim().startsWith("NEXT_PUBLIC_API_URL=") &&
        line.trim().split("=")[1]?.trim().length > 0
    )

  if (!envVarDefined) {
    return {
      name: "Bug A — Verificar patrón de fallback en news-crud-modal.tsx",
      passed: false,
      counterexample:
        `El patrón existe: "const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'" ` +
        `pero NEXT_PUBLIC_API_URL no está en .env → API_URL siempre será "http://localhost:4000"`,
      details:
        `${RED}FALLA${RESET}: El patrón de fallback existe en el código y la variable de entorno ` +
        `no está definida. Resultado: API_URL = "http://localhost:4000" (fallback permanente).`,
    }
  }

  return {
    name: "Bug A — Verificar patrón de fallback en news-crud-modal.tsx",
    passed: true,
    details: `${GREEN}PASA${RESET}: El patrón de fallback existe y NEXT_PUBLIC_API_URL está definida en .env.`,
  }
})

// ═══════════════════════════════════════════════════════════════════════════
// BUG B: autorId hardcodeado en news-crud-modal.tsx
// ═══════════════════════════════════════════════════════════════════════════

console.log(`\n${BOLD}${CYAN}═══ Bug B: autorId hardcodeado en NewsCrudModal ═══${RESET}`)

/**
 * Property 2 (Bug Condition B — análisis estático):
 * Para cualquier userId N donde N ≠ 1 (enteros positivos ≥ 2),
 * cuando NewsCrudModal hace submit del formulario de creación,
 * el body del POST /api/articulos debe contener autorId: N.
 *
 * En código SIN corregir: el body contiene autorId: 1 (hardcodeado) → FALLA
 * En código corregido: el body contiene autorId: userId → PASA
 */
test("Bug B — news-crud-modal.tsx NO debe tener autorId: 1 hardcodeado en el POST body", () => {
  const modalContent = fs.readFileSync(MODAL_FILE, "utf-8")

  // Detectar el patrón buggy: autorId: 1 (literal numérico)
  // Buscar en el contexto del body del POST (no en comentarios)
  const buggyPattern = /body:\s*JSON\.stringify\s*\(\s*\{[^}]*autorId:\s*1[^0-9]/
  const hasBug = buggyPattern.test(modalContent)

  if (hasBug) {
    // Simular la propiedad: para userId=5, el body debería tener autorId: 5
    // pero el código hardcodeado siempre envía autorId: 1
    const counterexamples = [2, 3, 5, 7, 10, 42, 99].map((userId) => ({
      userId,
      expectedAutorId: userId,
      actualAutorId: 1, // hardcodeado en el código sin corregir
      bugPresent: userId !== 1,
    }))

    const failingCases = counterexamples.filter((c) => c.bugPresent)

    return {
      name: "Bug B — news-crud-modal.tsx NO debe tener autorId: 1 hardcodeado en el POST body",
      passed: false,
      counterexample:
        `NewsCrudModal con userId=${failingCases[0].userId} envía autorId: ${failingCases[0].actualAutorId} ` +
        `en lugar de autorId: ${failingCases[0].expectedAutorId}. ` +
        `Todos los casos con userId ≠ 1 fallan: ${failingCases.map((c) => `userId=${c.userId}`).join(", ")}`,
      details:
        `${RED}FALLA${RESET}: Se encontró "autorId: 1" hardcodeado en el body del POST en news-crud-modal.tsx. ` +
        `Para ${failingCases.length} contraejemplos (userId ∈ {${failingCases.map((c) => c.userId).join(", ")}}), ` +
        `el artículo se crea con autorId=1 en lugar del userId del administrador autenticado.`,
    }
  }

  // Verificar que usa userId del contexto
  const correctPattern = /body:\s*JSON\.stringify\s*\(\s*\{[^}]*autorId:\s*userId/
  const usesUserId = correctPattern.test(modalContent)

  if (usesUserId) {
    return {
      name: "Bug B — news-crud-modal.tsx NO debe tener autorId: 1 hardcodeado en el POST body",
      passed: true,
      details: `${GREEN}PASA${RESET}: El body del POST usa "autorId: userId" del contexto useUser().`,
    }
  }

  return {
    name: "Bug B — news-crud-modal.tsx NO debe tener autorId: 1 hardcodeado en el POST body",
    passed: false,
    counterexample: "No se encontró ni el patrón buggy ni el patrón correcto — revisar manualmente",
    details: `${YELLOW}INDETERMINADO${RESET}: No se pudo determinar el estado del bug. Revisar manualmente.`,
  }
})

/**
 * Property 2b (Bug Condition B — verificación de desestructuración):
 * El componente NewsCrudModal debe desestructurar userId de useUser().
 *
 * En código SIN corregir: solo desestructura { token } → FALLA
 * En código corregido: desestructura { token, userId } → PASA
 */
test("Bug B — NewsCrudModal debe desestructurar userId de useUser()", () => {
  const modalContent = fs.readFileSync(MODAL_FILE, "utf-8")

  // Buscar la desestructuración de useUser() en el componente
  // Patrón correcto: const { token, userId } = useUser() o const { userId, token } = useUser()
  const correctDestructure = /const\s*\{[^}]*userId[^}]*\}\s*=\s*useUser\(\)/
  const hasUserId = correctDestructure.test(modalContent)

  // Patrón buggy: solo desestructura token sin userId
  const buggyDestructure = /const\s*\{\s*token\s*\}\s*=\s*useUser\(\)/
  const onlyToken = buggyDestructure.test(modalContent)

  if (onlyToken && !hasUserId) {
    return {
      name: "Bug B — NewsCrudModal debe desestructurar userId de useUser()",
      passed: false,
      counterexample:
        `const { token } = useUser() — userId no está disponible en el componente. ` +
        `El body del POST no puede usar userId porque no está desestructurado.`,
      details:
        `${RED}FALLA${RESET}: NewsCrudModal solo desestructura "token" de useUser(). ` +
        `"userId" no está disponible, por lo que el body del POST usa el literal 1 en su lugar.`,
    }
  }

  if (hasUserId) {
    return {
      name: "Bug B — NewsCrudModal debe desestructurar userId de useUser()",
      passed: true,
      details: `${GREEN}PASA${RESET}: NewsCrudModal desestructura userId de useUser().`,
    }
  }

  return {
    name: "Bug B — NewsCrudModal debe desestructurar userId de useUser()",
    passed: false,
    counterexample: "No se encontró la desestructuración de useUser() — revisar manualmente",
    details: `${YELLOW}INDETERMINADO${RESET}: No se pudo determinar el estado. Revisar manualmente.`,
  }
})

/**
 * Property 2c (Bug Condition B — simulación de la propiedad PBT):
 * Para cualquier userId N ∈ {2, 3, 4, ..., 100} (enteros positivos ≥ 2),
 * el body del POST debe contener autorId: N.
 *
 * Esta propiedad simula lo que haría un framework PBT (fast-check, etc.)
 * generando múltiples valores de userId y verificando la invariante.
 */
test("Bug B — PBT: Para todo userId N ≥ 2, el body del POST debe contener autorId: N", () => {
  const modalContent = fs.readFileSync(MODAL_FILE, "utf-8")

  // Extraer el valor de autorId usado en el body del POST
  // Buscar el patrón: body: JSON.stringify({ ...formData, autorId: <valor> })
  const bodyMatch = modalContent.match(
    /body:\s*JSON\.stringify\s*\(\s*\{\s*\.\.\.formData,\s*autorId:\s*([^,}\s]+)/
  )

  if (!bodyMatch) {
    return {
      name: "Bug B — PBT: Para todo userId N ≥ 2, el body del POST debe contener autorId: N",
      passed: false,
      counterexample: "No se encontró el patrón del body del POST — revisar manualmente",
      details: `${YELLOW}INDETERMINADO${RESET}: No se pudo extraer el valor de autorId del código fuente.`,
    }
  }

  const autorIdValue = bodyMatch[1].trim()

  // Generar casos de prueba: userId ∈ {2, 3, 5, 7, 10, 25, 50, 99, 100}
  const testUserIds = [2, 3, 5, 7, 10, 25, 50, 99, 100]

  if (autorIdValue === "1") {
    // Bug confirmado: el valor es el literal 1, no userId
    const failingCases = testUserIds.map((userId) => ({
      userId,
      expectedAutorId: userId,
      actualAutorId: 1,
    }))

    return {
      name: "Bug B — PBT: Para todo userId N ≥ 2, el body del POST debe contener autorId: N",
      passed: false,
      counterexample:
        `Primer contraejemplo: userId=2 → body.autorId=1 (esperado: 2). ` +
        `La propiedad falla para TODOS los userId ≥ 2: ` +
        failingCases.map((c) => `userId=${c.userId}→autorId=${c.actualAutorId}`).join(", "),
      details:
        `${RED}FALLA${RESET}: El código usa "autorId: ${autorIdValue}" (literal hardcodeado). ` +
        `La propiedad "∀ userId N ≥ 2: body.autorId = N" es FALSA para los ${testUserIds.length} casos generados. ` +
        `Todos los artículos creados por administradores con userId ≠ 1 quedan asignados al usuario con id=1.`,
    }
  }

  if (autorIdValue === "userId") {
    return {
      name: "Bug B — PBT: Para todo userId N ≥ 2, el body del POST debe contener autorId: N",
      passed: true,
      details:
        `${GREEN}PASA${RESET}: El código usa "autorId: userId" del contexto. ` +
        `La propiedad "∀ userId N ≥ 2: body.autorId = N" es VERDADERA para todos los casos generados.`,
    }
  }

  return {
    name: "Bug B — PBT: Para todo userId N ≥ 2, el body del POST debe contener autorId: N",
    passed: false,
    counterexample: `Valor inesperado de autorId: "${autorIdValue}" — revisar manualmente`,
    details: `${YELLOW}INDETERMINADO${RESET}: El valor de autorId es "${autorIdValue}", no se puede determinar automáticamente.`,
  }
})

// ═══════════════════════════════════════════════════════════════════════════
// RESUMEN Y CONTRAEJEMPLOS DOCUMENTADOS
// ═══════════════════════════════════════════════════════════════════════════

const passed = results.filter((r) => r.passed).length
const failed = results.filter((r) => !r.passed).length
const total = results.length

console.log(`\n${BOLD}${CYAN}═══ Resumen ═══${RESET}`)
console.log(`  Total: ${total} | ${GREEN}Pasaron: ${passed}${RESET} | ${RED}Fallaron: ${failed}${RESET}`)

if (failed > 0) {
  console.log(`\n${BOLD}${YELLOW}═══ Contraejemplos documentados ═══${RESET}`)
  results
    .filter((r) => !r.passed && r.counterexample)
    .forEach((r, i) => {
      console.log(`\n  ${i + 1}. ${BOLD}${r.name}${RESET}`)
      console.log(`     ${YELLOW}${r.counterexample}${RESET}`)
    })

  console.log(`\n${BOLD}${RED}═══ RESULTADO: FALLA (confirma que los bugs existen) ═══${RESET}`)
  console.log(
    `${YELLOW}NOTA: Este test está diseñado para FALLAR en código sin corregir.${RESET}`
  )
  console.log(
    `${YELLOW}      El fallo es la EVIDENCIA de que los bugs existen.${RESET}`
  )
  console.log(
    `${YELLOW}      Cuando el fix esté implementado, este test PASARÁ.${RESET}\n`
  )
  process.exit(1)
} else {
  console.log(`\n${BOLD}${GREEN}═══ RESULTADO: PASA (los bugs han sido corregidos) ═══${RESET}\n`)
  process.exit(0)
}
