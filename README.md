# Crux — Crucigramas Offline

Aplicación web progresiva (**PWA**) minimalista de crucigramas bilingües (**ES / EN**) sin ayudas ni pistas automáticas, diseñada para estimular la memoria y la neuroplasticidad y funcionar **100% offline** en escritorio y móvil.

---

## Cómo funciona la aplicación

- **12 categorías temáticas:** Cultura General, Animales, Ciudades, Países, Naturaleza, Ciencia, Historia, Tecnología, Deportes, Arte y Cocina, Famosos y Astronomía.
- **3 niveles de dificultad por tema:**
  - **Fácil:** 10 palabras
  - **Medio:** 20 palabras
  - **Avanzado:** 30 palabras
  - En total hay **72 crucigramas base** (12 temas × 3 niveles × 2 idiomas).
- **Generación aleatoria (`Shuffle`):** Desde la barra superior del crucigrama puedes tocar el ícono de mezcla para generar un tablero distinto al instante usando una semilla determinista y el *pool* completo de palabras de ese tema.
- **Validación en tiempo real:** Cada palabra completa se colorea en verde si es correcta o en rojo si tiene errores; el porcentaje de avance cuenta únicamente palabras completadas correctamente.
- **Persistencia local offline:** Todo el progreso, preferencias (idioma, tema claro/oscuro) y la semilla del tablero actual se guardan automáticamente en el dispositivo usando **IndexedDB** (`src/db/localNoSqlDb.ts`) con espejo síncrono en `localStorage` (`src/utils/storage.ts`).
- **Experiencia móvil nativa:** Teclado táctil integrado (con soporte de `Ñ` en español), pista activa compacta en acordeón desplegable, menú lateral con acordeones de Horizontales/Verticales y zoom/paneo automático en tableros de 20 y 30 palabras.

---

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Interfaz | **React 19** + **TypeScript 7** |
| Empaquetado y dev server | **Vite 8** |
| Estilos | **Tailwind CSS 4** (`@tailwindcss/vite`) |
| Íconos | **Lucide React** |
| PWA / Offline | **vite-plugin-pwa** + **Workbox** (`generateSW`) |
| Almacenamiento local | **IndexedDB** + **localStorage** |
| Gestor de paquetes y tests | **Bun** (`bun test` + `node:test`) |

---

## Motor de generación y arquitectura

Los datos y la lógica viven 100% en el cliente (sin API ni servidor externo):

- **`src/engine/crosswordGenerator.ts`** — Motor de construcción de cuadrículas:
  - Normaliza letras eliminando acentos diacríticos y preservando la `Ñ` en español.
  - Ejecuta un algoritmo *greedy* multi-ancla (prueba hasta 4 palabras iniciales en horizontal y vertical) que maximiza intersecciones y minimiza el área total y la desproporción de la cuadrícula.
  - Relaja progresivamente `maxSpan` solo si es necesario para garantizar el número exacto de palabras del nivel.
  - Garantiza ausencia de colisiones ilegales y una sola componente conexa.
  - Soporta generación aleatoria reproducible mediante PRNG **`mulberry32`** y barajado **Fisher-Yates** cuando `seed > 0`.
- **`src/engine/gameLogic.ts`** — Evaluación del tablero, estados por palabra/celda, navegación por teclado/flechas, salto entre definiciones y formato de tiempo.
- **`src/data/`** — Bancos de palabras bilingües y configuración:
  - `banksA.ts` (Cultura General, Animales, Ciudades, Países, Naturaleza)
  - `banksB.ts` (Ciencia, Historia, Tecnología, Deportes, Arte y Cocina)
  - `banksC.ts` (Famosos, Astronomía)
  - `puzzles.ts` (caché por `idioma-tema-dificultad#semilla` y selección del pool combinado al mezclar)
  - `i18n.ts` (cadenas de interfaz en español e inglés)
- **`src/engine/crossword.test.ts`** — Suite de verificación estructural (valida los 72 crucigramas base, conectividad BFS, integridad de pistas, navegación, persistencia y semillas aleatorias).

---

## Cómo correrlo localmente

**Prerrequisito:** [Bun](https://bun.sh/) (`>= 1.2`) o Node.js 22+.

```bash
# 1. Instalar dependencias
bun install

# 2. Levantar el servidor de desarrollo (http://localhost:3000)
bun run dev

# 3. Verificación de tipos TypeScript
bun run lint

# 4. Ejecutar tests del motor y los 72 crucigramas
bun test src/engine/crossword.test.ts

# 5. Compilar la versión de producción + PWA en dist/
bun run build

# 6. Previsualizar el build de producción
bun run preview
```

---

## Instalación como app (Android y macOS)

Crux incluye un manifiesto PWA unificado (`dist/manifest.webmanifest`), Service Worker con precaché offline (`dist/sw.js`) e íconos en `192x192`, `512x512`, `maskable 512x512` y `apple-touch-icon.png` (`180x180`).

Una vez desplegada la carpeta `dist/` en cualquier hosting **HTTPS** (por ejemplo, Vercel, Netlify, Cloudflare Pages o GitHub Pages):

- **Android (Chrome / Edge / Brave):** Abre la URL y pulsa **Instalar** (botón integrado en la cabecera) o **Menú → Instalar aplicación / Añadir a la pantalla de inicio**.
- **macOS (Safari 17+ / Chrome / Edge):**
  - En **Safari**: menú **Archivo → Añadir al Dock…**
  - En **Chrome / Edge**: pulsa el ícono **Instalar Crux** en la barra de direcciones.
- **iOS / iPadOS (Safari):** Pulsa **Compartir → Añadir a pantalla de inicio**.

> **Nota:** Esta release (`V1.0`) distribuye el paquete web PWA (`crux-v1.0-pwa-dist.zip`) y su manifiesto unificado (`manifest.webmanifest`) listos para instalarse en Android y macOS desde el navegador.
