# H20ps Water Refilling Station - Setup Guide

## Project Overview
H20ps is a complete water refilling station management system with:
- Customer Order Management
- Staff Dashboard
- Admin Dashboard & Analytics

## Project Structure
```
capstone11/
├── app.js                 # Main Express server
├── package.json           # Dependencies
├── .env                   # Environment variables
├── database_setup.sql     # MySQL database setup
├── config/
│   └── db.js            # Database connection
├── routes/
│   ├── index.js         # Public pages routes
│   ├── orders.js        # Order management routes
│   ├── admin.js         # Admin dashboard routes
│   └── staff.js         # Staff dashboard routes
├── views/
│   ├── index.ejs        # Homepage
│   ├── order.ejs        # Order page
│   ├── admin.ejs        # Admin dashboard
│   └── staff.ejs        # Staff dashboard
└── public/
    ├── index.css, order.css, admin.css, staff.css
    └── img/             # Images folder
```

## Setup Instructions

### 1. Start XAMPP
- Open XAMPP Control Panel
- Start **Apache** and **MySQL** services

### 2. Create the Database
- Go to `http://localhost/phpmyadmin`
- Create a new database named `h20ps_db`
- **OR** Import the SQL file:
  - In PhpMyAdmin, go to Import tab
  - Upload `database_setup.sql`
  - Click Import

### 3. Install Node Dependencies
```bash
# Navigate to project folder
cd c:\Users\Toshiba\Desktop\capstone11

# Install all packages
npm install
```

### 4. Run the Server
```bash
# Development mode (auto-restart on changes)
npm run dev

# Or production mode
npm start
```

### 5. Access the Application
- **Homepage**: `http://localhost:3000/`
- **Order Page**: `http://localhost:3000/order`
- **Admin Dashboard**: `http://localhost:3000/admin`
- **Staff Dashboard**: `http://localhost:3000/staff`

## API Endpoints

### Public Routes
- `GET /` - Homepage
- `GET /order` - Order page

### Order API (`/api/orders`)
- `GET /orders` - Get all orders
- `POST /place-order` - Place new order
- `GET /orders/:id` - Get single order

### Admin API (`/api/admin`)
- `GET /dashboard` - Dashboard stats
- `GET /sales` - All sales/orders
- `GET /products` - All products
- `POST /products` - Add new product
- `PUT /products/:id` - Update product price
- `GET /staff` - All staff
- `POST /staff` - Add new staff
- `PUT /orders/:id/status` - Update order status

### Staff API (`/api/staff`)
- `GET /orders` - View orders
- `POST /place-order` - Staff place order

## Database Tables

### products
- product_id (INT, PRIMARY KEY)
- product_name (VARCHAR)
- price (DECIMAL)

### orders
- order_id (INT, PRIMARY KEY)
- customer_name (VARCHAR)
- product_type (VARCHAR)
- quantity (INT)
- address (VARCHAR)
- status (ENUM: Pending, In Progress, Completed, Cancelled)
- order_date (TIMESTAMP)

### staff
- staff_id (INT, PRIMARY KEY)
- staff_name (VARCHAR)
- role (VARCHAR)
- status (ENUM: Active, Inactive)

## File Descriptions

### app.js
Main server file that:
- Sets up Express server
- Configures EJS view engine
- Mounts all routes
- Handles errors

### config/db.js
Database connection pool using mysql2/promise:
- Connects to XAMPP MySQL
- Tests connection on startup
- Exports connection pool for queries

### routes/index.js
Renders static pages (homepage, dashboards)

### routes/orders.js
Handles customer orders:
- Place orders
- View orders
- Get order details

### routes/admin.js
Admin functionality:
- Dashboard statistics
- Sales monitoring
- Product management
- Staff management

### routes/staff.js
Staff dashboard:
- View orders
- Place internal orders

## Troubleshooting

**MySQL Connection Error?**
- Ensure MySQL is running in XAMPP
- Check credentials in `config/db.js`
- Verify database `h20ps_db` exists

**Module not found?**
- Run `npm install` again
- Delete `node_modules` folder and reinstall

**Port 3000 in use?**
- Change PORT in `.env` file
- Or kill the process using port 3000

**Database not created?**
- Manually import `database_setup.sql` via PhpMyAdmin

## Next Steps
1. Update EJS views to call the API endpoints
2. Add client-side JavaScript for form submissions
3. Implement authentication/login system
4. Add delivery tracking features
5. Integrate payment gateway
