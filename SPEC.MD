# **Click&Clean — ¿Quién hace qué en casa?**

## **Especificación de producto y software**

| Propiedad | Valor |
| :---- | :---- |
| Proyecto | Click&Clean — ¿Quién hace qué en casa? |
| Documento | SPEC.MD |
| Versión | 1.1.0 |
| Estado | Iteración 002 implementada (Auth + Firestore) |
| Metodología | Spec-Driven Development (SDD) |
| Idioma | Español (`es-ES`) |
| Plataforma | Web responsive |

---

# **1. Visión del producto**

## **1.1 Descripción**

Click&Clean es una aplicación web para organizar la vida doméstica en familias, parejas y pisos compartidos, eliminando discusiones recurrentes sobre quién limpia, quién hace la compra, quién cocina o cómo se reparten las facturas.

Su objetivo es ofrecer un centro operativo claro y equitativo que unifique el reparto de tareas, el calendario semanal de limpieza, la lista de la compra compartida, los recordatorios de recibos con ajuste de cuentas y un sistema positivo de puntos y recompensas.

La aplicación está diseñada siguiendo una arquitectura modular en frontend con separación clara de dominio, estado y vistas, preparada para evolucionar hacia persistencia remota multiusuario y sincronización en tiempo real entre dispositivos.

## **1.2 Objetivos principales**

* Visibilizar de forma transparente qué tarea corresponde a cada conviviente cada día.
* Garantizar un reparto equitativo del esfuerzo doméstico según tiempo estimado y carga semanal.
* Automatizar la rotación semanal de turnos de limpieza por estancias.
* Centralizar la lista de la compra compartida y facilitar el paso directo del carrito a gasto común.
* Evitar olvidos e impagos mediante recordatorios de facturas y cálculo automático de liquidación de deudas.
* Incentivar la colaboración constante mediante puntos, rachas semanales y recompensas acordadas en casa.
* Mantener una arquitectura limpia y extensible sin lógica acoplada.
* Facilitar el desarrollo iterativo asistido por agentes de IA bajo reglas estrictas de especificación.

## **1.3 Principios fundamentales**

1. **Local-first (MVP):** En la versión inicial todos los datos del hogar se persisten localmente en el navegador sin requerir backend ni registro previo.
2. **Transparencia y equidad:** Las reglas de asignación de tareas, reparto de gastos y cálculo de puntos deben ser deterministas y comprensibles para todos los convivientes.
3. **Refuerzo positivo:** El sistema premia la colaboración con puntos, rachas y recompensas canjeables; nunca penaliza ni resta mérito semanal al canjear premios.
4. **Modularidad:** Cada dominio funcional (Resumen, Tareas, Calendario, Compra, Facturas, Puntos, Convivientes) encapsula su interfaz y opera sobre contratos tipados.
5. **Testabilidad:** Todo requisito `MUST` y `SHOULD` dispone de criterios de aceptación verificables (`AC-XXX`).
6. **Evolución controlada:** Ninguna mejora se implementa por intuición (*vibe coding*); toda modificación nace en `SPEC.MD` y queda registrada en el historial de iteraciones.

---

# **2. Decisiones tecnológicas**

## **2.1 Stack tecnológico**

| Capa | Tecnología | Versión / Estado |
| :---- | :---- | :---- |
| UI & Componentes | React | `19.0.1` (implementado) |
| Lenguaje | TypeScript | `7.0.2` (implementado) |
| Empaquetador / Dev Server | Vite | `8.3.0` en puerto `3000` (implementado) |
| Estilos | Tailwind CSS v4 (`@tailwindcss/vite`) | `4.3.3` (implementado) |
| Iconografía | Lucide React | `0.546.0` (implementado) |
| Tipografía | Outfit, DM Sans, JetBrains Mono | Google Fonts + `tabular-nums` (implementado) |
| Autenticación | Firebase Authentication (Google / Gmail, Apple, Email) | Implementado (`src/firebase.ts`, `AuthScreen.tsx`) |
| Base de datos & Sync | Cloud Firestore + Reglas endurecidas | Implementado (`firestore.rules`, `householdFirestore.ts`) |
| Preferencia local | `localStorage` (`clickclean_active_profile_*`) | Implementado (perfil activo por dispositivo) |
| Gestión de paquetes | npm | `package.json` (implementado) |
| Validación de esquema (objetivo) | Zod | Planificado en fase de endurecimiento |
| Testing unitario / E2E (objetivo) | Vitest / React Testing Library / Playwright | Planificado en Estrategia de Testing |

Las dependencias deberán mantenerse estables y compatibles, evitando introducir librerías innecesarias fuera de especificación.

## **2.2 Arquitectura**

Se utiliza una arquitectura modular organizada por dominios funcionales del hogar:

* **Overview** (Resumen diario y KPIs)
* **Tasks** (Reparto de tareas y balance equitativo)
* **Calendar** (Calendario semanal de limpieza y rotación)
* **Shopping** (Lista de la compra compartida y conversión a gasto)
* **Bills** (Facturas, recibos y ajuste de cuentas)
* **Points** (Ranking semanal, rachas, recompensas e historial)
* **Household** (Convivientes, perfil activo y configuración)
* **Storage** (Persistencia del estado del hogar)

Las vistas de interfaz (`src/components/*`) no mutan directamente el almacenamiento ni duplican reglas de cálculo global; delegan las acciones al gestor de estado central y funciones de dominio.

## **2.3 Almacenamiento**

La versión `1.1.0` utiliza **Firebase Authentication** y **Cloud Firestore** (con reglas de seguridad endurecidas en `firestore.rules` y plano de esquema en `firebase-blueprint.json`), manteniendo `localStorage` únicamente para recordar el perfil doméstico activo en cada dispositivo.

* Al iniciar sesión por primera vez con un usuario verificado, `ensureUserHousehold()` aprovisiona automáticamente un hogar privado y su subcolección de control de acceso (`access/{uid}`) antes de sembrar los datos iniciales una única vez.
* Todas las mutaciones y escuchas en tiempo real (`onSnapshot`) están condicionadas a `authReady && user.emailVerified === true` y pasan por `src/services/householdFirestore.ts`.

---

# **3. Alcance del producto**

