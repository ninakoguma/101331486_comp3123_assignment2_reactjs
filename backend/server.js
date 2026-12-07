const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const connectDB = require('./config/db');

dotenv.config();

connectDB();

const app = express();

// allow frontend to load uploaded profile pictures
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// only allow the React frontend origin (no wildcard)
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// serve uploaded profile pictures
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// local logger: method, url (no query string) and status code
// never logs bodies or headers so no passwords or tokens end up in the file
const logsDir = path.join(__dirname, 'logs');
const localLogger = (req, res, next) => {
    res.on('finish', () => {
        try {
            fs.mkdirSync(logsDir, { recursive: true });
            const logEntry = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode}\n`;
            fs.appendFileSync(path.join(logsDir, 'app.log'), logEntry);
        } catch (err) {
            // ignore write errors on read-only systems (vercel)
        }
    });
    next();
};
app.use(localLogger);

// general limit for everything
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 300,
    message: { message: 'Too many requests, please try again later.' }
});
app.use(limiter);

// stricter limit just for login and signup
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: { message: 'Too many login/signup attempts, please try again in 15 minutes.' }
});
app.use('/api/v1/user/login', authLimiter);
app.use('/api/v1/user/signup', authLimiter);

// require your route files
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

// use the routes
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/emp', employeeRoutes);

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'UP', timestamp: new Date() });
});

// catches bad json bodies etc so the client always gets json back
app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ message: status === 500 ? 'Server error' : 'Invalid request' });
});

const PORT = process.env.PORT || 5000;

// only listen when run directly (vercel imports the app instead)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;