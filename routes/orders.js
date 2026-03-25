// Route for Customer Order Management
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Get all orders for display
router.get('/', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [orders] = await connection.query(
            `SELECT order_id, customer_name, product_type, quantity, address, status, order_date 
             FROM orders ORDER BY order_date DESC`
        );
        connection.release();
        res.json(orders);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error fetching orders' });
    }
});

// Get all orders for display (legacy endpoint)
router.get('/orders', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [orders] = await connection.query(
            `SELECT order_id, customer_name, product_type, quantity, address, status, order_date
             FROM orders ORDER BY order_date DESC`
        );
        connection.release();
        res.json(orders);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error fetching orders' });
    }
});

// Place a new order
router.post('/place-order', async (req, res) => {
    const { fullName, productType, quantity, address } = req.body;

    if (!fullName || !productType || !quantity || !address) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const connection = await pool.getConnection();

        // Must be logged in
        if (!req.session.user) {
            connection.release();
            return res.status(401).json({ message: 'Please login first' });
        }

        const userId = req.session.user.id;

        // Get product_id
        const [productRows] = await connection.query(
            'SELECT product_id FROM products WHERE product_name = ?',
            [productType]
        );

        if (productRows.length === 0) {
            connection.release();
            return res.status(400).json({ message: 'Invalid product selected' });
        }

        const productId = productRows[0].product_id;

        // INSERT with customer_name and address
        await connection.query(
            `INSERT INTO orders (user_id, customer_name, product_id, quantity, address, status, order_date)
             VALUES (?, ?, ?, ?, ?, 'Pending', NOW())`,
            [userId, fullName, productId, quantity, address]
        );

        connection.release();
        res.status(201).json({ message: 'Order placed successfully' });

    } catch (error) {
        console.error('Error placing order:', error);
        res.status(500).json({ message: 'Error placing order' });
    }
});

// Create order (for staff/admin)
router.post('/create', async (req, res) => {
    const { product_type, quantity, customer_name, address } = req.body;

    if (!product_type || !quantity || !customer_name || !address) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const connection = await pool.getConnection();
        const [result] = await connection.query(
            `INSERT INTO orders (customer_name, product_type, quantity, address, status) 
             VALUES (?, ?, ?, ?, 'Pending')`,
            [customer_name, product_type, quantity, address]
        );
        connection.release();
        res.status(201).json({ 
            message: 'Order created successfully',
            orderId: result.insertId
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error creating order' });
    }
});

// Get single order by ID
router.get('/orders/:id', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [order] = await connection.query(
            `SELECT * FROM orders WHERE order_id = ?`,
            [req.params.id]
        );
        connection.release();
        
        if (order.length === 0) {
            return res.status(404).json({ message: 'Order not found' });
        }
        
        res.json(order[0]);
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ message: 'Error fetching order' });
    }
});

module.exports = router;