## **3.1 MVP (v1.0.0 — Baseline actual)**

La primera versión incluye:

1. Panel **Resumen** con KPIs del hogar, tareas de hoy, balance de colaboración y alertas rápidas.
2. **Reparto de tareas** con creación, edición, reasignación, eliminación, filtros y algoritmo de reparto equitativo automático.
3. **Calendario de limpieza** de lunes a domingo, filtro por estancia/persona, resumen por estancia y rotación semanal automática.
4. **Lista de la compra compartida** por pasillos, marcado de urgentes, botones rápidos de básicos frecuentes y conversión del carrito comprado a factura.
5. **Facturas y recibos** con alertas de vencimiento, cálculo de cuota por persona y ajuste simplificado de deudas entre convivientes.
6. **Sistema de puntos** con ranking semanal, rachas, catálogo de recompensas canjeables, creación de nuevas recompensas e historial de actividad.
7. **Gestión de convivientes** con selector de perfil activo en el dispositivo, alta/baja protegida de miembros, configuración del hogar y restablecimiento de datos de ejemplo.
8. **Inicio de sesión multi-proveedor (Google / Gmail, Apple y correo electrónico)** con puerta de verificación de correo (`v1.1.0`).
9. **Sincronización en la nube en tiempo real (Firestore)** y unión a hogares compartidos mediante ID + código de invitación (`v1.1.0`).

## **3.2 Funcionalidades futuras (fuera del alcance actual)**

Quedan pendientes para futuras iteraciones (`ITER-XXX`):

* Notificaciones push, por correo o WhatsApp de tareas y recibos próximos a vencer.
* Reparto desigual de gastos por porcentajes o tamaño de habitación.
* Evidencia fotográfica opcional de tareas completadas.
* Exportación de informes mensuales en CSV o PDF.
* Asistente inteligente para generar el cuadrante inicial según características de la vivienda.

---

# **4. Requisitos funcionales**

Cada requisito dispone de un identificador único y debe contar con pruebas o criterios de aceptación verificables.

## **4.1 Resumen diario y KPIs (`Overview`)**

**FR-001:** El sistema MUST mostrar en la vista principal un resumen con cuatro indicadores: tareas del día, progreso semanal porcentual, artículos pendientes de compra y próxima factura pendiente.

**FR-002:** El sistema MUST mostrar la lista de tareas correspondientes al día de la semana actual bajo el título «¿Quién hace qué hoy?».

**FR-003:** El usuario MUST poder alternar la vista diaria entre `Todas` y `Solo las mías` según el perfil activo (`activeMemberId`).

**FR-004:** El sistema MUST mostrar el balance semanal de colaboración por conviviente indicando puntos, tareas completadas y porcentaje respecto al reparto ideal (`100% / número de convivientes`).

**FR-005:** El sistema SHOULD ofrecer accesos directos desde el resumen hacia la lista de compra, facturas, calendario, ranking y equilibrado semanal.

## **4.2 Gestión y reparto de tareas (`Tasks`)**

**FR-006:** El usuario MUST poder crear una tarea especificando título, estancia, categoría, responsable, día de la semana, frecuencia, puntos, duración estimada en minutos y si participa en rotación automática.

**FR-007:** El usuario MUST poder editar cualquier propiedad de una tarea existente mediante el modal de tarea.

**FR-008:** El usuario MUST poder eliminar una tarea.

**FR-009:** El usuario MUST poder reasignar directamente el responsable de una tarea desde la tabla o el calendario sin abrir modales.

**FR-010:** El usuario MUST poder marcar una tarea como completada o reabrirla como pendiente.

**FR-011:** Al completar una tarea, el sistema MUST sumar sus puntos al total acumulado (`points`) y semanal (`weeklyPoints`) del responsable acreditado, incrementar `completedCount` y registrar la entrada en `activity`.

**FR-012:** Al desmarcar una tarea completada, el sistema MUST revertir los puntos y el contador sumados sin permitir valores negativos.

**FR-013:** El usuario MUST poder filtrar tareas por texto (título o estancia), estancia, estado (`Todas`, `Pendientes`, `Hechas`) y conviviente.

**FR-014:** El sistema MUST incluir un algoritmo de **Reparto equitativo automático** que distribuya todas las tareas pendientes ordenadas de mayor a menor duración (`estimatedMinutes`) asignando cada una al conviviente con menor carga acumulada (`weeklyPoints` + minutos ya asignados).

**FR-015:** El sistema MUST mostrar tarjetas de carga pendiente por conviviente (número de tareas pendientes y minutos totales estimados).

## **4.3 Calendario semanal de limpieza (`Calendar`)**

**FR-016:** El sistema MUST presentar una parrilla semanal de 7 días (Lunes a Domingo) destacando visualmente el día actual (`Hoy`).

**FR-017:** El usuario MUST poder filtrar el calendario por estancia y por conviviente.

**FR-018:** El usuario MUST poder crear una tarea directamente para un día concreto desde la cabecera de ese día.

**FR-019:** El sistema MUST ofrecer la acción **Rotar turnos semanales**, que avanza `assigneeId` al siguiente conviviente en orden circular y reinicia `status` a `'pending'` exclusivamente en las tareas con `autoRotate === true`.

**FR-020:** El sistema MUST mantener intacto el responsable de las tareas con `autoRotate === false` durante la rotación semanal.

**FR-021:** El sistema MUST mostrar un resumen agrupado por estancia con los responsables asignados, tareas completadas y tareas pendientes.

## **4.4 Lista de la compra compartida (`Shopping`)**

**FR-022:** El usuario MUST poder añadir productos indicando nombre, cantidad, pasillo, precio estimado (€) y prioridad urgente opcional.

**FR-023:** El sistema SHOULD ofrecer botones rápidos de «Básicos frecuentes» para añadir productos habituales en un clic.

**FR-024:** La lista de pendientes MUST ordenar primero los artículos marcados como `urgent === true`.

**FR-025:** El usuario MUST poder filtrar los productos pendientes por pasillo.

**FR-026:** Al marcar un producto como comprado, el sistema MUST registrar `boughtById = activeMemberId`, otorgar `+10` puntos al perfil activo (`points` y `weeklyPoints`) y registrar el movimiento en el historial.

