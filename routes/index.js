// Routes for Public Pages
const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin, isStaff } = require('../middleware/auth');

// Serve homepage / customer dashboard
router.get('/', isAuthenticated, (req, res) => {
    // Only customers (role === 'user') can access
    if (req.session.user.role === 'user') {
        res.render('index', { user: req.session.user });
    } else {
        res.render('404', { message: 'This page is for customers only' });
    }
});

// Serve order page
router.get('/order', isAuthenticated, (req, res) => {
    if (req.session.user.role === 'user') {
        res.render('order', { user: req.session.user });
    } else {
        res.render('404', { message: 'This page is for customers only' });
    }
});

// Serve admin dashboard
router.get('/admin', isAdmin, (req, res) => {
    res.render('admin', { user: req.session.user });
});

// Serve staff dashboard
router.get('/staff', isStaff, (req, res) => {
    res.render('staff', { user: req.session.user });
});

module.exports = router;
