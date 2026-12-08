# Vendor Manager: documento de diseño

**Fecha:** 8 de diciembre de 2026 · **Estado:** borrador para tu revisión

Lo marcado como **(propuesta)** lo sugerí yo y puedes cambiarlo. El resto recoge lo que decidiste.

## 1. Para qué existe

Quien gestiona proveedores tiene la información repartida, persigue respuestas a mano y llega a las reuniones sin saber qué tratar. Vendor Manager junta todo, da seguimiento y usa lo que pasa en la operación para decidir renovaciones.

Es un producto propio, basado en tu experiencia, y también un ejercicio para aprender a publicar con GitHub y Vercel.

## 2. Qué buscamos y qué no

**Objetivos**
- Una sola ficha por proveedor, con toda su información y documentos.
- Respuestas inmediatas para cualquier persona de la empresa, siempre con evidencia.
- Que ninguna consulta, incidente, acuerdo o renovación se pierda.
- Métricas de cómo responde y cumple cada proveedor.

**Fuera de alcance**
- Elegir proveedores mediante licitaciones y comparar propuestas.
- Pagar facturas o mover dinero.
- Correo distinto de Gmail **(propuesta para la primera versión)**.

**Sería un fracaso si**
- La app responde algo sin evidencia o adivina.
- Una empresa ve datos de otra.
- Sale al proveedor una respuesta que nadie aprobó.
- Un pendiente desaparece de la vista.

## 3. Reglas generales

- Interfaz y correos en **inglés**.
- El vendor manager va **en copia en todos los correos**.
- Lo único automático hacia el proveedor son los **recordatorios**.
- Durante el desarrollo y en la demo se usan **solo datos ficticios**.
- No se guardan contraseñas ni keys; solo cuándo se rotaron y cuándo toca otra vez **(propuesta)**.

## 4. Usuarios y accesos

Cada empresa tiene su espacio aislado. El administrador invita a las personas. Hay recuperación de contraseña y verificación en dos pasos.

| Rol **(propuesta)** | Puede |
|---|---|
| Admin | Invitar y quitar personas, conectar integraciones |
| Vendor manager | Gestionar todo y aprobar respuestas |
| Supervisor | Ver todo y las métricas, sin enviar |
| Requester | Preguntar, reportar, pedir reuniones y seguir sus casos |

Todos los usuarios de una empresa pueden ver sus contratos y tarifas.

## 5. Ficha del proveedor

- Contactos y **ruta de escalamiento**: contacto principal, segundo nivel, KAM, jefe del KAM y soporte.
- Productos y subproductos, versión y **por qué se eligió** el proveedor.
- **Purpose:** para qué se usa cada producto. Siempre se completa.
- **Linked clients (opcional):** clientes vinculados a ese producto, si los hay. Una empresa que usa el proveedor solo para sí misma lo deja vacío.
- Tarifas: forma de cobro y monto.
- NDA, contrato marco, SOW, adendas, reportes SOC y demás documentos recibidos y entregados.
- Documentación técnica y guías para obtener reportes.
- Fechas de renovación, plazos de aviso, SLA pactados y fechas de rotación de keys.
- Correos con el proveedor, que se pueden leer y responder desde la app.

## 6. Onboarding

Seguimiento hasta la salida en vivo: documentos pedidos en ambos sentidos, firma, documentación técnica, accesos, reuniones y pendientes con responsable y fecha.

## 7. Preguntar y reportar

Pantalla simple con una caja de pregunta y un botón **Report an issue**.

**Pregunta**
1. Si hay evidencia, responde y enlaza el documento o correo.
2. Si no la hay, dice que no tiene información precisa y ofrece escalar.
3. La persona indica si es una pregunta **para** el proveedor (va al proveedor) o **sobre** el proveedor (va al vendor manager).

**Reporte de problema:** va directo a escalamiento, sin buscar respuesta primero.

En ambos casos se elige tipo (lista editable) y urgencia: Low, Medium o Critical. La IA reescribe el mensaje en puntos numerados, pregunta si algo no está claro y **quien pregunta aprueba**. Entonces se envía.

## 8. Casos (tickets)

Cada caso tiene un código, que va en el asunto del correo.

```
Pending vendor response → Pending vendor manager review → Pending requester review → Resolved
```

