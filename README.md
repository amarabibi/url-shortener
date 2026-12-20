# Permanent URL Shortener

A small URL-shortening service built with Node.js, Express, and MySQL.

## Features
- Create short links from valid HTTP/HTTPS URLs.
- Redirect short codes to their original destinations.
- List the latest 100 links, retrieve a link by code, and delete links manually.
- Store creation timestamps in MySQL. Links do not expire automatically.

## Requirements
- Node.js 18+
- MySQL 8+

## Setup
1. Import `database.sql` into MySQL.
2. Copy `.env.example` to `.env` and configure the database credentials.
3. Set `BASE_URL` to the public origin where the app will run.
4. Run `npm install`, then `npm start`.
5. Open `http://localhost:3000`.

## API
- `POST /api/shorten` — body: `{"long_url":"https://example.com"}`
- `GET /api/shorten/:code` — retrieve a saved URL.
- `GET /api/urls` — list the latest 100 links.
- `DELETE /api/urls/:code` — permanently delete a link.
- `GET /:code` — redirect to the original URL.

## Security
Do not commit `.env` or database credentials. Set secrets through your hosting provider's environment configuration.
