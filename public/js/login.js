const form = document.getElementById('login');
const err = document.getElementById('err');

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  err.textContent = '';
  const btn = form.querySelector('button');
  btn.disabled = true;
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: document.getElementById('password').value }),
      credentials: 'same-origin',
    });
    if (res.ok) { location.href = '/'; return; }
    const body = await res.json().catch(() => ({}));
    err.textContent = body.error || 'Could not sign in.';
  } catch {
    err.textContent = 'No connection.';
  } finally {
    btn.disabled = false;
  }
});
