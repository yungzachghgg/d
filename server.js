const express = require('express');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const { AD_CONFIG, SEED_VIDEOS } = require('./config');

const app = express();
const PORT = process.env.PORT || 3000;

// Database setup
const db = new Database(path.join(__dirname, 'data.db'));

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user' CHECK(role IN ('user', 'admin')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    thumbnail_url TEXT,
    video_url TEXT NOT NULL,
    category TEXT DEFAULT 'amateur',
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
    views INTEGER DEFAULT 0,
    rating INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Default admin account
const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
let adminId = adminExists ? adminExists.id : null;
if (!adminExists) {
  const hash = bcrypt.hashSync('admin123', 10);
  const result = db.prepare('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)')
    .run('admin', 'admin@localhost', hash, 'admin');
  adminId = result.lastInsertRowid;
  console.log('Default admin created: admin / admin123');
}

// Seed demo videos on first run
const postsCount = db.prepare('SELECT COUNT(*) as count FROM posts').get().count;
if (postsCount === 0 && SEED_VIDEOS && SEED_VIDEOS.length > 0) {
  const insertPost = db.prepare(
    'INSERT INTO posts (user_id, title, description, thumbnail_url, video_url, category, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const v of SEED_VIDEOS) {
    insertPost.run(adminId, v.title, v.description || '', v.thumbnail_url || '', v.video_url, v.category || 'amateur', v.status || 'approved');
  }
  console.log(`Seeded ${SEED_VIDEOS.length} demo videos.`);
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'rawkol-secret-key-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 } // 7 days
}));

// Serve static files
app.use(express.static(__dirname, {
  extensions: ['html'],
  index: 'index.html'
}));

// Auth middleware
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Login required' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Login required' });
  }
  const user = db.prepare('SELECT role FROM users WHERE id = ?').get(req.session.userId);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin only' });
  }
  next();
}

// ─── AUTH ROUTES ───────────────────────────────────────────

app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const hash = bcrypt.hashSync(password, 10);
  try {
    const result = db.prepare(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)'
    ).run(username, email, hash);

    req.session.userId = result.lastInsertRowid;
    req.session.username = username;

    res.json({ success: true, user: { id: result.lastInsertRowid, username, email } });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Username or email already taken' });
    }
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  req.session.userId = user.id;
  req.session.username = user.username;
  req.session.role = user.role;

  res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/me', (req, res) => {
  if (!req.session.userId) {
    return res.json({ loggedIn: false });
  }
  const user = db.prepare('SELECT id, username, email, role FROM users WHERE id = ?').get(req.session.userId);
  if (!user) {
    req.session.destroy();
    return res.json({ loggedIn: false });
  }
  res.json({ loggedIn: true, user });
});

// ─── POSTS ROUTES ────────────────────────────────────────

app.get('/api/posts', (req, res) => {
  const { category, status, user, search, limit = 20, offset = 0 } = req.query;
  let sql = 'SELECT posts.*, users.username as author FROM posts JOIN users ON posts.user_id = users.id WHERE 1=1';
  const params = [];

  if (category && category !== 'all') {
    sql += ' AND posts.category = ?';
    params.push(category);
  }
  if (status) {
    sql += ' AND posts.status = ?';
    params.push(status);
  } else {
    // Default: only show approved unless admin or viewing own posts
    if (!req.session.userId) {
      sql += ' AND posts.status = ?';
      params.push('approved');
    }
  }
  if (user) {
    sql += ' AND posts.user_id = ?';
    params.push(user);
  }
  if (search) {
    sql += ' AND (posts.title LIKE ? OR posts.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  sql += ' ORDER BY posts.created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const posts = db.prepare(sql).all(...params);
  res.json({ posts });
});

app.get('/api/posts/:id', (req, res) => {
  const post = db.prepare(
    'SELECT posts.*, users.username as author FROM posts JOIN users ON posts.user_id = users.id WHERE posts.id = ?'
  ).get(req.params.id);

  if (!post) return res.status(404).json({ error: 'Post not found' });

  // Only allow viewing pending/rejected if owner or admin
  if (post.status !== 'approved') {
    if (!req.session.userId || (req.session.userId !== post.user_id && req.session.role !== 'admin')) {
      return res.status(403).json({ error: 'Not available' });
    }
  }

  // Increment views
  db.prepare('UPDATE posts SET views = views + 1 WHERE id = ?').run(req.params.id);
  post.views += 1;

  res.json({ post });
});

app.post('/api/posts', requireAuth, (req, res) => {
  const { title, description, thumbnail_url, video_url, category } = req.body;
  if (!title || !video_url) {
    return res.status(400).json({ error: 'Title and video URL are required' });
  }

  const result = db.prepare(
    'INSERT INTO posts (user_id, title, description, thumbnail_url, video_url, category) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(req.session.userId, title, description || '', thumbnail_url || '', video_url, category || 'amateur');

  res.json({ success: true, postId: result.lastInsertRowid });
});

app.delete('/api/posts/:id', requireAuth, (req, res) => {
  const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  if (post.user_id !== req.session.userId && req.session.role !== 'admin') {
    return res.status(403).json({ error: 'Not yours to delete' });
  }

  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.patch('/api/posts/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  db.prepare('UPDATE posts SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// ─── ADMIN ROUTES ────────────────────────────────────────

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const users = db.prepare('SELECT COUNT(*) as count FROM users').get();
  const posts = db.prepare('SELECT COUNT(*) as count FROM posts').get();
  const pending = db.prepare('SELECT COUNT(*) as count FROM posts WHERE status = ?').get('pending');
  res.json({ users: users.count, posts: posts.count, pending: pending.count });
});

app.get('/api/admin/posts', requireAdmin, (req, res) => {
  const posts = db.prepare(
    'SELECT posts.*, users.username as author FROM posts JOIN users ON posts.user_id = users.id ORDER BY posts.created_at DESC'
  ).all();
  res.json({ posts });
});

// ─── AD CONFIG (served to frontend) ─────────────────────
app.get('/api/ad-config', (req, res) => {
  res.json(AD_CONFIG);
});

// ─── STATIC FILE HANDLERS ────────────────────────────────

app.get('*', (req, res, next) => {
  if (req.path.endsWith('/')) {
    const filePath = path.join(__dirname, req.path, 'index.html');
    res.sendFile(filePath, (err) => {
      if (err) next();
    });
  } else {
    next();
  }
});

app.use((req, res) => {
  res.status(404).send('Page not found');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Admin account: admin / admin123`);
});

