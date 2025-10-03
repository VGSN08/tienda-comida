// server.js
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const session = require('express-session');

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({ secret: 'secret-key', resave: false, saveUninitialized: true }));
app.use(express.static('public'));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/uploads'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const DATA_FILE = 'data.json';

function loadData() {
  if (fs.existsSync(DATA_FILE)) {
    return JSON.parse(fs.readFileSync(DATA_FILE));
  }
  return { products: [], seller: {}, users: [] };
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data));
}

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public/index.html')));

app.post('/add-food', upload.single('foodImage'), (req, res) => {
  const data = loadData();
  data.products.push({
    name: req.body.foodName,
    desc: req.body.foodDesc,
    price: req.body.foodPrice,
    image: '/uploads/' + req.file.filename
  });
  saveData(data);
  res.redirect('/');
});

app.post('/seller-info', (req, res) => {
  const data = loadData();
  data.seller = {
    name: req.body.sellerName,
    phone: req.body.sellerPhone,
    email: req.body.sellerEmail,
    location: req.body.sellerLocation
  };
  saveData(data);
  res.redirect('/');
});

app.get('/products', (req, res) => {
  const data = loadData();
  res.json(data.products);
});

app.get('/seller', (req, res) => {
  const data = loadData();
  res.json(data.seller);
});

app.post('/register', (req, res) => {
  const data = loadData();
  const existingUser = data.users.find(u => u.username === req.body.username);
  if (existingUser) {
    return res.send('Usuario ya existe');
  }
  data.users.push({
    username: req.body.username,
    password: req.body.password,
    email: req.body.email,
    phone: req.body.phone,
    location: req.body.location,
    logins: 0,
    isVIP: false
  });
  saveData(data);
  res.redirect('/');
});

app.post('/login', (req, res) => {
  const data = loadData();
  const userIndex = data.users.findIndex(u => u.username === req.body.username && u.password === req.body.password);
  if (userIndex !== -1) {
    data.users[userIndex].logins = (data.users[userIndex].logins || 0) + 1;
    saveData(data);
    req.session.username = req.body.username;
    res.redirect('/');
  } else {
    res.send('Login fallido');
  }
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

app.get('/user', (req, res) => {
  res.json({ username: req.session.username || null });
});

app.get('/profile', (req, res) => {
  if (!req.session.username) return res.json({});
  const data = loadData();
  const user = data.users.find(u => u.username === req.session.username);
  res.json(user || {});
});

app.get('/users', (req, res) => {
  const data = loadData();
  res.json(data.users);
});

app.post('/toggle-vip', (req, res) => {
  const data = loadData();
  const user = data.users.find(u => u.username === req.query.username);
  if (user) {
    user.isVIP = !user.isVIP;
    saveData(data);
    res.json({ success: true });
  } else {
    res.json({ success: false });
  }
});

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});