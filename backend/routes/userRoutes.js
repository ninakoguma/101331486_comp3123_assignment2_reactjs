const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// for the user to sign up on the page
router.post('/signup', async (req, res) => {
    try {
        const { username, email, password } = req.body || {};

        // make sure they are strings so objects can't get into the query
        if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: 'username, email and password are required' });
        }
        if (!username.trim() || !email.trim() || password.length < 6) {
            return res.status(400).json({ message: 'fill out all fields (password needs at least 6 chars)' });
        }

        const existingUser = await User.findOne({
            $or: [{ email: email.trim().toLowerCase() }, { username: username.trim() }]
        });
        if (existingUser) {
            return res.status(409).json({ message: 'Username or email already exists' });
        }

        const user = new User({ username: username.trim(), email: email.trim(), password });
        await user.save();

        res.status(201).json({
            message: 'User created successfully',
            user_id: user._id
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Username or email already exists' });
        }
        res.status(500).json({ message: 'Server error' });
    }
});

// the login using username or email and password
router.post('/login', async (req, res) => {
    try {
        const { username, email, password } = req.body || {};

        const identifier = username || email;
        if (typeof identifier !== 'string' || typeof password !== 'string' || !identifier.trim() || !password) {
            return res.status(400).json({ message: 'username/email and password are required' });
        }

        const user = await User.findOne({
            $or: [{ email: identifier.trim().toLowerCase() }, { username: identifier.trim() }]
        });

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.status(200).json({
            message: 'Login successful',
            jwt_token: token
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;