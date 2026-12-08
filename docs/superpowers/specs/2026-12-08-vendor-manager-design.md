# Vendor Manager: documento de diseño

**Fecha:** 8 de diciembre de 2026 · **Estado:** segunda versión (tras la validación), para tu aprobación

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

Cada empresa tiene su espacio aislado. Todas las personas entran con su cuenta de la empresa **(propuesta: sin cuenta no se ve nada, para que nadie de fuera vea los datos)**. Hay recuperación de contraseña y verificación en dos pasos.

| Rol | Puede |
|---|---|
| Requester (por defecto) | Ver todo, preguntar, reportar, agendar reuniones, comentar, calificar y responder encuestas. No edita proveedores |
| Vendor manager (inicia sesión como tal) | Todo lo anterior, más crear, editar y archivar proveedores, aprobar respuestas y configurar recordatorios y encuestas, e invitar y quitar personas |

La app muestra el selector **View as**. El rol Supervisor queda para más adelante **(propuesta)**.

## 5. Ficha del proveedor

- **Contactos, tantos como haga falta:** nombre, cargo, correo, teléfono, nivel de escalamiento, qué urgencias recibe y si puede participar en reuniones.
- Los niveles de escalamiento se definen al registrar el proveedor y se pueden editar.
- Varios productos y subproductos, con versión, **Purpose** (obligatorio), **Linked clients** (opcional) y por qué se eligió.
- Tarifas: forma de cobro y monto.
- **Documentos recibidos y entregados, por categoría:** Contracts, NDA, Security and compliance, Technical integration, Reports and guides, Other. Se puede subir un archivo o pegar un enlace. La IA los categoriza según su contenido y el vendor manager puede corregir. Todos los ven.
- Fechas de renovación, plazos de aviso, SLA pactados y rotación de keys.
- Correos con el proveedor, que se pueden leer y responder desde la app.
- **Editar** la ficha en cualquier momento (vendor manager).
- **Archivar** en lugar de borrar. Un filtro muestra u oculta los archivados, que se ven en gris y opacos.

## 6. Onboarding

Pasos **(los que propuse y confirmaste)**: NDA → documentos y seguridad → contrato → integración y pruebas → Go Live. Cada paso tiene responsable, fecha, estado y sus documentos. Todos pueden ver el avance. Las reuniones y pendientes del Go Live se registran dentro del paso.

## 7. Preguntar y reportar

Pantalla simple con una caja de pregunta y un botón **Report an issue**.

**Pregunta**
1. Si hay evidencia, responde y enlaza el documento o correo.
2. Si no la hay, dice que no tiene información precisa y ofrece escalar.
3. La persona indica si es una pregunta **para** el proveedor (va al proveedor) o **sobre** el proveedor (va al vendor manager).

**Reporte de problema:** va directo a escalamiento, sin buscar respuesta primero.

En ambos casos se elige tipo (lista editable) y urgencia: Low, Medium o Critical. La IA reescribe el mensaje en puntos numerados, pregunta si algo no está claro y **quien pregunta aprueba**. Entonces se envía.

## 8. Tickets

Cada ticket tiene un código, que va en el asunto del correo.

```
Pending vendor response → Pending vendor manager review → Pending requester review → Resolved
```

- **Internal note:** la escribe cualquiera de la empresa y nunca sale al proveedor.
- **Reply to vendor:** el vendor manager aprueba toda respuesta posterior, incluidas las nuevas dudas de quien preguntó.
- Un acuse de recibo automático no cuenta como respuesta.
- Cada punto lo marcan como respondido, parcial o pendiente **solo quien preguntó o el vendor manager**.
- Para cerrar, quien preguntó confirma que está conforme.
- **Follow-up frequency por ticket:** cada cuánto se recuerda a quien deba responder. La fija el vendor manager; por defecto, cada 2 días, y cada 2 horas al proveedor en críticos **(propuesta)**.
- Si quien preguntó sigue sin responder, el vendor manager puede cerrar dejando el motivo **(propuesta)**.
- **Calificación al resolver:** quien preguntó da de 1 a 5 estrellas y un comentario opcional. Sirve para dar feedback al proveedor. El vendor manager decide cuándo compartirlo, sin nombres **(propuesta)**.
- Si varias personas reportan la misma caída, se juntan en un ticket **(propuesta)**.
- **Destinatarios:** según las urgencias definidas en cada contacto. El vendor manager siempre va en copia.

### Cumplimiento de respuesta

Si el contrato promete un SLA, se mide contra él. Si no promete nada, se usa esta escala en días calendario **(los cortes de 5 y 10 días son propuesta)**:

| Primera respuesta real | Nivel |
|---|---|
| Hasta 3 días | Good |
| Más de 3 y hasta 5 días | Watch |
| Más de 5 y hasta 10 días | Low |
| Más de 10 días | Critical |

## 9. Panel de tickets

- Vista general de todos los proveedores: pendientes, críticos, el más antiguo, tiempo medio de respuesta y resueltos.
- Vista por proveedor y vista por estado.
- Filtros por proveedor y por período libre.
- Los pendientes **se arrastran** siempre, sin importar el período.
- Al hacer clic en un número se ven los tickets, los días en espera y, si aplica, quién debe responder.
- Incidentes por proveedor y por tipo, y cada cuánto se rotan las keys.
- Cuando el proveedor responde, a quien preguntó le basta el correo; no se avisa además por Slack.

