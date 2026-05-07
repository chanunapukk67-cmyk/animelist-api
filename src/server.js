const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'anime-secret-key-2024';

app.use(cors());
app.use(express.json());

// ─── In-memory database ───────────────────────────────────────────────────────
const users = [
  {
    id: 1,
    username: 'demo',
    email: 'demo@animelist.com',
    password: bcrypt.hashSync('demo1234', 10),
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=demo',
    bio: 'Anime lover since 2010 🎌',
    favoriteGenre: 'Shonen',
    joinedAt: '2024-01-15',
  },
];

const animes = [
  { id: 1, title: 'Demon Slayer', titleJp: '鬼滅の刃', genre: 'Shonen', episodes: 26, rating: 9.0, status: 'Completed', year: 2019, studio: 'ufotable', image: 'https://cdn.myanimelist.net/images/anime/1286/99889.jpg', synopsis: 'A boy becomes a demon slayer to avenge his family and cure his sister.', isAiring: false },
  { id: 2, title: 'Attack on Titan', titleJp: '進撃の巨人', genre: 'Action', episodes: 87, rating: 9.1, status: 'Completed', year: 2013, studio: 'MAPPA', image: 'https://cdn.myanimelist.net/images/anime/1829/103195.jpg', synopsis: 'Humanity fights for survival against giant humanoid creatures called Titans.', isAiring: false },
  { id: 3, title: 'Jujutsu Kaisen', titleJp: '呪術廻戦', genre: 'Shonen', episodes: 47, rating: 8.7, status: 'Ongoing', year: 2020, studio: 'MAPPA', image: 'https://cdn.myanimelist.net/images/anime/1171/109222.jpg', synopsis: 'A boy swallows a cursed talisman and must fight curses alongside sorcerers.', isAiring: true },
  { id: 4, title: 'Fullmetal Alchemist: Brotherhood', titleJp: '鋼の錬金術師', genre: 'Adventure', episodes: 64, rating: 9.1, status: 'Completed', year: 2009, studio: 'Bones', image: 'https://cdn.myanimelist.net/images/anime/1223/96541.jpg', synopsis: 'Two brothers use alchemy to restore their bodies after a failed ritual.', isAiring: false },
  { id: 5, title: 'One Punch Man', titleJp: 'ワンパンマン', genre: 'Comedy', episodes: 24, rating: 8.7, status: 'Completed', year: 2015, studio: 'Madhouse', image: 'https://cdn.myanimelist.net/images/anime/12/76049.jpg', synopsis: 'A superhero who can defeat any enemy with a single punch seeks meaning.', isAiring: false },
  { id: 6, title: 'Spy x Family', titleJp: 'スパイファミリー', genre: 'Comedy', episodes: 37, rating: 8.6, status: 'Ongoing', year: 2022, studio: 'Wit Studio', image: 'https://cdn.myanimelist.net/images/anime/1441/122795.jpg', synopsis: 'A spy, an assassin and a telepath form a fake family for a mission.', isAiring: true },
  { id: 7, title: 'Vinland Saga', titleJp: 'ヴィンランド・サガ', genre: 'Historical', episodes: 48, rating: 8.8, status: 'Completed', year: 2019, studio: 'MAPPA', image: 'https://cdn.myanimelist.net/images/anime/1170/95399.jpg', synopsis: 'A young Viking seeks revenge, then questions the meaning of true strength.', isAiring: false },
  { id: 8, title: 'Bocchi the Rock!', titleJp: 'ぼっち・ざ・ろっく！', genre: 'Slice of Life', episodes: 12, rating: 9.0, status: 'Completed', year: 2022, studio: 'CloverWorks', image: 'https://cdn.myanimelist.net/images/anime/1448/127956.jpg', synopsis: 'A shy girl finds her place through music and friendship in a band.', isAiring: false },
];

// ─── Middleware ───────────────────────────────────────────────────────────────
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Access token required' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(403).json({ success: false, message: 'Invalid or expired token' });
  }
};

// ─── Routes ───────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name: 'AnimeList REST API',
    version: '1.0.0',
    endpoints: {
      auth: { login: 'POST /api/login', profile: 'GET /api/users/profile' },
      anime: {
        list: 'GET /api/animes',
        single: 'GET /api/animes/:id',
        byGenre: 'GET /api/animes?genre=Shonen',
        search: 'GET /api/animes?search=demon',
        topRated: 'GET /api/animes/top-rated',
        airing: 'GET /api/animes/airing',
      },
    },
  });
});

// POST /api/login — same contract as melivecode.com/api/login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required' });
  }
  const user = users.find(u => u.username === username || u.email === username);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, bio: user.bio, favoriteGenre: user.favoriteGenre, joinedAt: user.joinedAt },
  });
});

// GET /api/users/profile — protected
app.get('/api/users/profile', authMiddleware, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({
    success: true,
    user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, bio: user.bio, favoriteGenre: user.favoriteGenre, joinedAt: user.joinedAt },
  });
});

// GET /api/animes — list with optional filter/search
app.get('/api/animes', (req, res) => {
  const { genre, search, status, sort } = req.query;
  let result = [...animes];
  if (genre) result = result.filter(a => a.genre.toLowerCase() === genre.toLowerCase());
  if (status) result = result.filter(a => a.status.toLowerCase() === status.toLowerCase());
  if (search) {
    const q = search.toLowerCase();
    result = result.filter(a => a.title.toLowerCase().includes(q) || a.titleJp.includes(q));
  }
  if (sort === 'rating') result.sort((a, b) => b.rating - a.rating);
  else if (sort === 'year') result.sort((a, b) => b.year - a.year);
  res.json({ success: true, count: result.length, data: result });
});

// GET /api/animes/top-rated
app.get('/api/animes/top-rated', (req, res) => {
  const top = [...animes].sort((a, b) => b.rating - a.rating).slice(0, 5);
  res.json({ success: true, count: top.length, data: top });
});

// GET /api/animes/airing
app.get('/api/animes/airing', (req, res) => {
  const airing = animes.filter(a => a.isAiring);
  res.json({ success: true, count: airing.length, data: airing });
});

// GET /api/animes/:id
app.get('/api/animes/:id', (req, res) => {
  const anime = animes.find(a => a.id === parseInt(req.params.id));
  if (!anime) return res.status(404).json({ success: false, message: 'Anime not found' });
  res.json({ success: true, data: anime });
});

app.listen(PORT, () => console.log(`🎌 AnimeList API running on port ${PORT}`));
module.exports = app;
