const mysql = require('mysql2/promise');
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'h20ps_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});
pool.getConnection()
    .then(connection => {
        console.log('✓ MySQL Connected Successfully');
        connection.release();
    })
    .catch(error => {
        console.error('✗ MySQL Connection Failed:', error.message);
    });

module.exports = pool;