**FR-027:** Al desmarcar un producto comprado, el sistema MUST devolverlo a pendientes y revertir los `10` puntos al comprador original.

**FR-028:** El usuario MUST poder eliminar productos individuales o vaciar la lista de comprados.

**FR-029:** El usuario MUST poder convertir los productos comprados en una factura pagada en la sección **Facturas y recibos**, sumando su importe estimado, asignando `paidById = activeMemberId`, marcándola como dividida a partes iguales y limpiando el carrito comprado.

## **4.5 Facturas, recibos y ajuste de cuentas (`Bills`)**

**FR-030:** El usuario MUST poder registrar facturas o recibos indicando concepto, categoría, importe (€), fecha límite, titular responsable, periodicidad (`Mensual`, `Bimestral`, `Puntual`), nota opcional y si se divide a partes iguales.

**FR-031:** El sistema MUST calcular y mostrar: total pendiente por pagar, cuota pendiente por persona y total pagado.

**FR-032:** El sistema MUST señalar explícitamente con texto e icono el estado de vencimiento de cada factura pendiente: `Vencida` (`dueDate < hoy`), `Vence hoy` o próxima (`0 <= días <= 3`), o plazo normal (`> 3 días`).

**FR-033:** El usuario MUST poder marcar una factura pendiente como pagada (acreditando `paidById = activeMemberId`, `paidAt = hoy` y `+5` puntos al pagador) o reabrirla como pendiente.

**FR-034:** El usuario MUST poder eliminar facturas.

**FR-035:** El sistema MUST calcular automáticamente el **Ajuste de cuentas entre convivientes** sobre todas las facturas pagadas con `splitEqually === true`, generando las transferencias mínimas (`deudor -> acreedor: importe €`) para equilibrar lo pagado por cada miembro frente a la cuota media (tolerancia `0,50 €`).

## **4.6 Sistema de puntos y recompensas (`Points`)**

**FR-036:** El sistema MUST mostrar un ranking semanal ordenado por `weeklyPoints` descendente (desempate por `points`), indicando progreso respecto a `weeklyGoalPoints`, tareas completadas, racha en días y saldo acumulado.

**FR-037:** El usuario MUST poder canjear recompensas del catálogo usando el saldo `points` del perfil activo siempre que `activeMember.points >= reward.costPoints`.

**FR-038:** El canje de una recompensa MUST descontar `costPoints` únicamente del saldo acumulado (`points`), sin reducir `weeklyPoints`, y registrar el evento en `activity`.

**FR-039:** El sistema MUST deshabilitar la acción de canje cuando el perfil activo no tenga puntos suficientes.

**FR-040:** El usuario MUST poder crear nuevas recompensas personalizadas indicando título, descripción y coste en puntos.

**FR-041:** El sistema MUST mostrar un historial cronológico inverso de los últimos movimientos del hogar (máximo 30 registros).

## **4.7 Convivientes y configuración (`Household`)**

**FR-042:** El usuario MUST poder cambiar el **perfil activo** en el dispositivo desde la barra lateral o desde la vista de Convivientes.

**FR-043:** El usuario MUST poder añadir nuevos convivientes indicando nombre y rol.

**FR-044:** El usuario MUST poder eliminar convivientes siempre que permanezcan al menos **2 convivientes** en el hogar.

**FR-045:** Al eliminar un conviviente, el sistema MUST reasignar automáticamente sus tareas y facturas al primer conviviente restante y actualizar `activeMemberId` si correspondía al miembro eliminado.

**FR-046:** El usuario MUST poder editar el nombre del hogar, el tipo de convivencia (`Piso compartido`, `Pareja`, `Familia`) y el objetivo semanal de puntos por persona.

**FR-047:** El usuario MUST poder restablecer los datos iniciales de demostración.

## **4.8 Autenticación y Hogar Compartido (`Auth` — `v1.1.0`)**

**FR-048:** El sistema MUST requerir inicio de sesión antes de acceder a los datos de un hogar, mostrando la pantalla `AuthScreen` cuando no exista sesión activa.

**FR-049:** El usuario MUST poder iniciar sesión con **Google / Gmail** (`GoogleAuthProvider` mediante `signInWithPopup`).

**FR-050:** El sistema MUST ofrecer acceso con **Apple** (`OAuthProvider('apple.com')`) y con **correo electrónico y contraseña** (inicio de sesión, registro y recuperación de contraseña), informando claramente si algún proveedor adicional aún no ha sido activado en Firebase Console (`auth/operation-not-allowed`).

**FR-051:** Para cuentas registradas con correo y contraseña cuyo `emailVerified` sea `false`, el sistema MUST bloquear el acceso a Firestore mostrando una pantalla de verificación con opción de reenvío de enlace y recarga de estado.

**FR-052:** Cada hogar MUST generar un `inviteCode` alfanumérico único visible en `Convivientes`, permitiendo que otros usuarios autenticados se unan en tiempo real introduciendo el ID del hogar y dicho código.

**FR-053:** El usuario MUST poder cerrar sesión en cualquier momento desde la barra lateral (escritorio o móvil).

**FR-054:** Toda lectura/escritura en Firestore MUST estar protegida por `firestore.rules` (aislamiento de PII en `/users/{uid}`, Master Gate en `/households/{id}/access/{uid}`, validación de claves y tamaños, y verificación `email_verified == true`).

---

# **5. Requisitos no funcionales**

## **5.1 Rendimiento**

**NFR-001:** Todas las interacciones locales (marcar tarea, añadir compra, filtrar, cambiar de vista) MUST responder de forma instantánea ($\le 200\text{ ms}$) sin recargas de página.

**NFR-002:** Las animaciones de microinteracción MUST emplear únicamente propiedades de composición (`transform`, `opacity`) y respetar `prefers-reduced-motion: reduce`.

**NFR-003:** La aplicación SHOULD mantener fluidez con al menos 200 tareas, 200 artículos de compra y 100 facturas almacenadas en el estado local.

## **5.2 Usabilidad**

**NFR-004:** La interfaz MUST ser responsive para escritorio (`1440px`), tablet y móvil (`< 1024px` con menú lateral deslizable).