- El vendor manager aprueba toda respuesta posterior al proveedor, incluidas las nuevas dudas de quien preguntó.
- Un acuse de recibo automático no cuenta como respuesta.
- Cada punto queda como respondido, parcial o pendiente, y el seguimiento los trata uno por uno.
- Para cerrar, quien preguntó confirma que está conforme.
- Recordatorios a las 24, 48 y 72 horas, y siguen hasta tener respuesta. En casos críticos, cada 2 horas **(propuesta)**.
- Si varias personas reportan la misma caída, se juntan en un caso **(propuesta)**.

## 9. Panel de casos

- Vista general de todos los proveedores: pendientes, críticos, el más antiguo, tiempo medio de respuesta y resueltos.
- Vista por proveedor y vista por estado.
- Filtros por proveedor y por período libre.
- Los pendientes **se arrastran** siempre, sin importar el período.
- Al hacer clic en un número se ven los tickets, los días en espera y, si aplica, quién debe responder.
- Incidentes por proveedor y por tipo, y cada cuánto se rotan las keys.
- Cuando el proveedor responde, a quien preguntó le basta el correo; no se avisa además por Slack.

## 10. Reuniones

**Pedida por un usuario:** primero se comprueba que no haya respuesta. El usuario decide si no se puede resolver por correo. Completa temas, urgencia, de 3 a 5 horarios en 3 días distintos (según el calendario del vendor manager) y su zona horaria. Se envía sin vista previa ni aprobación. El proveedor elige y se crea la invitación; si ninguno le sirve, se coordina por el mismo hilo.

**Creada por el vendor manager:** la app sugiere temas (casos pendientes, incidentes repetidos, renovación, acuerdos sin cumplir).

**Después:** el vendor manager pega el enlace de la transcripción. La app actualiza lo que sabe y saca acuerdos con responsable y fecha, que el vendor manager revisa **(propuesta)**. Seguimiento semanal, o cada 3 días o menos si es urgente.

El vendor manager recibe un aviso por cada proveedor sin reunión en el mes.

## 11. Base de conocimiento

Se alimenta de documentos, correos y transcripciones. Cada dato enlaza a su origen y fecha. Lo de un caso abierto aparece como no confirmado. Si algo nuevo contradice lo anterior, se marca y se avisa **(propuesta)**.

## 12. Renovaciones, alertas y reportes

- Avisos de renovación un mes y una semana antes de la **fecha límite para avisar** **(propuesta: contar desde esa fecha y no desde el vencimiento)**.
- Cada aviso resume incidentes, SLA real, tiempos de respuesta y reuniones.
- Avisos por correo, a las personas que correspondan, de rotación de keys, fechas clave e incumplimientos de SLA.
- Reportes semanal y mensual por proveedor.
- Al dejar un proveedor: para qué se usaba, plazos de aviso y pendientes.

## 13. Formas de construirlo

| Opción | A favor | En contra |
|---|---|---|
| Softr (sin código) | Rápido de armar | No entrega código instalable |
| **Código + GitHub + Vercel (elegida)** | Control, sirve para compartir y para aprender | Más pasos y mantenimiento |

Para compartirlo: primero una **demo pública con datos ficticios**, luego **código instalable** por cada empresa y, solo si hay demanda, un servicio tuyo.

**Gmail:** cada usuario autoriza la conexión y la app trae solo los hilos de dominios y contactos de proveedores. El permiso técnico abarca toda la bandeja, así que hay que decirlo claramente. Una empresa que instale su copia puede configurarla como app interna de Google Workspace; un servicio abierto a muchas empresas necesita la verificación de Google.

## 14. Etapas

1. **Maqueta** navegable con datos ficticios.
2. Usuarios, fichas de proveedores y alertas de renovación.
3. Preguntar, reportar, casos, Gmail y seguimientos.
4. Base de conocimiento con evidencia.
5. Reuniones, métricas y reportes.
6. Guía de instalación.

La maqueta muestra: ficha de proveedor, preguntar y reportar, panel de casos y solicitud de reunión. No envía correos ni usa IA.

## 15. Queda para quien construya

Tecnología de base de datos, inicio de sesión, IA y envío de avisos; diseño visual; detalle del onboarding y de los reportes.
