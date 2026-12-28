# Ilustración Anime en Pose Neutra (Vista Frontal) y Vista Previa Descargable

Este plan genera una ilustración anime pastel de cuerpo completo en vista frontal y pose neutra en T fiel al personaje de la hoja de referencia enviada —con brazos separados del torso, piernas rectas y fondo blanco liso sin texto ni marcos— e incorpora una pestaña dedicada dentro de la aplicación para revisarla a tamaño completo y descargarla sin modificar ni el modelo 3D ni el mapa de Hanamori.

## Revisión del Usuario y Decisiones Críticas

> [!IMPORTANT]
> **Decisiones confirmadas por ti en la fase de aclaración:**
> - **Ubicación de la pinza de gato rosa:** Se colocará en el **lado izquierdo de la imagen** en la vista frontal, respetando exactamente la posición visible en la hoja de referencia oficial.
> - **Uso en la aplicación:** Se generará la ilustración y se habilitará una vista previa limpia para que puedas revisarla y descargarla directamente, conservando intactos el estudio 360° 3D y la ciudad de Hanamori.

- **Preservación garantizada:** No se alterarán las dimensiones de Hanamori (105 × 68 m), sus edificios, ventanas, colisiones, cámara o controles, ni la geometría del estudio 3D de Suzu.

---

## 1. Descripción General y Concepto Principal

- **Qué hace:** Produce una lámina limpia de referencia frontal del personaje (cuerpo completo de pie, pose neutra en T con brazos ligeramente abiertos y separados del cuerpo, piernas rectas y juntas, sobre fondo blanco puro sin sombras proyectadas ni texto) y la presenta en un visor dedicado con zoom/encuadre completo y botón de descarga directa.
- **Público y contexto de uso:** Pensado para que dispongas de una ilustración frontal clara, simétrica y libre de obstrucciones en brazos o accesorios que sirva tanto para revisión artística como de base visual oficial del personaje.
- **Valor principal:** Resuelve la falta de una pose neutra limpia separada de collares de texto, paneles y poses cruzadas de la hoja de referencia original, manteniendo al 100 % la fidelidad cromática y de diseño.

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujos Principales de Usuario

1. **Acceso desde la barra superior:** Al lado de las vistas existentes (`Hanamori 3D`, `Modelo Suzu`, `Plano 105×68m`) aparecerá la pestaña `Ilustración 2D`.
2. **Inspección a tamaño completo sobre fondo limpio:** Al abrir `Ilustración 2D` verás la ilustración anime generada centrada en pantalla completa sobre un lienzo limpio, sin marcos ni etiquetas que tapen el dibujo.
3. **Control de zoom y descarga directa:** Desde una barra inferior discreta podrás alternar entre encuadre completo o zoom al detalle (rostro, pinza de gatito rosa, cárdigan, lazo y bolso) y pulsar **Descargar ilustración** para guardar el archivo de imagen en tu equipo.

### Identidad Visual y Tema

- **Dirección estética de la ilustración:** Anime pastel suave (no pixel art, no fotorrealista), iluminación uniforme sin sombras proyectadas en el suelo y sombreado pastel ligero en pliegues y cabello.
- **Detalles obligatorios del personaje:**
  - *Cabello y accesorio:* Cabello castaño oscuro muy largo y liso con flequillo y mechones definidos, con la pinza de gato rosa en el lado izquierdo de la imagen.
  - *Rostro:* Ojos grandes oscuros con iris detallado y brillos visibles, rubor suave y expresión serena.
  - *Vestimenta y accesorios:* Cárdigan rosa pastel con cuello blanco de volantes, lazo rosa en el pecho y botones visibles; falda plisada blanca; medias blancas hasta el muslo; zapatos plataforma rosas con lazo; bolso blanco con cara de gato colgado de forma visible.
  - *Composición:* Cuerpo completo en vista frontal estricta, brazos extendidos ligeramente hacia los lados separados del torso y totalmente visibles sin tocar el cuerpo, piernas juntas y rectas sobre el suelo, fondo blanco puro, sin texto ni marcos.
- **Diseño del visor web:** Superficie clara en tono marfil neutro (`#FAF7FA`) con tarjeta de exhibición sin bordes pesados, tipografía limpia y una barra inferior compacta con acento Sakura (`#D66B93`) para alternar zoom y descargar.

---

## 3. Decisiones Clave de Producto y Compromisos

- **Decisión 1: Generación fiel guiada directamente por la imagen de referencia**
  - *Enfoque elegido:* Utilizar la hoja de referencia oficial como imagen base directa al generar la nueva ilustración en formato vertical `3:4`, reforzando en las instrucciones la pose en T abierta, la pinza en el lado izquierdo de la imagen, el fondo blanco liso y la ausencia total de texto o marcos.
  - *Por qué:* Garantiza coherencia exacta en peinado, proporciones, paleta pastel y accesorios sin inventar rasgos ajenos al personaje.
  - *Alternativas descartadas:* Generar la imagen solo desde texto sin referencia visual (aumentaría el riesgo de alterar la forma del cuello de volantes, el bolso o el diseño del rostro).

- **Decisión 2: Visor dedicado con descarga en lugar de sobrescribir el estudio 3D**
  - *Enfoque elegido:* Añadir una vista propia (`Ilustración 2D`) junto a `Modelo Suzu` y `Hanamori 3D`.
  - *Por qué:* Cumple tu elección confirmada de revisar y descargar la ilustración manteniendo intacto todo el trabajo 3D previo.
  - *Alternativas descartadas:* Reemplazar la demostración 360° (eliminaría el visor orbital y la verificación `.glb` ya implementados).

---

## 4. Arquitectura Técnica y Estrategia de Datos

### Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          Aplicación Principal                           │
│  Selector Superior: [ Modelo Suzu | Ilustración 2D | Hanamori | Plano ] │
└───────────────┬──────────────────────────┬──────────────────────────────┘
                │                          │
                ▼                          ▼
┌───────────────────────────────┐ ┌───────────────────────────────────────┐
│     Visor Ilustración 2D      │ │   Vistas 3D y Plano (Sin Cambios)     │
│  • Imagen generada (ref. base)│ │   • Estudio 360° Suzu + GLB           │
│  • Encuadre completo / Zoom   │ │   • Hanamori 3D (105 × 68 m intacto)  │
│  • Descarga directa de imagen │ │   • Plano técnico 105 × 68 m          │
└───────────────────────────────┘ └───────────────────────────────────────┘
```

### Modelo de Datos y Estado

- **Recurso visual generado:** Activo estático en proporción `3:4` generado a partir de la hoja de referencia oficial con pose neutra en T y fondo blanco liso.
- **Estado del visor:**
  - *Nivel de ampliación (`fit` | `detail`):* Permite revisar la figura completa o acercar los detalles del rostro, cárdigan, pinza y bolso.
  - *Acción de descarga:* Dispara la descarga directa del archivo generado mediante enlace temporal de navegador sin salir de la aplicación.

### Flujo de Generación e Integración

```
Referencia oficial enviada
   │
   ├──► Generación de ilustración anime pastel (3:4, vista frontal, pose T)
   │       • Pinza de gato rosa a la izquierda de la imagen
   │       • Brazos separados, piernas juntas, fondo blanco liso
   │       • Sin texto ni marcos
   │
   └──► Integración en pestaña "Ilustración 2D"
           • Vista limpia centrada + selector de encuadre/zoom + Descargar
```