**NFR-005:** La aplicación MUST mostrar confirmaciones breves (`role="status"`, `aria-live="polite"`) tras completar acciones clave (completar tarea, rotar turnos, pagar factura, canjear recompensa).

**NFR-006:** Todos los importes económicos, contadores, duraciones y puntos MUST utilizar numerales tabulares (`tabular-nums`) para evitar saltos visuales y alinear columnas.

**NFR-007:** Todo estado semántico (vencido, próximo a vencer, urgente, pagado) MUST combinarse con texto e icono explícito, nunca solo con color.

## **5.3 Accesibilidad**

**NFR-008:** La aplicación SHOULD cumplir WCAG 2.2 nivel AA en contraste de texto ($\ge 4.5:1$ en cuerpo).

**NFR-009:** Todos los controles interactivos, botones de icono, selectores y entradas MUST contar con etiquetas o `aria-label` descriptivos.

**NFR-010:** Los modales (`TaskModal`, `BillModal`) MUST cerrarse mediante la tecla `Escape`, el botón de cierre o clic fuera del diálogo, y disponer de `role="dialog"` y `aria-modal="true"`.

## **5.4 Seguridad e integridad**

**NFR-011:** No se MUST ejecutar HTML crudo ni scripts provenientes de entradas de texto del usuario (uso exclusivo de enlaces seguros de React).

**NFR-012:** Los datos locales MUST permanecer aislados en el almacenamiento del origen del navegador.

**NFR-013:** Las credenciales o claves de API futuras nunca MUST exponerse en código cliente ni en `SPEC.MD`.

## **5.5 Fiabilidad**

**NFR-014:** Un error de lectura o corrupción en `localStorage` MUST recuperarse automáticamente cargando el estado inicial válido sin bloquear la aplicación.

**NFR-015:** Las imágenes de avatar MUST incluir fallback automático a iniciales si falla la carga del recurso gráfico.

---

# **6. Modelo de datos**

Todas las entidades están definidas en `src/types.ts` bajo la raíz `HouseholdState`.

## **6.1 HouseholdSettings**

Configuración general del hogar.

* `houseName`: `string`
* `houseMode`: `'Piso compartido' | 'Pareja' | 'Familia'`
* `weeklyGoalPoints`: `number` ($\ge 30$)

## **6.2 Member**

Representa a un conviviente del hogar.

* `id`: `string`
* `name`: `string`
* `roleLabel`: `string`
* `avatarUrl?`: `string`
* `points`: `number` ($\ge 0$, saldo canjeable acumulado)
* `weeklyPoints`: `number` ($\ge 0$, puntuación de la semana en curso)
* `completedCount`: `number` ($\ge 0$)
* `streakDays`: `number` ($\ge 0$)

## **6.3 ChoreTask**

Representa una tarea doméstica o de limpieza.

* `id`: `string`
* `title`: `string`
* `room`: `'Cocina' | 'Baño' | 'Salón' | 'Dormitorios' | 'Zonas comunes' | 'Exterior'`
* `category`: `'Limpieza' | 'Cocina' | 'Compras' | 'Mantenimiento' | 'Otros'`
* `assigneeId`: `string` (referencia a `Member.id`)
* `dayOfWeek`: `number` (`0` = Lunes ... `6` = Domingo)
* `frequency`: `'Diaria' | 'Cada 3 días' | 'Semanal' | 'Quincenal' | 'Puntual'`
* `points`: `number` ($\ge 5$)
* `estimatedMinutes`: `number` ($\ge 5$)
* `status`: `'pending' | 'done'`
* `autoRotate`: `boolean`
* `lastCompletedAt?`: `string` (ISO 8601)
* `lastCompletedById?`: `string`

## **6.4 ShoppingItem**

Representa un artículo en la lista de la compra compartida.

* `id`: `string`
* `name`: `string`
* `quantity`: `string`
* `aisle`: `'Frutas y verduras' | 'Lácteos y huevos' | 'Despensa' | 'Limpieza' | 'Bebidas' | 'Otros'`
* `urgent`: `boolean`
* `addedById`: `string`
* `bought`: `boolean`
* `boughtById?`: `string`
* `estimatedPrice`: `number` ($\ge 0$)
* `addedAt`: `string` (ISO 8601)

## **6.5 BillReminder**

Representa una factura, recibo o gasto compartido.

* `id`: `string`
* `title`: `string`
* `category`: `'Alquiler' | 'Luz' | 'Agua' | 'Gas' | 'Internet' | 'Comunidad' | 'Compra' | 'Otros'`
* `amount`: `number` ($> 0$)
* `dueDate`: `string` (`YYYY-MM-DD`)
* `status`: `'pending' | 'paid'`
* `responsibleId`: `string`
* `paidById?`: `string`
* `paidAt?`: `string` (`YYYY-MM-DD`)
* `recurring`: `'Mensual' | 'Bimestral' | 'Puntual'`
* `splitEqually`: `boolean`
* `notes?`: `string`

## **6.6 RewardItem**

Representa una recompensa canjeable con puntos domésticos.

* `id`: `string`
* `title`: `string`
* `description`: `string`
* `costPoints`: `number` ($\ge 10$)

## **6.7 ActivityEntry**

Representa un evento reciente del historial de colaboración.

* `id`: `string`
* `timestamp`: `string` (ISO 8601)
* `memberId`: `string`
* `type`: `'chore' | 'shopping' | 'bill' | 'reward' | 'rotation'`
* `summary`: `string`
* `pointsDelta`: `number`

---

# **7. Reglas de negocio**

**BR-001:** Todo hogar MUST contar en todo momento con al menos **2 convivientes** (`members.length >= 2`).

**BR-002:** Al eliminar un conviviente, sus tareas y facturas asociadas MUST reasignarse al primer conviviente restante para no dejar referencias huérfanas.

**BR-003:** Ningún valor de `points`, `weeklyPoints` o `completedCount` puede ser menor que `0`.

**BR-004:** Completar una tarea suma `+task.points`; comprar un producto suma `+10` puntos; marcar una factura como pagada suma `+5` puntos.

**BR-005:** Revertir una tarea, compra o factura pagada MUST revertir exactamente su impacto correspondiente en puntos sin generar saldos negativos.