## 10. Reuniones

**Pedida por un usuario:** primero se comprueba que no haya respuesta. El usuario decide si no se puede resolver por correo. Completa temas, urgencia, de 3 a 5 horarios en 3 días distintos (según el calendario del vendor manager) y su zona horaria. Se envía sin vista previa ni aprobación. El proveedor elige y se crea la invitación; si ninguno le sirve, se coordina por el mismo hilo.

**Creada por el vendor manager:** la app sugiere temas (tickets pendientes, incidentes repetidos, renovación, acuerdos sin cumplir).

**Después:** el vendor manager pega el enlace de la transcripción. La app actualiza lo que sabe y saca acuerdos con responsable y fecha, que el vendor manager revisa **(propuesta)**. Seguimiento semanal, o cada 3 días o menos si es urgente.

El vendor manager recibe un aviso por cada proveedor sin reunión en el mes.

A cada reunión se pueden sumar los contactos del proveedor marcados para participar.

### Calendario en Home

Vista mensual que se mueve mes por mes, junto a la lista de lo que viene en 60 días. Muestra reuniones agendadas, fechas de aviso y renovación, rotación de keys y acuerdos por vencer, con filtro por tipo. Al hacer clic en un evento se ve el detalle y el botón **Notify someone**: se escribe el nombre o correo de otra persona y queda incluida en ese recordatorio. Desde un día se puede crear una reunión.

## 11. Base de conocimiento

Se alimenta de documentos, correos y transcripciones. Cada dato enlaza a su origen y fecha. Lo de un ticket abierto aparece como no confirmado. Si algo nuevo contradice lo anterior, se marca y se avisa **(propuesta)**.

## 12. Renovaciones, alertas y reportes

- Avisos de renovación un mes y una semana antes de la **fecha límite para avisar** **(propuesta: contar desde esa fecha y no desde el vencimiento)**.
- Cada aviso resume cumplimiento de respuesta, incidentes críticos, estrellas y comentarios, resultado de la encuesta, reuniones, acuerdos incumplidos y costo.
- Todo recordatorio se puede enviar además a otras personas.
- Avisos de rotación de keys, fechas clave e incumplimientos de SLA.
- Reportes semanal y mensual por proveedor.
- Al dejar un proveedor: para qué se usaba, plazos de aviso y pendientes.

### Vendor feedback (encuesta)

- Cada 6 meses, por proveedor, enviada desde el sistema a los correos que indique el vendor manager.
- Se responde dentro de la app, con acceso de requester.
- El vendor manager puede editar las preguntas. Cinco iniciales **(propuesta, en inglés)**:
  1. How has your experience with this vendor been? (1 to 5)
  2. How well do they solve problems? (1 to 5)
  3. How fast and clear is their communication? (1 to 5)
  4. How much would your work be affected if they stopped working? (1 to 5)
  5. Should we keep using them? (Yes / No, and why)
- El resultado ayuda a clasificar al proveedor como **crítico o no crítico**.

## 13. Formas de construirlo

| Opción | A favor | En contra |
|---|---|---|
| Softr (sin código) | Rápido de armar | No entrega código instalable |
| **Código + GitHub + Vercel (elegida)** | Control, sirve para compartir y para aprender | Más pasos y mantenimiento |

Para compartirlo: primero una **demo pública con datos ficticios**, luego **código instalable** por cada empresa y, solo si hay demanda, un servicio tuyo.

**Gmail:** cada usuario autoriza la conexión y la app trae solo los hilos de dominios y contactos de proveedores. El permiso técnico abarca toda la bandeja, así que hay que decirlo claramente. Una empresa que instale su copia puede configurarla como app interna de Google Workspace; un servicio abierto a muchas empresas necesita la verificación de Google.

## 14. Etapas

**La maqueta se amplía por partes, y revisas cada una antes de seguir:**

1. **Vendors:** View as e inicio de sesión simulado, contactos y niveles, varios productos, editar, archivar y documentos por categoría. Barra superior curva y más presencia del logo.
2. **Tickets:** historial, notas internas, respuestas con aprobación, puntos, frecuencia de seguimiento y estrellas.
3. **Calendario y reuniones:** calendario mensual en Home, avisar a otras personas, agenda sugerida, transcripción y acuerdos.
4. **Onboarding.**
5. **Renovación, reportes y encuesta.**

**Después, el producto real:** usuarios y base de datos; Gmail y seguimientos; IA y base de conocimiento; Google Calendar; guía de instalación.

### Límites de la maqueta
- El inicio de sesión es simulado y **no protege nada**: por eso solo lleva datos ficticios.
- No envía correos ni encuestas y no usa IA: la categoría de un documento se elige a mano.
- Lo que registres se guarda solo en tu navegador, con un botón para reiniciar los datos de ejemplo **(propuesta)**.

### Camino elegido
Ampliar la maqueta primero, en lugar de conectar ya una base de datos: cambiar pantallas ahora cuesta mucho menos que hacerlo con datos reales **(propuesta)**.

## 15. Queda para quien construya

Tecnología de base de datos, inicio de sesión, IA y envío de avisos; diseño visual; detalle del onboarding y de los reportes.
