import express from 'express';

const app = express();

const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const TEMPLATE_REPO_ID = Number(process.env.TEMPLATE_REPO_ID);
const CALLBACK_URL = process.env.CALLBACK_URL;
const ADMIN_USER = 'hanazaishanz';
const STUDENT_REPO_NAME = 'ekstrapem';

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Ekskul Pemrograman Web</title>
    </head>
    <body style="font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #0d1117; color: #c9d1d9;">
      <div style="text-align: center; max-width: 420px; padding: 32px; border: 1px solid #30363d; border-radius: 12px; background: #161b22;">
        <h2 style="margin-top: 0; color: #ffffff;">Ekskul Pemrograman Web</h2>
        <p style="color: #8b949e; line-height: 1.5;">Satu pintu masuk ke ruang kerja VS Code kamu. Progres tersimpan otomatis di GitHub.</p>
        <a href="/login" style="display: inline-block; margin-top: 16px; padding: 12px 24px; background: #238636; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
          Masuk dengan GitHub
        </a>
      </div>
    </body>
    </html>
  `);
});

// Minta izin 'codespace' dan 'repo' sekaligus
app.get('/login', (req, res) => {
  const authUrl = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${CALLBACK_URL}&scope=codespace%20repo`;
  res.redirect(authUrl);
});

app.get('/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.redirect('/');

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, code })
  });
  const { access_token } = await tokenRes.json();

  const headers = {
    Authorization: `Bearer ${access_token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };

  // 1. Ambil username siswa
  const userRes = await fetch('https://api.github.com/user', { headers });
  const { login: studentUser } = await userRes.json();

  // 2. Cek repo 'ekstrapem' di akun siswa; kalau belum ada, buat sekarang!
  const checkRepo = await fetch(`https://api.github.com/repos/${studentUser}/${STUDENT_REPO_NAME}`, { headers });
  if (checkRepo.status === 404) {
    await fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: STUDENT_REPO_NAME,
        private: true,
        auto_init: true,
        description: 'Workspace Praktikum Ekskul Pemrograman'
      })
    });

    // Otomatis undang admin sebagai collaborator
    await fetch(`https://api.github.com/repos/${studentUser}/${STUDENT_REPO_NAME}/collaborators/${ADMIN_USER}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ permission: 'push' })
    });
  }

  // 3. Cek apakah sudah ada codespace aktif
  const csRes = await fetch('https://api.github.com/user/codespaces', { headers });
  const { codespaces } = await csRes.json();
  const existing = codespaces?.find(cs => cs.repository.id === TEMPLATE_REPO_ID);

  if (existing) {
    return res.redirect(existing.web_url);
  } else {
    return res.redirect(
      `https://github.com/codespaces/new?hide_repo_select=true&ref=main&repo=${TEMPLATE_REPO_ID}`
    );
  }
});

export default app;