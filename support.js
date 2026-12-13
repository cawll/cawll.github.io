const UNIT_PRICE = 18;
const COLOURS = ['Grey', 'White'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Other'];

export function normalisePreferences(rows) {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 10) throw new Error('Choose between 1 and 10 T-shirt combinations.');
  const combined = new Map();
  for (const row of rows) {
    const quantity = Number(row.quantity);
    if (!COLOURS.includes(row.colour) || !SIZES.includes(row.size) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new Error('Check the colour, size and quantity for each T-shirt.');
    const key = `${row.colour}/${row.size}`;
    const previous = combined.get(key);
    combined.set(key, {colour: row.colour, size: row.size, quantity: quantity + (previous?.quantity || 0)});
  }
  return [...combined.values()];
}

export function csvCell(value) {
  let text = String(value ?? '');
  // Prevent a contact name or note from becoming a spreadsheet formula.
  if (/^[\s\uFEFF]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function reservationCsv(reservation) {
  const header = ['Reservation ID', 'Submitted at (UTC)', 'Email', 'Name', 'Colour', 'Size', 'Quantity', 'Previous unit price EUR', 'Previous batch subtotal EUR', 'Status', 'Notes'];
  const records = reservation.preferences.map(row => [reservation.id, reservation.createdAt, reservation.email, reservation.name, row.colour, row.size, row.quantity, UNIT_PRICE, row.quantity * UNIT_PRICE, 'Non-binding reservation - final price to confirm', reservation.notes]);
  return '\uFEFF' + [header, ...records].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function responseAccepted(response) {
  return (response?.success === true || response?.success === 'true') && !/activat|confirm your email|verify your email/i.test(response?.message || '');
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('reservation-form');
  if (form) {
    const options = document.getElementById('shirt-options');
    const template = options.querySelector('.shirt-choice').cloneNode(true);
    const addButton = document.getElementById('add-choice');
    const submitButton = form.querySelector('[type=submit]');
    const status = document.getElementById('form-status');
    const fallback = document.getElementById('email-reservation');
    let pending = false;
    let reservationId = '';
    let createdAt = '';
    addButton.hidden = false;

    function updateRows() {
      const rows = [...options.children];
      rows.forEach((row, i) => {
        row.querySelector('.row-number').textContent = i + 1;
        const remove = row.querySelector('.remove-choice');
        remove.hidden = rows.length === 1;
        remove.setAttribute('aria-label', `Remove T-shirt preference ${i + 1}`);
      });
      addButton.disabled = rows.length >= 10;
    }

    addButton.addEventListener('click', () => {
      if (options.children.length >= 10 || pending) return;
      const row = template.cloneNode(true);
      options.appendChild(row);
      updateRows();
      row.querySelector('select').focus();
    });
    options.addEventListener('click', event => {
      if (event.target.closest('.remove-choice') && options.children.length > 1 && !pending) {
        event.target.closest('.shirt-choice').remove();
        updateRows();
        addButton.focus();
      }
    });

    function readReservation() {
      const data = new FormData(form);
      const preferences = normalisePreferences([...options.children].map(row => ({colour:row.querySelector('[name=Colour]').value,size:row.querySelector('[name=Size]').value,quantity:row.querySelector('[name=Quantity]').value})));
      const notes = String(data.get('Notes') || '').trim();
      if (preferences.some(row => row.size === 'Other') && !notes) throw new Error('Please tell us your preferred size in Notes.');
      if (!reservationId) {
        reservationId = `CAWLL-${crypto.randomUUID()}`;
        createdAt = new Date().toISOString();
      }
      return {id:reservationId,createdAt,email:String(data.get('email')).trim(),name:String(data.get('Name') || '').trim(),notes,preferences};
    }

    function emailBody(reservation) {
      return [`Non-binding T-shirt reservation`, `Reference: ${reservation.id}`, `Email: ${reservation.email}`, `Name: ${reservation.name}`, '', ...reservation.preferences.map(row=>`${row.colour} / ${row.size} / ${row.quantity} T-shirt(s)`), '', 'Previous price: EUR 18 each. Final price and availability to confirm.', `Notes: ${reservation.notes}`].join('\n');
    }

    fallback.addEventListener('click', () => {
      try {
        const reservation = readReservation();
        fallback.href = `mailto:cawll.info@gmail.com?subject=${encodeURIComponent('CAWLL - T-shirt reservation')}&body=${encodeURIComponent(emailBody(reservation))}`;
      } catch { /* The direct email link remains available before preferences are complete. */ }
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending || !form.reportValidity()) return;
      if (new FormData(form).get('_honey')) return;
      let reservation;
      try { reservation = readReservation(); } catch (error) {
        status.textContent = error.message;
        status.dataset.state = 'error';
        status.focus();
        return;
      }
      const data = new FormData();
      data.set('_subject', `CAWLL - T-shirt reservation - ${reservation.id}`);
      data.set('_template', 'table');
      data.set('_url', 'https://cawll.github.io/support.html');
      data.set('email', reservation.email);
      data.set('Name', reservation.name);
      data.set('Reservation ID', reservation.id);
      data.set('Submitted at UTC', reservation.createdAt);
      data.set('T-shirt preferences', reservation.preferences.map(row=>`${row.colour} / ${row.size} / quantity ${row.quantity}`).join('\n'));
      data.set('Total quantity', String(reservation.preferences.reduce((sum,row)=>sum+row.quantity,0)));
      data.set('Previous unit price', 'EUR 18 - indicative only; supplier increases may apply');
      data.set('Status', 'Non-binding reservation. No payment. Final price, size availability and delivery to confirm.');
      data.set('Notes', reservation.notes);
      data.set('Contact permission', 'Visitor agreed to email contact about this reservation.');
      const csv = reservationCsv(reservation);
      data.set('CSV backup', csv);
      data.set('attachment', new File([csv], `${reservation.id}.csv`, {type:'text/csv;charset=utf-8'}));
      pending = true;
      submitButton.disabled = true;
      submitButton.textContent = 'Sending...';
      status.dataset.state = 'sending';
      status.textContent = 'Sending your request. Please keep this page open.';
      const controller = new AbortController();
      const timeout = setTimeout(()=>controller.abort(),30000);
      try {
        const response = await fetch('https://formsubmit.co/ajax/cawll.info@gmail.com', {method:'POST',headers:{Accept:'application/json'},body:data,signal:controller.signal});
        const result = await response.json();
        if (!response.ok || !responseAccepted(result)) throw new Error('not-confirmed');
        form.hidden = true;
        const success = document.getElementById('reservation-success');
        document.getElementById('reservation-reference').textContent = `Your reference: ${reservation.id}`;
        success.hidden = false;
        success.focus();
      } catch {
        status.dataset.state = 'error';
        status.textContent = 'We could not confirm delivery. Your details are still here. Please email your request using the link below, and include the reference so we can avoid duplicates.';
        fallback.href = `mailto:cawll.info@gmail.com?subject=${encodeURIComponent('CAWLL - T-shirt reservation')}&body=${encodeURIComponent(emailBody(reservation))}`;
        fallback.textContent = 'Send these preferences by email';
        status.focus();
      } finally {
        clearTimeout(timeout);
        pending = false;
        submitButton.disabled = false;
        submitButton.textContent = 'Send my reservation';
      }
    });
  }
}
