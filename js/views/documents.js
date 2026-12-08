import { esc, icon, dropdown, segmented, wireControls } from '../ui.js';
import { isManager, save } from '../store.js';
import { safeUrl } from '../logic.js';

export const CATEGORIES = ['Contracts', 'NDA', 'Security and compliance', 'Technical integration', 'Reports and guides', 'Other'];
const pairs = CATEGORIES.map((c) => [c, c]);
let filter = '';

const item = (d, i) => {
  const url = safeUrl(d.link);
  return `<li>${icon('doc')}<span class="grow">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(d.name)}</a>` : `<span>${esc(d.name)}</span>`}
    <span class="muted">${d.direction === 'sent' ? 'Sent by us' : 'Received'}</span></span>
    ${isManager() ? `<span class="doc-tools"><select data-move="${i}" aria-label="Category of ${esc(d.name)}">${CATEGORIES.map((c) => `<option ${c === d.category ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <button type="button" data-remove="${i}">Remove</button></span>` : ''}</li>`;
};

export function documentsTab(vendor) {
  const present = CATEGORIES.filter((c) => vendor.documents.some((d) => d.category === c));
  const active = present.includes(filter) ? filter : '';
  return `<div class="filters" role="group" aria-label="Category">
      ${[['', 'All'], ...present.map((c) => [c, c])].map(([value, label]) => `<button type="button" data-filter="${value}" aria-pressed="${value === active}">${label}</button>`).join('')}</div>
    ${present.filter((c) => !active || c === active).map((c) => `<section class="panel"><h2>${c}</h2><ul class="files">${
      vendor.documents.map((d, i) => (d.category === c ? item(d, i) : '')).join('')}</ul></section>`).join('')
      || '<section class="panel"><p class="empty">No documents yet.</p></section>'}
    ${isManager() ? `<form class="panel add-doc"><h2>Add a document</h2>
      <div class="grid-form"><label>File<input type="file" id="file"></label><label>or paste a link<input type="url" id="link" placeholder="https://"></label>
        <label class="wide">Document name <span class="optional">(optional if you chose a file)</span><input id="docName"></label></div>
      <div class="fields">${dropdown('category', 'Category', pairs, '', 'Choose a category')}${segmented('direction', 'Direction', [['received', 'Received'], ['sent', 'Sent by us']], 'received')}</div>
      <div id="doc-error" aria-live="polite"></div><p><button class="primary">Add document</button></p>
      <p class="muted">Demo: the file itself is not uploaded, only its name. In the real product AI will suggest the category.</p></form>` : ''}`;
}

export function wireDocuments(root, vendor, redraw) {
  const done = () => { save(); redraw(); };
  root.querySelectorAll('[data-filter]').forEach((b) => { b.onclick = () => { filter = b.dataset.filter; redraw(); }; });
  root.querySelectorAll('[data-move]').forEach((el) => { el.onchange = () => { vendor.documents[el.dataset.move].category = el.value; done(); }; });
  root.querySelectorAll('[data-remove]').forEach((b) => {
    b.onclick = () => {
      if (!window.confirm(`Remove "${vendor.documents[b.dataset.remove].name}" from this vendor?`)) return;
      vendor.documents.splice(b.dataset.remove, 1);
      done();
    };
  });
  const form = root.querySelector('.add-doc');
  if (!form) return;
  wireControls(form);
  form.noValidate = true;
  form.onsubmit = (e) => {
    e.preventDefault();
    const value = (id) => form.querySelector(`#${id}`).value.trim();
    const file = form.querySelector('#file').files[0];
    const link = value('link');
    const name = value('docName') || file?.name || safeUrl(link);
    const category = value('category');
    const errors = [!name && 'Choose a file or paste a link.', link && !safeUrl(link) && 'The link must start with https://.', !category && 'Choose a category.'].filter(Boolean);
    if (errors.length) { form.querySelector('#doc-error').innerHTML = `<p class="errors">${errors.join(' ')}</p>`; return; }
    vendor.documents.push({ name, category, direction: value('direction'), link: safeUrl(link) });
    filter = '';
    done();
  };
}