**BR-006:** Canjear una recompensa descuenta `costPoints` de `points`, pero MUST NOT modificar `weeklyPoints` para preservar la equidad del ranking semanal y del reparto automático.

**BR-007:** La rotación semanal de turnos solo afecta a tareas con `autoRotate === true`, avanzando circularmente en el array `members` y reiniciando su estado a `'pending'`.

**BR-008:** El algoritmo de reparto equitativo asigna las tareas pendientes priorizando primero las de mayor duración (`estimatedMinutes`) hacia los convivientes con menor puntuación/carga acumulada.

**BR-009:** El ajuste de cuentas entre convivientes solo computa facturas con `status === 'paid'` y `splitEqually === true`, omitiendo diferencias residuales inferiores a `0,50 €`.

**BR-010:** El registro de actividad (`activity`) conserva como máximo las últimas **30 entradas**.

---

# **8. Diseño de interfaz**

## **8.1 Navegación principal**

La aplicación dispone de 7 secciones accesibles desde la barra lateral fija en escritorio y cajón deslizable en móvil:

* **Resumen** (`resumen`)
* **Reparto de tareas** (`tareas`, con contador de pendientes)
* **Calendario** (`calendario`)
* **Lista de la compra** (`compra`, con contador de pendientes)
* **Facturas y recibos** (`facturas`, con contador de pendientes)
* **Puntos y ranking** (`puntos`)
* **Convivientes** (`convivientes`)

## **8.2 Cabecera y contrato visual**

* **Cabecera superior (`h-16`):** Breadcrumb a la izquierda (`{houseName} / {Sección actual}`) y exactamente 1 acción principal a la derecha (`Nueva tarea` o `Nueva factura` en la sección de facturas).
* **Selector de perfil activo:** Fijo al pie de la barra lateral con avatar, nombre y saldo actual de puntos.

## **8.3 Pantallas principales**

* **Resumen:** Tira de 4 KPIs + columna principal «¿Quién hace qué hoy?» + panel lateral «Balance de colaboración» y «Compra urgente y recibos».
* **Reparto de tareas:** Tarjetas de carga por conviviente + barra de búsqueda/filtros + botón de reparto equitativo + tabla de alta densidad.
* **Calendario:** Barra de filtros y botón «Rotar turnos semanales» + parrilla de 7 días + tabla resumen por estancia.
* **Lista de la compra:** Formulario rápido de alta + chips de básicos frecuentes + lista de pendientes + columna de comprados con botón de conversión a factura.
* **Facturas y recibos:** 3 KPIs económicos + tabla filtrable de recibos + panel «Ajuste de cuentas entre convivientes».
* **Puntos y ranking:** Ranking semanal con barras de objetivo + catálogo de recompensas con formulario de creación + historial de movimientos.
* **Convivientes:** Lista de miembros con selector de perfil activo + formulario de alta + panel de configuración del hogar y botón «Restablecer».

## **8.4 Diseño visual**

* Estética limpia, luminosa y funcional orientada a lectura rápida en familia o piso compartido.
* Regla 60-30-10: fondo `slate-50`, tarjetas planas `white` con borde `slate-200` (sin tarjetas anidadas con sombras pesadas) y acento `blue-600`.
* Sin texto de relleno, sin etiquetas decorativas tipo *pill* sobre metadatos, y sin barras de estado técnicas ficticias.

---

# **9. Arquitectura de software**

## **9.1 Organización por módulos**

* **Overview (`OverviewView.tsx`):** Agregación de KPIs diarios y vista rápida del hogar.
* **Tasks (`TasksView.tsx`, `TaskModal.tsx`):** CRUD de tareas, filtros y algoritmo de carga.
* **Calendar (`CalendarView.tsx`):** Vista semanal, cobertura por estancia y rotación.
* **Shopping (`ShoppingView.tsx`):** Gestión del carrito compartido y conversión a gasto.
* **Bills (`BillsView.tsx`, `BillModal.tsx`):** Vencimientos, estados de pago y liquidación de deudas.
* **Points (`PointsView.tsx`):** Ranking semanal, recompensas e historial.
* **Household (`HouseholdView.tsx`, `Avatar.tsx`):** Miembros, perfil activo y ajustes del hogar.
* **Core / State (`App.tsx`, `types.ts`, `initialState.ts`, `format.ts`):** Contrato de tipos, estado centralizado, reglas de negocio y persistencia.

## **9.2 Estructura de carpetas**

### Estructura actual (`v1.1.0`)

```text
click-and-clean/
├── SPEC.MD
├── firebase-blueprint.json
├── firebase-applet-config.json
├── firestore.rules
├── security_spec.md
├── eslint.config.js
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── index.css
    ├── firebase.ts
    ├── types.ts
    ├── App.tsx
    ├── assets/
    │   └── images/
    ├── data/
    │   └── initialState.ts
    ├── services/
    │   └── householdFirestore.ts
    ├── utils/
    │   └── format.ts
    └── components/
        ├── AuthScreen.tsx
        ├── Avatar.tsx
        ├── ErrorBoundary.tsx
        ├── OverviewView.tsx
        ├── TasksView.tsx
        ├── CalendarView.tsx
        ├── ShoppingView.tsx
        ├── BillsView.tsx
        ├── PointsView.tsx
        ├── HouseholdView.tsx
        ├── TaskModal.tsx
        └── BillModal.tsx
```

### Estructura objetivo recomendada para evolución (`v1.1+`)

Cuando el proyecto crezca en complejidad o incorpore persistencia remota y pruebas automatizadas, la lógica de negocio de `App.tsx` deberá extraerse gradualmente hacia `src/core/services/` y `src/infrastructure/storage/`, manteniendo las pruebas en `tests/unit/`, `tests/integration/` y `tests/e2e/`.

## **9.3 Dependencias entre módulos**

* Los componentes de vista (`src/components/*`) solo reciben props y callbacks; no leen ni escriben directamente en `localStorage`.
* `src/types.ts` no importa de ningún componente ni librería externa.
* Las utilidades (`src/utils/format.ts`) son funciones puras sin efectos secundarios.
* No se permiten dependencias circulares entre vistas ni módulos.

---

# **10. Contratos y comportamiento del sistema**

Las operaciones lógicas principales sobre `HouseholdState` se definen mediante los siguientes contratos de servicio:

