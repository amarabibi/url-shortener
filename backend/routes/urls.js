const express = require('express');
const crypto = require('crypto');
const pool = require('../database');

const router = express.Router();

function makeCode(length = 8) {
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) code += alphabet[bytes[i] % alphabet.length];
  return code;
}

function validateUrl(value) {
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

router.post('/shorten', async (req, res, next) => {
  try {
    const longUrl = typeof req.body.long_url === 'string' ? req.body.long_url.trim() : '';
    if (!longUrl || !validateUrl(longUrl)) {
      return res.status(400).json({ error: 'Please provide a valid http:// or https:// URL.' });
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const shortCode = makeCode();
      try {
        const [result] = await pool.execute(
          'INSERT INTO urls (short_code, long_url) VALUES (?, ?)',
          [shortCode, longUrl]
        );
        const [rows] = await pool.execute(
          'SELECT short_code, long_url, created_at FROM urls WHERE id = ?',
          [result.insertId]
        );
        const row = rows[0];
        const baseUrl = (process.env.BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
        return res.status(201).json({
          short_url: `${baseUrl}/${row.short_code}`,
          short_code: row.short_code,
          long_url: row.long_url,
          created_at: row.created_at
        });
      } catch (err) {
        if (err.code !== 'ER_DUP_ENTRY') throw err;
      }
    }
    return res.status(503).json({ error: 'Could not generate a unique code. Please try again.' });
  } catch (err) {
    next(err);
  }
});

router.get('/shorten/:code', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT short_code, long_url, created_at FROM urls WHERE short_code = ?',
      [req.params.code]
    );
    if (!rows.length) return res.status(404).json({ error: 'Short URL not found.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get('/urls', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT short_code, long_url, created_at FROM urls ORDER BY created_at DESC LIMIT 100'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.delete('/urls/:code', async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      'DELETE FROM urls WHERE short_code = ?',
      [req.params.code]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Short URL not found.' });
    res.json({ message: 'Short URL deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
