const express = require('express');
const fs = require('fs').promises;

const app = express();
const PORT = process.env.PORT || 3000;

function simulateDelay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const makeUser = () => ({ id: 42, name: 'yourname' });

app.get('/callback', (req, res, next) => {
  try {
    setTimeout(() => {
      try {
        const data = makeUser();
        res.json({ ok: true, type: 'callback', data });
      } catch (err) {
        next(err);
      }
    }, 1000);
  } catch (err) {
    next(err);
  }
});

function getDataWithPromise() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(makeUser());
      } catch (err) {
        reject(err);
      }
    }, 1000);
  });
}

app.get('/promise', (req, res, next) => {
  getDataWithPromise()
    .then((data) => res.json({ ok: true, type: 'promise', data }))
    .catch(next);
});

async function getDataAsync() {
  await simulateDelay(1000);
  return makeUser();
}

app.get('/async', async (req, res, next) => {
  try {
    const data = await getDataAsync();
    res.json({ ok: true, type: 'async', data });
  } catch (err) {
    next(err);
  }
});

app.get('/file', async (req, res, next) => {
  try {
    const content = await fs.readFile('data.txt', 'utf8');
    res.json({ ok: true, type: 'file', length: content.length, content });
  } catch (err) {
    if (err.code === 'ENOENT') {
      res.status(404).json({ ok: false, error: 'data.txt not found' });
    } else {
      next(err);
    }
  }
});

async function fakeLogin(username) {
  await simulateDelay(300);
  if (!username) throw new Error('Username required');
  return { token: 'fake-token', user: username };
}

async function fetchData(token) {
  await simulateDelay(400);
  if (token !== 'fake-token') throw new Error('Invalid token');
  return { items: [1, 2, 3], user: makeUser() };
}

async function renderView(model) {
  await simulateDelay(200);
  return `Rendered for ${model.user.name}: items=${model.items.join(',')}`;
}

app.get('/chain', async (req, res, next) => {
  try {
    const username = req.query.user || 'guest';
    const login = await fakeLogin(username);
    const data = await fetchData(login.token);
    const view = await renderView(data);
    res.json({ ok: true, type: 'chain', steps: { login, data }, view });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ ok: false, error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log('Endpoints: /callback, /promise, /async, /file, /chain');
});
