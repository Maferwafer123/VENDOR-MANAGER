# Vendor Manager Mockup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar en el link de Vercel una maqueta navegable de Vendor Manager con datos ficticios.

**Architecture:** Sitio estático sin paso de compilación. Las reglas viven en `js/logic.js` (funciones puras, con pruebas) y cada pantalla en su archivo dentro de `js/views/`. Los datos viven en memoria y se reinician al recargar.

**Tech Stack:** HTML, CSS, JavaScript (módulos ES), `node --test`, Vercel.

**Spec:** `docs/superpowers/specs/2026-12-08-vendor-manager-design.md` (etapa 1)

## Global Constraints

- Interfaz en inglés.
- Solo datos ficticios.
- No envía correos ni usa IA. Toda acción simulada lo dice: `Demo only: no email was sent.`
- Banner fijo: `Demo with fictional data`.
- Urgencias: `Low`, `Medium`, `Critical`.
- Estados: `Pending vendor response`, `Pending vendor manager review`, `Pending requester review`, `Resolved`.
- Sin dependencias externas.

## Review Focus

- El último día del período cuenta completo (un ticket resuelto ese día aparece).
- Texto con `<` o `&` escrito por el usuario se muestra como texto, no como HTML.
- Una pregunta vacía no responde ni ofrece escalar.
- Un proveedor sin tickets muestra `—`, nunca `NaN`.
- Un rango personalizado con las fechas al revés se ordena solo.

## Estructura

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Estructura, banner y navegación |
| `css/styles.css` | Estilos, legibles en celular |
| `js/data.js` | `vendors`, `tickets`, `knowledge` ficticios |
| `js/logic.js` | Reglas puras |
| `js/app.js` | Navegación entre pantallas y `esc()` |
| `js/views/vendors.js`, `ask.js`, `cases.js`, `meeting.js` | Una pantalla cada una |
| `tests/logic.test.js` | Pruebas de las reglas |
| `package.json` | `{"type": "module", "scripts": {"test": "node --test"}}` |
| `.vercelignore` | `docs`, `tests` (no se publican) |

---

### Task 1: Conectar la carpeta con GitHub

Requiere a la persona usuaria: iniciar sesión en GitHub (GitHub Desktop o `gh`) y dar su correo `noreply` de GitHub. Las credenciales las ingresa solo ella.

- [ ] Configurar `user.name` y `user.email` solo en este repositorio.
- [ ] `git remote add origin https://github.com/Maferwafer123/vendormanager.git` y `git fetch origin`.
- [ ] `git reset origin/main` (conserva los archivos locales).
- [ ] Verificar: `git status -sb` muestra `main` sobre `origin/main`; revisar `git diff --stat` antes de guardar. Si en GitHub queda la carpeta `VENDOR MANAGER/`, se quita en el commit.
- [ ] Commit `docs: add design and plan` con `docs/`, y `.vercelignore` con el contenido de la tabla.

### Task 2: Reglas

**Files:** Create `js/logic.js`, `tests/logic.test.js`, `package.json`

**Produces** (fechas como `'YYYY-MM-DD'`):
- Ticket: `{code, vendorId, title, type, urgency, status, requester, createdAt, waitingSince, resolvedAt|null, responseHours|null, points: [{text, state: 'answered'|'partial'|'pending'}]}`
- `periodRange(period: 'week'|'month'|'year'|'custom', today, custom?) -> {from, to}` (la semana empieza el lunes)
- `pendingTickets(tickets, {vendorId?, from, to}) -> Ticket[]`
- `resolvedTickets(tickets, {vendorId?, from, to}) -> Ticket[]`
- `daysWaiting(ticket, today) -> number`
- `vendorSummary(vendors, tickets, range, today) -> [{vendorId, name, pending, criticalPending, oldestWaitingDays|null, avgResponseHours|null, resolved}]`
- `findAnswer(question, knowledge) -> {answer, evidenceLabel, evidenceUrl, vendorId, keywords} | null`
- `toPoints(text) -> string[]` (separa por líneas y signos `?`, `.`; descarta vacíos)
- `nextTicketCode(vendor, tickets) -> string` (`ACM-0001`)
- `validateMeetingRequest({topics, urgency, slots: [{date, time}], timezone, notByEmail}) -> string[]`

- [ ] **Step 1: Escribir las pruebas**

