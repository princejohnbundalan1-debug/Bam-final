// routes/admin.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { isAdmin } = require('../middleware/auth');

// Protect all admin routes
router.use(isAdmin);

// ================= DASHBOARD OVERVIEW =================
router.get('/dashboard', async (req, res) => {
    try {
        const connection = await pool.getConnection();

        // Total orders
        const [[{ totalOrders }]] = await connection.query(
            `SELECT COUNT(*) as totalOrders FROM orders`
        );

        // Total revenue (join orders and products)
        const [[{ totalRevenue }]] = await connection.query(
            `SELECT COALESCE(SUM(p.price * o.quantity), 0) AS totalRevenue
             FROM orders o
             LEFT JOIN products p ON o.product_id = p.product_id`
        );

        // Active staff
        const [[{ activeStaff }]] = await connection.query(
            `SELECT COUNT(*) as activeStaff FROM staff WHERE status IN ('Online', 'Active')`
        );

        // Product count
        const [[{ productCount }]] = await connection.query(
            `SELECT COUNT(*) as productCount FROM products`
        );

        connection.release();

        res.json({
            totalOrders,
            totalRevenue: parseFloat(totalRevenue).toFixed(2),
            activeStaff,
            productCount
        });
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        res.status(500).json({ message: 'Error fetching dashboard data' });
    }
});

// ================= ADMIN ORDERS / SALES =================
router.get('/orders', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [orders] = await connection.query(
            `SELECT o.order_id, o.customer_name, o.address,
                    o.quantity, o.status, o.order_date,
                    p.product_name
             FROM orders o
             LEFT JOIN products p ON o.product_id = p.product_id
             ORDER BY o.order_date DESC`
        );
        connection.release();
        res.json(orders);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error fetching orders' });
    }
});

// ================= PRODUCTS =================
router.get('/products', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [products] = await connection.query(
            `SELECT product_id, product_name, price FROM products`
        );
        connection.release();
        res.json(products);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ message: 'Error fetching products' });
    }
});

router.post('/products', async (req, res) => {
    const { productName, price } = req.body;

    if (!productName || !price) {
        return res.status(400).json({ message: 'Product name and price are required' });
    }

    try {
        const connection = await pool.getConnection();
        await connection.query(
            `INSERT INTO products (product_name, price) VALUES (?, ?)`,
            [productName, price]
        );
        connection.release();
        res.status(201).json({ message: 'Product added successfully' });
    } catch (error) {
        console.error('Error adding product:', error);
        res.status(500).json({ message: 'Error adding product' });
    }
});

router.put('/products/:id', async (req, res) => {
    const { price } = req.body;

    if (!price || price < 0) {
        return res.status(400).json({ message: 'Valid price is required' });
    }

    try {
        const connection = await pool.getConnection();
        await connection.query(
            `UPDATE products SET price = ? WHERE product_id = ?`,
            [price, req.params.id]
        );
        connection.release();
        res.json({ message: 'Product updated successfully' });
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({ message: 'Error updating product' });
    }
});

// ================= STAFF MANAGEMENT =================
router.get('/staff', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [staff] = await connection.query(
            `SELECT s.staff_id, s.staff_name, s.role, s.status, s.is_working, s.last_seen, u.email
            FROM staff s
            LEFT JOIN users u ON s.user_id = u.user_id
            ORDER BY s.created_at DESC`
        );
        connection.release();
        res.json(staff);
    } catch (error) {
        console.error('Error fetching staff:', error);
        res.status(500).json({ message: 'Error fetching staff' });
    }
});

// Staff monitoring (for admin dashboard)
router.get('/staff-monitoring', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [staff] = await connection.query(
            `SELECT s.staff_id, s.staff_name, s.role, s.status, s.is_working, s.last_seen, s.shift_start, s.shift_end
            FROM staff s
            ORDER BY s.status DESC, s.staff_name ASC`
        );
        connection.release();
        res.json(staff);
    } catch (error) {
        console.error('Error fetching staff monitoring:', error);
        res.status(500).json({ message: 'Error fetching staff monitoring' });
    }
});

// Add new staff member
router.post('/add-staff', async (req, res) => {
    const { staffName, staffEmail, staffPassword, staffRole } = req.body;

    if (!staffName || !staffEmail || !staffPassword || !staffRole) {
        return res.status(400).json({ message: 'All staff fields are required' });
    }

    if (staffPassword.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    try {
        const connection = await pool.getConnection();

        // Check if email exists
        const [existingUser] = await connection.query(
            'SELECT email FROM users WHERE email = ?',
            [staffEmail]
        );
        if (existingUser.length > 0) {
            connection.release();
            return res.status(400).json({ message: 'Email already in use' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(staffPassword, 10);

        // Insert into users
        const [result] = await connection.query(
            'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
            [staffName, staffEmail, hashedPassword, 'staff']
        );
        const userId = result.insertId;

        // Insert into staff
        await connection.query(
            `INSERT INTO staff (user_id, staff_name, role, status, is_working) VALUES (?, ?, ?, 'Online', 0)`,
            [userId, staffName, staffRole]
        );

        connection.release();

        res.status(201).json({
            message: 'Staff member added successfully',
            staff: {
                staff_name: staffName,
                email: staffEmail,
                role: staffRole
            }
        });
    } catch (error) {
        console.error('Error adding staff:', error);
        res.status(500).json({ message: 'Error adding staff: ' + error.message });
    }
});

// Update order status (admin)
router.put('/orders/:id/status', async (req, res) => {
    const { status } = req.body;
    if (!status) return res.status(400).json({ message: 'Status is required' });

    try {
        const connection = await pool.getConnection();
        await connection.query(
            `UPDATE orders SET status = ? WHERE order_id = ?`,
            [status, req.params.id]
        );
        connection.release();
        res.json({ message: 'Order status updated successfully' });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ message: 'Error updating order status' });
    }
});

module.exports = router;