### **TaskService**
* `toggleTask(taskId)` — Cambia estado entre `pending` y `done` actualizando puntos y actividad.
* `saveTask(taskData, editingTaskId?)` — Crea o actualiza una tarea validada.
* `reassignTask(taskId, newMemberId)` — Cambia el responsable de la tarea.
* `deleteTask(taskId)` — Elimina una tarea.
* `fairAssign()` — Ejecuta el algoritmo de reparto equitativo sobre tareas pendientes.
* `rotateWeekly()` — Rota tareas con `autoRotate === true` y reinicia su estado.

### **ShoppingService**
* `addShoppingItem(item)` — Añade un producto atribuido al perfil activo.
* `toggleShoppingBought(itemId)` — Marca/desmarca comprado y ajusta `+10` / `-10` puntos.
* `deleteShoppingItem(itemId)` — Elimina un producto.
* `clearBought()` — Limpia los productos ya comprados.
* `convertBoughtToBill()` — Convierte el carrito comprado en una `BillReminder` pagada.

### **BillService**
* `saveBill(billData)` — Crea un recordatorio de factura o recibo.
* `toggleBillPaid(billId)` — Marca pagada (`+5` pts) o reabre como pendiente.
* `deleteBill(billId)` — Elimina una factura.
* `computeSettlements(bills, members)` — Calcula las transferencias netas entre convivientes.

### **PointsService**
* `redeemReward(reward)` — Canjea puntos del perfil activo si el saldo es suficiente.
* `addReward(reward)` — Añade una recompensa personalizada al catálogo.

### **HouseholdService**
* `setActiveMember(memberId)` — Cambia el perfil activo en el dispositivo.
* `addMember(name, roleLabel)` — Añade un nuevo conviviente.
* `removeMember(memberId)` — Elimina conviviente (si `members.length > 2`) y reasigna registros.
* `updateSettings(settings)` — Actualiza nombre, modo y objetivo semanal.
* `resetDemo()` — Restaura `createInitialHouseholdState()`.

---

# **11. Criterios de aceptación**

## **AC-001: Completar tarea y sumar puntos**
* **GIVEN** una tarea pendiente con valor de `15` puntos asignada a Sofía.
* **WHEN** el usuario marca la tarea como completada.
* **THEN** la tarea pasa a `done`, los puntos totales y semanales de Sofía aumentan en `15`, su contador de tareas sube en `1` y aparece una entrada en el historial de actividad.

## **AC-002: Reparto equitativo automático**
* **GIVEN** varios convivientes con diferente carga de `weeklyPoints` y múltiples tareas pendientes de distinta duración.
* **WHEN** el usuario ejecuta «Reparto equitativo automático».
* **THEN** las tareas pendientes se reasignan priorizando las más largas hacia quienes acumulan menos puntos/carga.

## **AC-003: Rotación semanal de limpieza**
* **GIVEN** tareas marcadas como `autoRotate: true` y tareas con `autoRotate: false`.
* **WHEN** el usuario pulsa «Rotar turnos semanales» en el calendario.
* **THEN** las tareas rotativas cambian al siguiente conviviente en orden circular y pasan a `pending`, mientras las no rotativas conservan su responsable.

## **AC-004: Añadir y comprar producto de la lista**
* **GIVEN** un perfil activo seleccionado (p. ej. Mateo) y un producto pendiente en la lista de la compra.
* **WHEN** el usuario marca el producto como comprado.
* **THEN** el producto pasa a la columna «Comprados» atribuido a Mateo y Mateo recibe `+10` puntos.

## **AC-005: Conversión de compra a factura compartida**
* **GIVEN** uno o más productos marcados como comprados con un total estimado mayor que `0 €`.
* **WHEN** el usuario pulsa «Registrar ticket en Facturas».
* **THEN** se crea una factura pagada en categoría `Compra` con `splitEqually: true` por el importe total, se vacía la lista de comprados y la aplicación navega a `Facturas y recibos`.

## **AC-006: Alerta de vencimiento y ajuste de cuentas**
* **GIVEN** una factura pendiente vencida y al menos dos facturas compartidas pagadas por convivientes distintos.
* **WHEN** el usuario accede a `Facturas y recibos`.
* **THEN** la factura vencida muestra aviso textual y visual en rojo con los días de retraso, y el panel de ajuste calcula quién debe transferir a quién y el importe exacto.

## **AC-007: Canje de recompensa sin alterar ranking semanal**
* **GIVEN** Sofía tiene `185` puntos acumulados y `75` puntos semanales, y existe una recompensa de `50` puntos.
* **WHEN** Sofía canjea la recompensa.
* **THEN** su saldo acumulado baja a `135` puntos, sus puntos semanales permanecen en `75` y se registra el canje en el historial.

## **AC-008: Protección al eliminar conviviente**
* **GIVEN** un hogar con 2 convivientes.
* **WHEN** el usuario observa la lista de convivientes.
* **THEN** no se muestra ni permite la acción de eliminar conviviente (`INV: mínimo 2 convivientes`).

## **AC-009: Reasignación al eliminar conviviente**
* **GIVEN** un hogar con 4 convivientes donde Lucas tiene tareas pendientes asignadas.
* **WHEN** el usuario elimina a Lucas.
* **THEN** Lucas desaparece de la lista y todas sus tareas y facturas quedan reasignadas automáticamente al primer conviviente restante.

## **AC-010: Persistencia en la nube**
* **GIVEN** un usuario autenticado con Google/Gmail, Apple o correo verificado que realiza cambios en tareas, compras, facturas o configuración.
* **WHEN** el usuario recarga el navegador o inicia sesión desde otro dispositivo con el mismo hogar.
* **THEN** todos los datos sincronizados en Cloud Firestore permanecen disponibles.

## **AC-011: Inicio de sesión con Google / Gmail**
* **GIVEN** una sesión no iniciada en Click&Clean.
* **WHEN** el usuario pulsa «Continuar con Google / Gmail» y autoriza su cuenta en el popup.
* **THEN** accede automáticamente al panel del hogar y sus datos quedan vinculados y sincronizados en Firestore.

