const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { isAuthenticated, isNotAuthenticated } = require('../middleware/auth');
const nodemailer = require('nodemailer');

function createTransporter() {
    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_PASS
        },
        tls: {
            rejectUnauthorized: false
        }
    });
}

router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.redirect('/');
        res.clearCookie('connect.sid');
        res.redirect('/auth/login-landing');
    });
})

// Landing & Role-Based Redirects
router.get('/', (req, res) => {
    if (req.session && req.session.user && req.session.user.role) {
        const role = req.session.user.role;
        if (role === 'admin') return res.redirect('/admin');
        if (role === 'staff') return res.redirect('/staff');
        if (role === 'user') return res.redirect('/index');
    }
    // If no session or invalid session, always go to login landing
    res.redirect('/auth/login-landing');
});

router.get('/login-landing', (req, res) => {
    res.render('login-landing');
});

// Login Page Routes
router.get('/admin-login', isNotAuthenticated, (req, res) => {
    res.render('admin-login', { error: null, email: '', password: '', showVerificationInput: false });
});

router.get('/customer-login', isNotAuthenticated, (req, res) => {
    res.render('customer-login', { error: null, email: '', password: '', showVerificationInput: false });
});

router.get('/staff-login', isNotAuthenticated, (req, res) => {
    res.render('staff-login', { error: null, email: '', password: '', showVerificationInput: false });
});

router.get('/register', isNotAuthenticated, (req, res) => {
    res.render('register', { error: null });
});

//

// Register
router.post('/register', isNotAuthenticated, async (req, res) => {
    const { username, email, password, confirmPassword } = req.body;

    // Basic check
    if (!username || !email || !password || !confirmPassword) {
        return res.render('register', { error: 'All fields are required' });
    }

    // Email domain check (@gmail.com only)
    if (!email.endsWith('@gmail.com')) {
        return res.render('register', { error: 'Only @gmail.com addresses are allowed' });
    }

    // Password Strength check (Regex)
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+])[A-Za-z\d!@#$%^&*()_+]{8,}$/;
    if (!passwordRegex.test(password)) {
        return res.render('register', {
            error: 'Password too weak! Requires 1 uppercase, 1 number, and 1 special character.'
        });
    }

    // Match check
    if (password !== confirmPassword) {
        return res.render('register', { error: 'Passwords do not match' });
    }

    let connection;
    try {
        connection = await pool.getConnection();

        const [existing] = await connection.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.render('register', { error: 'Email already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await connection.query(
            'INSERT INTO users (username, email, password, role, is_verified) VALUES (?, ?, ?, ?, ?)',
            [username, email, hashedPassword, 'user', 0]
        );

        res.redirect('/auth/customer-login');

    } catch (err) {
        console.error('Registration Error:', err);
        res.render('register', { error: 'A server error occurred' });
    } finally {
        if (connection) connection.release();
    }
});

//Login
router.post('/login', isNotAuthenticated, async (req, res) => {
    const { email, password, role, verification_code } = req.body;
    
    // Determine which page to show on error
    let template = 'customer-login';
    if (role === 'admin') template = 'admin-login';
    if (role === 'staff') template = 'staff-login';

    // ERROR HANDLING: 15-SECOND LOCKOUT
    if (!req.session.loginAttempts) req.session.loginAttempts = 0;

    if (req.session.loginAttempts >= 5) {
        const timePassed = Date.now() - (req.session.lastAttemptTime || 0);
        if (timePassed < 15000) {
            const remaining = Math.ceil((15000 - timePassed) / 1000);
            return res.render(template, {
                error: `Too many attempts. Please wait ${remaining} seconds.`,
                email: email || '',
                password: password || '',
                showVerificationInput: !!verification_code
            });
        } else {
            req.session.loginAttempts = 0; // Reset after wait time
        }
    }

    if (!email || !password) {
        return res.render(template, { error: 'All fields required', email: email || '', password: password || '', showVerificationInput: false });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        const [users] = await connection.query('SELECT * FROM users WHERE email = ? AND role = ?', [email, role]);

        if (users.length === 0) {
            req.session.loginAttempts++;
            req.session.lastAttemptTime = Date.now();
            return res.render(template, { error: 'Invalid email or password', email, password: '', showVerificationInput: false });
        }

        const user = users[0];
        const valid = await bcrypt.compare(password, user.password);

        if (!valid) {
            req.session.loginAttempts++;
            req.session.lastAttemptTime = Date.now();
            return res.render(template, { error: 'Invalid email or password', email, password: '', showVerificationInput: false });
        }

        // VERIFICATION (Admin & User only)
        if (role === 'admin' || role === 'user') {
            if (!verification_code) {
                const code = Math.floor(100000 + Math.random() * 900000).toString();
                const expires = new Date(Date.now() + 15 * 60 * 1000);

                await connection.query('DELETE FROM email_verification_codes WHERE user_id = ?', [user.user_id]);
                await connection.query('INSERT INTO email_verification_codes (user_id, code, expires_at) VALUES (?, ?, ?)', [user.user_id, code, expires]);

                const transporter = createTransporter();
                await transporter.sendMail({
                    from: `"H20ps Water" <${process.env.GMAIL_USER}>`,
                    to: user.email,
                    subject: 'Your Login Code',
                    html: `<h2>Your code: ${code}</h2>`
                });

                return res.render(template, {
                    error: 'Code sent to your email!',
                    email: user.email,
                    password: password,
                    showVerificationInput: true
                });
            }

            // Verify the code
            const [codes] = await connection.query(
                'SELECT * FROM email_verification_codes WHERE user_id = ? AND code = ? AND expires_at > NOW()',
                [user.user_id, verification_code]
            );

            if (codes.length === 0) {
                req.session.loginAttempts++;
                req.session.lastAttemptTime = Date.now();
                return res.render(template, { error: 'Invalid or expired code', email: user.email, password: password, showVerificationInput: true });
            }

            await connection.query('DELETE FROM email_verification_codes WHERE user_id = ?', [user.user_id]);
        }

        // LOGIN SUCCESS
        req.session.loginAttempts = 0;
        req.session.user = { id: user.user_id, username: user.username, role: user.role, email: user.email };

        // Precise Redirects
        if (user.role === 'admin') return res.redirect('/admin');
        if (user.role === 'staff') return res.redirect('/staff');
        return res.redirect('/');

    } catch (err) {
        console.error('Login Error:', err);
        return res.render(template, { error: 'A server error occurred', email: '', password: '', showVerificationInput: false });
    } finally {
        if (connection) connection.release();
    }
});

module.exports = router;