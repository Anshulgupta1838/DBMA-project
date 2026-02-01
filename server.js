const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const session = require("express-session");
const bcrypt = require("bcrypt");
const cors = require("cors");
const User = require("./models/userModel");
const Data = require("./models/dataModel");

const app = express();

// Middlewares
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cors());
app.use(express.static("public"));
app.use(
  session({
    secret: "authifySecret",
    resave: false,
    saveUninitialized: true,
  })
);

// MongoDB Connection
mongoose
  .connect("mongodb://localhost:27017/AuthifyDB")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB Error:", err));

// ===== ROUTES =====

// Register
app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();

    console.log(`🟢 New user registered: ${username}`);
    res.json({ message: "User registered successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: "User not found" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ message: "Invalid credentials" });

    req.session.user = user;
    console.log(`🟡 ${username} logged in`);
    res.json({ message: "Login successful" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRUD: Create Data
app.post("/data", async (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });

  const { title, content } = req.body;
  const newData = new Data({ title, content, userId: req.session.user._id });
  await newData.save();

  console.log(`🟢 Data added by ${req.session.user.username}: ${title}`);
  res.json({ message: "Data added successfully" });
});

// CRUD: Read All Data
app.get("/data", async (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });
  const data = await Data.find({ userId: req.session.user._id });
  res.json(data);
});

// CRUD: Update Data
app.put("/data/:id", async (req, res) => {
  const { id } = req.params;
  const { title, content } = req.body;
  await Data.findByIdAndUpdate(id, { title, content });
  console.log(`🟠 Data updated: ${title}`);
  res.json({ message: "Data updated successfully" });
});

// CRUD: Delete Data
app.delete("/data/:id", async (req, res) => {
  const { id } = req.params;
  await Data.findByIdAndDelete(id);
  console.log(`🔴 Data deleted (id: ${id})`);
  res.json({ message: "Data deleted successfully" });
});

// Start Server
app.listen(5000, () => console.log("🚀 Server running at http://localhost:5000"));