## **AC-012: Acceso con Apple o correo no verificado**
* **GIVEN** un usuario que intenta entrar con Apple o crea cuenta con correo/contraseña.
* **WHEN** Apple aún no está habilitado en Firebase Console o el correo electrónico aún no ha sido verificado.
* **THEN** la aplicación muestra un aviso claro sin errores opacos y, para correos sin verificar, retiene el acceso en la pantalla de verificación hasta confirmar el enlace.

## **AC-013: Unión de un segundo conviviente al hogar compartido**
* **GIVEN** un conviviente autenticado con su propia cuenta que recibe el `ID del hogar` y el `Código de invitación` de otro miembro.
* **WHEN** introduce ambos datos en `Convivientes → ¿Te han invitado a otro hogar?` y pulsa «Unirme a ese hogar».
* **THEN** se registra su membresía en `access/{uid}` validando el código en `firestore.rules` y pasa a visualizar y editar en tiempo real las mismas tareas, compras y facturas.

---

# **12. Estrategia de testing**

## **12.1 Unit Testing (Objetivo fase de endurecimiento)**
Se probarán de forma aislada con Vitest:
* Algoritmo de reparto equitativo (`fairAssign`).
* Algoritmo de rotación semanal (`rotateWeekly`).
* Algoritmo de simplificación de deudas (`computeSettlements`).
* Formateadores de euros, fechas y días restantes (`src/utils/format.ts`).
* Validaciones de puntos no negativos e invariantes de convivientes.

## **12.2 Integration Testing**
Se probarán con React Testing Library:
* Flujo completo de `TaskModal` y `BillModal`.
* Conversión de carrito de compra a factura.
* Canje de recompensas y actualización del historial.
* Carga y recuperación segura ante JSON corrupto en `localStorage`.

## **12.3 End-to-End Testing**
Recorridos críticos verificables con Playwright:
1. Cambiar perfil activo desde la barra lateral.
2. Crear una tarea, completarla y verificar incremento en el ranking.
3. Aplicar reparto equitativo automático.
4. Rotar turnos semanales en el calendario.
5. Añadir producto urgente a la compra, marcarlo comprado y convertir el ticket en factura.
6. Marcar una factura como pagada y comprobar el ajuste de cuentas.
7. Recargar la página y comprobar persistencia.

## **12.4 Verificación mínima actual en cada iteración**
Mientras no exista suite automatizada completa instalada, toda iteración MUST superar antes de cerrarse:
* Compilación de producción (`npm run build` / `compile_applet`) sin errores.
* Comprobación estricta de tipos (`tsc --noEmit` / `lint_applet`) sin errores.
* Verificación manual/funcional de cada `AC-XXX` afectado.

---

# **13. Plan de implementación**

## **Fase 1 — Baseline MVP (`v1.0.0` — Completada)**
* Configuración inicial React 19 + TypeScript + Vite + Tailwind CSS v4.
* Definición de modelo de datos (`src/types.ts`) y semilla realista en español (`initialState.ts`).
* Implementación de las 7 vistas funcionales y modales (`Overview`, `Tasks`, `Calendar`, `Shopping`, `Bills`, `Points`, `Household`).
* Persistencia automática en `localStorage`.

## **Fase 2 — Gobernanza Spec-Driven (`v1.0.1` — Completada)**
* Redacción de `SPEC.MD` siguiendo la estructura estándar de especificación de producto y software.
* Activación del registro obligatorio de iteraciones.

## **Fase 3 — Extracción de dominio y Testing (`v1.1.0` — Planificada)**
* Extraer lógica de negocio pura de `src/App.tsx` a servicios en `src/core/services/`.
* Incorporar validación con `Zod` al deserializar `localStorage` o importar copias de seguridad.
* Añadir suite de tests unitarios e integración con Vitest.

## **Fase 4 — Exportación y Copias de Seguridad (`v1.2.0` — Planificada)**
* Exportación de resumen mensual de gastos y tareas en CSV/JSON.
* Copia de seguridad y restauración manual del estado del hogar.

## **Fase 5 — Multi-dispositivo Cloud (`v2.0.0` — Planificada)**
* Abstracción `StorageService` con adaptador remoto (Firestore o PostgreSQL + Auth).
* Invitación a miembros por enlace y sincronización en tiempo real.

---

# **14. Directrices para agentes de IA**

Todos los agentes de IA o desarrolladores que participen en la evolución de Click&Clean deberán cumplir estas reglas:

## **14.1 Antes de implementar**
1. Leer `SPEC.MD` completo.
2. Identificar los requisitos (`FR-XXX`), reglas de negocio (`BR-XXX`) y criterios de aceptación (`AC-XXX`) afectados.
3. Si el usuario pide una funcionalidad nueva o un cambio de comportamiento no cubierto, redactar primero la iteración en `SPEC.MD` antes de modificar código.
4. Informar de ambigüedades o conflictos entre reglas antes de asumir decisiones silenciosas.

## **14.2 Durante la implementación**
1. No inventar requisitos ni características fuera del alcance especificado.
2. Respetar los contratos de `src/types.ts` y las invariantes `BR-001` a `BR-010`.
3. No duplicar lógica de negocio en múltiples componentes.
4. No introducir dependencias innecesarias.
5. Mantener TypeScript estricto (`tsc --noEmit` limpio).
6. Mantener coherencia visual con la estética definida en la Sección 8.

## **14.3 Después de implementar**
1. Ejecutar compilación (`npm run build`) y verificación de tipos (`tsc --noEmit`).
2. Verificar cada criterio de aceptación (`AC-XXX`) impactado.
3. Actualizar la Sección 20 y la tabla de **Registro de Iteraciones** en `SPEC.MD` dejando constancia exacta de versión, fecha, requisitos y archivos modificados.

## **14.4 Gestión de cambios**
Ningún agente podrá modificar código sin reflejar el cambio en `SPEC.MD`. Todo cambio deberá incluir:
1. Identificador de iteración (`ITER-XXX`) y nueva versión semántica.
2. Requisitos `FR-XXX` / `BR-XXX` añadidos o modificados.
3. Criterios de aceptación `AC-XXX` actualizados.
4. Entrada en el Registro de Iteraciones.

---

# **15. Definition of Done**

Una funcionalidad o iteración se considerará terminada únicamente cuando:

