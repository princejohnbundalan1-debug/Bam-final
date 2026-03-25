// Routes for Staff Dashboard
const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { isStaff } = require('../middleware/auth');

// All staff routes require authentication
router.use(isStaff);

// Get all orders for staff dashboard
router.get('/orders', async (req, res) => {
    try {
        const connection = await pool.getConnection();

        const [orders] = await connection.query(
            `SELECT o.order_id, o.customer_name, p.product_name AS product_type,
                    o.quantity, o.address, o.status, o.order_date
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

// Staff place order
router.post('/orders/create', async (req, res) => {
    const { product_type, quantity, customer_name, address } = req.body;

    if (!product_type || !quantity || !customer_name || !address) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const connection = await pool.getConnection();

        // Get product ID
        const [productRows] = await connection.query(
            'SELECT product_id FROM products WHERE product_name = ?',
            [product_type]
        );
        if (productRows.length === 0) {
            connection.release();
            return res.status(400).json({ message: 'Invalid product' });
        }
        const productId = productRows[0].product_id;

        // Check if customer exists in users table
        const [userRows] = await connection.query(
            'SELECT user_id FROM users WHERE username = ?',
            [customer_name]
        );

        // If exists, assign user_id, else use NULL (safe with LEFT JOIN)
        const userId = userRows.length > 0 ? userRows[0].user_id : null;

        // Insert the order
        await connection.query(
            `INSERT INTO orders (user_id, customer_name, product_id, quantity, address, status, order_date)
            VALUES (?, ?, ?, ?, ?, 'Pending', NOW())`,
            [userId, customer_name, productId, quantity, address]
        );

        connection.release();
        res.status(201).json({ message: 'Order created successfully' });

    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error creating order' });
    }
});

// Update order status to completed
router.post('/orders/update-status', async (req, res) => {
    const { order_id, status } = req.body;

    if (!order_id) {
        return res.status(400).json({ message: 'Order ID is required' });
    }

    try {
        const connection = await pool.getConnection();
        
        const [result] = await connection.query(
            `UPDATE orders SET status = ? WHERE order_id = ?`,
            [status || 'Completed', order_id]
        );

        connection.release();

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.json({ message: 'Order status updated successfully' });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ message: 'Error updating order status' });
    }
});

// Staff place order
router.post('/orders/create', async (req, res) => {
    const { product_type, quantity, customer_name, address } = req.body;
    const staffUserId = req.session.user.id; // the staff who creates the order

    if (!product_type || !quantity || !customer_name || !address) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const connection = await pool.getConnection();

        // Get product ID
        const [productRows] = await connection.query(
            'SELECT product_id FROM products WHERE product_name = ?',
            [product_type]
        );
        if (productRows.length === 0) {
            connection.release();
            return res.status(400).json({ message: 'Invalid product' });
        }
        const productId = productRows[0].product_id;

        // Try to find registered user
        const [userRows] = await connection.query(
            'SELECT user_id FROM users WHERE username = ?',
            [customer_name]
        );
        const userId = userRows.length > 0 ? userRows[0].user_id : null;

        // Insert order
        await connection.query(
            `INSERT INTO orders (user_id, customer_name, product_id, quantity, address, status, order_date)
             VALUES (?, ?, ?, ?, ?, 'Pending', NOW())`,
            [userId, customer_name, productId, quantity, address]
        );

        connection.release();
        res.status(201).json({ message: 'Order created successfully' });

    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error creating order' });
    }
});

// Update staff status (online/offline/working)
router.post('/update-status', async (req, res) => {
    const { status } = req.body;
    const userId = req.session.user.id;

    if (!status || !['online', 'offline', 'working'].includes(status)) {
        return res.status(400).json({ message: 'Valid status is required (online/offline/working)' });
    }

    try {
        const connection = await pool.getConnection();

        const displayStatus = status.charAt(0).toUpperCase() + status.slice(1);
        const isWorking = status === 'working' ? 1 : 0;

        await connection.query(
            `UPDATE staff SET status = ?, is_working = ?, last_seen = NOW()
             WHERE user_id = ?`,
            [displayStatus, isWorking, userId]
        );

        connection.release();
        res.json({ 
            message: 'Status updated successfully',
            status: displayStatus,
            is_working: isWorking
        });
    } catch (error) {
        console.error('Error updating status:', error);
        res.status(500).json({ message: 'Error updating status' });
    }
});

// Get staff's own status
router.get('/my-status', async (req, res) => {
    const userId = req.session.user.id;

    try {
        const connection = await pool.getConnection();
        
        const [staffData] = await connection.query(
            `SELECT status, is_working, last_seen FROM staff WHERE user_id = ?`,
            [userId]
        );

        connection.release();

        if (staffData.length === 0) {
            return res.status(404).json({ message: 'Staff record not found' });
        }

        const staff = staffData[0];
        res.json({
            status: staff.status.toLowerCase(),
            is_working: Boolean(staff.is_working),
            last_seen: staff.last_seen
        });
    } catch (error) {
        console.error('Error fetching status:', error);
        res.status(500).json({ message: 'Error fetching status' });
    }
});

module.exports = router;