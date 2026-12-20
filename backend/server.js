require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const pool = require('./database');
const urlRoutes = require('./routes/urls');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use('/api', urlRoutes);
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/:code', async (req, res, next) => {
  try {
    const code = req.params.code;
    if (['api', 'favicon.ico'].includes(code)) return res.sendStatus(404);

    const [rows] = await pool.execute(
      'SELECT long_url FROM urls WHERE short_code = ?',
      [code]
    );
    if (!rows.length) return res.status(404).send('This short link does not exist.');
    return res.redirect(302, rows[0].long_url);
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

async function start() {
  try {
    await pool.query('SELECT 1');
    app.listen(PORT, () => console.log(`URL Shortener running at http://localhost:${PORT}`));
  } catch (err) {
    console.error('Could not connect to MySQL:', err.message);
    process.exit(1);
  }
}

start();