* Existe especificación aprobada y actualizada en `SPEC.MD`.
* Se han implementado todos los requisitos `MUST` asociados.
* Se cumplen todos los criterios de aceptación `AC-XXX` definidos.
* `vite build` y `tsc --noEmit` finalizan sin errores.
* Se han validado los casos límite (saldos $\ge 0$, formularios vacíos, fallback de imágenes y almacenamiento).
* El cambio queda registrado en la tabla de **Registro de Iteraciones** de `SPEC.MD`.

---

# **16. Roadmap**

## **v1.0 — MVP Local-First (Actual)**
Reparto de tareas, calendario semanal con rotación, lista de compra compartida, recordatorios de facturas con ajuste de cuentas, sistema de puntos/recompensas y gestión de convivientes en `localStorage`.

## **v1.1 — Modularización, Validación y Testing**
Extracción de servicios de dominio puros, validación de esquemas con Zod, tema claro/oscuro opcional y batería de tests unitarios e integración.

## **v1.2 — Copias de Seguridad y Gastos Avanzados**
Exportación/importación JSON de respaldo, exportación CSV de gastos mensuales y reparto porcentual personalizado por factura.

## **v2.0 — Hogar Conectado Multi-dispositivo**
Autenticación real por conviviente, invitaciones al hogar, sincronización en tiempo real en la nube y recordatorios automáticos.

---

# **17. Riesgos y mitigaciones**

| Riesgo | Mitigación |
| :---- | :---- |
| Pérdida de datos al limpiar caché del navegador | Implementar exportación/copia de seguridad JSON en `v1.2` y cloud en `v2.0` |
| Confusión de quién pulsa acciones en un único navegador | Selector visible de perfil activo y mensajes toast indicando el nombre acreditado |
| Corrupción del JSON en `localStorage` | Try/catch con validación mínima estructural y fallback a `createInitialHouseholdState()` |
| Crecimiento excesivo de lógica dentro de `App.tsx` | Planificada extracción a servicios puros por dominio en `v1.1` |
| Cambios no documentados (*vibe coding*) | Regla obligatoria de actualizar `SPEC.MD` y el Registro de Iteraciones antes/con cada cambio |
| Desequilibrio percibido en el reparto de tareas | Algoritmo determinista basado en minutos estimados y puntos semanales visibles |

---

# **18. Supuestos y restricciones**

1. El MVP está orientado al uso en un dispositivo compartido o demostración funcional sin servidor backend propio.
2. La persistencia actual depende del navegador y origen donde se abra la aplicación.
3. La moneda por defecto es el Euro (`€`) con formato regional español (`es-ES`).
4. Las recompensas domésticas representan acuerdos internos del hogar sin transacciones monetarias reales.
5. La sincronización en tiempo real entre distintos teléfonos queda pospuesta a `v2.0`.

---

# **19. Criterio de éxito del proyecto**

El MVP se considera satisfactorio cuando un hogar puede:

1. Abrir la aplicación y ver al instante quién debe hacer cada tarea hoy.
2. Reasignar o equilibrar automáticamente las tareas semanales sin discusiones.
3. Rotar los turnos de limpieza de la semana siguiente con un solo clic.
4. Añadir productos a la compra compartida y pasar el ticket comprado a Facturas.
5. Controlar facturas vencidas o próximas a vencer y saber exactamente quién debe dinero a quién.
6. Acumular puntos por colaborar y canjear recompensas reales en casa.
7. Cerrar y volver a abrir el navegador manteniendo todos sus datos intactos.

---

# **20. Estado de la especificación y Registro de Iteraciones**

**Documento:** `SPEC.MD`  
**Versión actual:** `1.1.0`  
**Estado:** Iteración 002 sincronizada con autenticación Firebase (Google/Gmail, Apple, Email) y Cloud Firestore.  
**Metodología:** Spec-Driven Development.  
**Fuente de verdad:** Este documento.  
**Regla principal:** Ninguna funcionalidad se considerará implementada hasta que su comportamiento esté definido en `SPEC.MD`, implementado en código y verificado.

## **Registro de Iteraciones**

| Iteración | Versión | Fecha | Descripción del cambio | Requisitos / Secciones | Archivos afectados |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ITER-000** | `1.0.0` | 2026-11-25 | Implementación inicial del MVP **Click&Clean**: Resumen, Reparto de tareas equitativo, Calendario con rotación semanal, Lista de compra compartida, Facturas con ajuste de deudas, Sistema de puntos/recompensas y Convivientes con `localStorage`. | `FR-001` a `FR-047`, `BR-001` a `BR-010` | `index.html`, `metadata.json`, `src/index.css`, `src/types.ts`, `src/data/initialState.ts`, `src/utils/format.ts`, `src/App.tsx`, `src/components/*` |
| **ITER-001** | `1.0.1` | 2026-12-02 | Estructuración completa de `SPEC.MD` siguiendo la plantilla estándar SDD de 20 secciones (visión, decisiones tecnológicas, requisitos `FR`/`NFR` con `MUST`/`SHOULD`, modelo de datos, reglas de negocio, contratos, criterios `GIVEN/WHEN/THEN`, testing, directrices para agentes, DoD, roadmap y registro de iteraciones). | Secciones `1` a `20` | `SPEC.MD` |
| **ITER-002** | `1.1.0` | 2026-12-09 | Incorporación de inicio de sesión real con **Google / Gmail**, **Apple** y **Correo electrónico** mediante Firebase Authentication, puerta de verificación de correo, sincronización multiusuario en tiempo real con **Cloud Firestore**, código de invitación por hogar y reglas de seguridad endurecidas (`firestore.rules` + `firebase-blueprint.json`). | `FR-048` a `FR-054`, `AC-010` a `AC-013`, Secciones `2`, `3`, `9`, `20` | `SPEC.MD`, `firebase-blueprint.json`, `firestore.rules`, `security_spec.md`, `eslint.config.js`, `src/firebase.ts`, `src/services/householdFirestore.ts`, `src/components/AuthScreen.tsx`, `src/components/ErrorBoundary.tsx`, `src/components/HouseholdView.tsx`, `src/main.tsx`, `src/App.tsx`, `src/types.ts` |

---

END OF SPECIFICATION