```js
const t = (o) => ({vendorId:'acm', urgency:'Low', status:'Pending vendor response',
  createdAt:'2026-11-01', waitingSince:'2026-11-08', resolvedAt:null, responseHours:null, ...o});
const week = {from:'2026-12-07', to:'2026-12-13'};

test('old pending tickets carry over', () =>
  assert.equal(pendingTickets([t({})], week).length, 1));
test('last day of period counts', () =>
  assert.equal(resolvedTickets([t({resolvedAt:'2026-12-13', status:'Resolved'})], week).length, 1));
test('reversed custom range is sorted', () =>
  assert.deepEqual(periodRange('custom','2026-12-08',{from:'2026-12-10',to:'2026-12-01'}),
    {from:'2026-12-01', to:'2026-12-10'}));
test('week starts on monday', () =>
  assert.deepEqual(periodRange('week','2026-12-08'), week));
test('vendor without tickets has nulls', () => {
  const [row] = vendorSummary([{id:'x',name:'X'}], [], week, '2026-12-08');
  assert.equal(row.oldestWaitingDays, null);
  assert.equal(row.avgResponseHours, null);
});
test('days waiting', () => assert.equal(daysWaiting(t({}), '2026-12-08'), 30));
const kb = [{keywords:['acme','expire'], answer:'a', evidenceLabel:'MSA', evidenceUrl:'#', vendorId:'acm'}];
test('answers only with all keywords', () => {
  assert.equal(findAnswer('When does Acme expire?', kb).answer, 'a');
  assert.equal(findAnswer('What does Acme charge?', kb), null);
  assert.equal(findAnswer('   ', kb), null);
});
test('splits into points', () =>
  assert.deepEqual(toPoints('Is it down? Since when?'), ['Is it down?', 'Since when?']));
test('next code', () =>
  assert.equal(nextTicketCode({id:'acm',prefix:'ACM'}, [t({code:'ACM-0042'})]), 'ACM-0043'));
const ok = {topics:'Review outage', urgency:'Low', timezone:'America/Lima', notByEmail:true,
  slots:[{date:'2026-12-14',time:'10:00'},{date:'2026-12-15',time:'10:00'},{date:'2026-12-16',time:'10:00'}]};
test('valid meeting request', () => assert.deepEqual(validateMeetingRequest(ok), []));
test('needs three different days', () =>
  assert.equal(validateMeetingRequest({...ok, slots: ok.slots.map(s => ({...s, date:'2026-12-14'}))}).length, 1));
test('needs topics', () => assert.equal(validateMeetingRequest({...ok, topics:'  '}).length, 1));
```

- [ ] **Step 2:** `npm test` → FAIL (no existe `js/logic.js`).
- [ ] **Step 3:** Implementar las funciones. Un ticket está pendiente si `createdAt <= to` y (`resolvedAt` es nulo o `> to`). Se aceptan de 3 a 5 horarios.
- [ ] **Step 4:** `npm test` → todo PASS.
- [ ] **Step 5:** Commit `feat: add vendor manager rules`.

### Task 3: Estructura, datos y ficha del proveedor

**Files:** Modify `index.html`; Create `css/styles.css`, `js/data.js`, `js/app.js`, `js/views/vendors.js`

**Produces:** cada vista exporta `render(container: HTMLElement, params?: object)`; `esc(text) -> string` y `go(view, params)` en `js/app.js`.

- [ ] Navegación: `Ask`, `Vendors`, `Cases`.
- [ ] Datos: 3 proveedores (Acme, Beta, Gamma), unos 10 tickets en los 4 estados, 6 respuestas con evidencia. Contactos con dominio `.example`.
- [ ] Ficha con los campos de la sección 5 del diseño, incluida la tabla `Product · Purpose · Linked clients` (`—` si no hay) y la ruta de escalamiento.
- [ ] Verificar en el navegador integrado: las 3 fichas abren, consola sin errores, legible a 375 px.
- [ ] Commit `feat: add vendor records`.

### Task 4: Preguntar y reportar

**Files:** Create `js/views/ask.js`

- [ ] Caja de pregunta y botón `Report an issue`.
- [ ] Con respuesta: texto y enlace a la evidencia (documento ficticio mostrado en la app).
- [ ] Sin respuesta: `We don't have accurate information on this.` con `Escalate` y `Request a meeting`.
- [ ] Escalar: proveedor, `For the vendor` / `About the vendor`, tipo, urgencia, vista en puntos numerados editable, `Approve and send`. Crea el ticket: para el proveedor en `Pending vendor response`, sobre el proveedor en `Pending vendor manager review`.
- [ ] `Report an issue` entra directo a ese formulario.
- [ ] Verificar: una pregunta vacía no hace nada; `<b>x</b>` se ve como texto.
- [ ] Commit `feat: add ask and report flows`.

### Task 5: Panel de casos

**Files:** Create `js/views/cases.js`

- [ ] Filtros `Vendor`, `Period` (This week, This month, This year, Custom), `View` (By vendor, By status).
- [ ] Tabla general con las columnas de `vendorSummary`; `Pending vendor response` resaltado en rojo.
- [ ] Clic en un número: tickets ordenados por días en espera, con `Requester` en los pendientes de su revisión.
- [ ] Detalle del ticket: código, puntos con su estado y estado actual.
- [ ] Verificar: un ticket pendiente antiguo sigue visible en `This week`; Gamma muestra `—`.
- [ ] Commit `feat: add case dashboard`.

### Task 6: Pedir reunión

**Files:** Create `js/views/meeting.js`

- [ ] Se llega desde una pregunta sin respuesta. Campos: casilla `This can't be resolved by email`, temas, urgencia, 3 a 5 horarios y zona horaria (precargada con la del navegador).
- [ ] Errores de `validateMeetingRequest` junto al formulario. Al enviar: confirmación con el aviso de demo, sin vista previa del correo.
- [ ] Verificar: 3 horarios el mismo día no se aceptan.
- [ ] Commit `feat: add meeting request`.

### Task 7: Publicar

- [ ] `npm test` → todo PASS; recorrer las 4 pantallas en el navegador integrado.
- [ ] Confirmar con la persona usuaria antes de `git push origin main`, porque actualiza el link público.
- [ ] Verificar el link de Vercel: carga la maqueta y `/docs/...` responde 404.
