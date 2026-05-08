# PornoKol - Full-Stack Video Site

Mirrored site with user auth, video posting, admin moderation, and built-in ad monetization.

## Quick Start

1. Install Node.js from [nodejs.org](https://nodejs.org)
2. Open PowerShell in this folder:
```powershell
cd "c:\My Web Sites\https___pornokol.net_en_"
npm install
npm start
```
3. Visit `http://localhost:3000`

Default login: `admin` / `admin123`

## Features

- **Auth**: Register / Login / Logout with sessions
- **Upload**: Any user can submit videos (pending approval)
- **Admin Panel**: Approve/reject/delete posts + stats
- **Ads**: ExoClick & Adsterra integration (one-line setup)
- **Seed Videos**: 10 demo posts pre-loaded on first run

## Make Money (Ads)

1. Open `config.js`
2. Go to [exoclick.com](https://www.exoclick.com) and sign up (free)
3. Create a 728x90 Banner zone, copy the Zone ID
4. Paste it into `config.js`:
```js
exoclick_zone_id: '12345678',
```
5. Restart the server. Ads appear instantly on all pages.

Also supports Adsterra direct links.

## Pages

| Page | Path |
|------|------|
| Home | `/pornokol.net/en/index.html` |
| Login | `/pornokol.net/en/login.html` |
| Register | `/pornokol.net/en/register.html` |
| Upload | `/pornokol.net/en/post.html` |
| Profile | `/pornokol.net/en/profile.html` |
| Admin | `/pornokol.net/en/admin.html` |
| Video Player | `/pornokol.net/en/watch.html?id=123` |

## API Endpoints

- `POST /api/register` - Create account
- `POST /api/login` - Log in
- `POST /api/logout` - Log out
- `GET /api/me` - Current user
- `GET /api/posts` - List videos
- `POST /api/posts` - Submit video (auth required)
- `DELETE /api/posts/:id` - Delete own video
- `PATCH /api/posts/:id/status` - Admin approve/reject
- `GET /api/ad-config` - Ad settings for frontend
