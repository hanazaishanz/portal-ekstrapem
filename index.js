import express from 'express';

const app = express();

// Mengambil kunci rahasia dari pengaturan Vercel
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const TEMPLATE_REPO_ID = Number(process.env.TEMPLATE_REPO_ID);
const CALLBACK_URL = process.env.CALLBACK_URL;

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
        <p style="color: #8b949e; line-height: 1.5;">Klik link berikut untuk memulai project. Project kamu otomatis tersimpan di repositori GitHub milik kamu</p>
        <a href="/login" style="display: inline-block; margin-top: 16px; padding: 12px 24px; background: #238636; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
          Masuk dengan GitHub
        </a>
      </div>
    </body>
    </html>
  `);
});

app.get('/login', (req, res) => {
  const authUrl = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${CALLBACK_URL}&scope=codespace`;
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

  const csRes = await fetch('https://api.github.com/user/codespaces', {
    headers: {
      Authorization: `Bearer ${access_token}`,
      Accept: 'application/vnd.github+json'
    }
  });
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