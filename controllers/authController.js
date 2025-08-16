// controllers/authController.js
const knex = require('knex')(require('../knexfile').development)
const jwt = require('jsonwebtoken')
const bcrypt = require('bcrypt')
const { v4: uuidv4 } = require('uuid')

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

exports.register = async (req, res) => {
  const { email, password, authProvider = 'local' } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    // Check if user already exists
    const existingUser = await knex('user').where({ user_email: email }).first();
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const userKey = uuidv4();

    // Create user
    await knex('user').insert({
      user_key: userKey,
      user_email: email,
      password: hashedPassword,
      status: 'active',
      auth_provider: authProvider,
      created_on: knex.fn.now()
    });

    // Generate JWT token
    const token = jwt.sign({ userKey, email }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({ 
      message: 'User created successfully',
      token,
      user: { userKey, email }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create user.' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    // Find user
    const user = await knex('user').where({ user_email: email }).first();
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // Generate JWT token
    const token = jwt.sign({ userKey: user.user_key, email: user.user_email }, JWT_SECRET, { expiresIn: '24h' });

    res.json({ 
      message: 'Login successful',
      token,
      user: { userKey: user.user_key, email: user.user_email }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed.' });
  }
};
