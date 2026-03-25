// middleware/auth.js

// Check if user is authenticated
const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.user) {
        next();
    } else {
        res.redirect('/auth/login-landing'); // updated to landing page
    }
};

// Check if user is admin
const isAdmin = (req, res, next) => {
    if (req.session && req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        res.status(403).render('404', { message: 'Access Denied: Admin Only' });
    }
};

// Check if user is staff
const isStaff = (req, res, next) => {
    if (req.session && req.session.user && (req.session.user.role === 'staff' || req.session.user.role === 'admin')) {
        next();
    } else {
        res.status(403).render('404', { message: 'Access Denied: Staff Only' });
    }
};

// Redirect if already logged in
const isNotAuthenticated = (req, res, next) => {
    if (req.session && req.session.user) {
        // Redirect based on role
        if (req.session.user.role === 'admin') {
            res.redirect('/admin');
        } else if (req.session.user.role === 'staff') {
            res.redirect('/staff');
        } else {
            res.redirect('/');
        }
    } else {
        next();
    }
};

module.exports = {
    isAuthenticated,
    isAdmin,
    isStaff,
    isNotAuthenticated
};