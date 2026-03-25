// Frontend API Helper Functions

// Place a customer order
async function placeOrder() {
    const fullName = document.querySelector('input[placeholder="Your Name"]').value;
    const productType = document.querySelector('select').value;
    const quantity = document.querySelector('input[type="number"]').value;
    const address = document.querySelector('textarea').value;

    if (!fullName || !productType || !quantity || !address) {
        alert('Please fill all fields');
        return;
    }

    try {
        const response = await fetch('/api/orders/place-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                fullName,
                productType,
                quantity: parseInt(quantity),
                address
            })
        });

        const data = await response.json();
        
        if (response.ok) {
            alert('Order placed successfully!');
            document.querySelector('form').reset();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to place order');
    }
}

// Staff place order
async function staffPlaceOrder() {
    const product = document.querySelector('#product').value;
    const quantity = document.querySelector('#quantity').value;

    if (!product || !quantity) {
        alert('Please fill all fields');
        return;
    }

    try {
        const response = await fetch('/api/staff/place-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                product,
                quantity: parseInt(quantity)
            })
        });

        const data = await response.json();
        
        if (response.ok) {
            alert('Order placed by staff!');
            loadOrders(); // Refresh orders table
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to place order');
    }
}

// Load all orders (for staff dashboard)
async function loadOrders() {
    try {
        const response = await fetch('/api/staff/orders');
        const orders = await response.json();
        
        const tbody = document.querySelector('#ordersTable');
        tbody.innerHTML = '';
        
        orders.forEach(order => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${order.order_id}</td>
                <td>${order.product}</td>
                <td>${order.quantity}</td>
                <td>${order.status}</td>
            `;
        });
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

//================== ADMIN FUNCTIONS ==================

// Load dashboard statistics
async function loadDashboard() {
    try {
        const response = await fetch('/api/admin/dashboard');
        const data = await response.json();
        
        document.querySelector('#totalOrders').textContent = data.totalOrders;
        document.querySelector('#totalRevenue').textContent = data.totalRevenue;
        document.querySelector('#activeStaff').textContent = data.activeStaff;
        document.querySelector('#productCount').textContent = data.productCount;
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Load sales data
async function loadSales() {
    try {
        const response = await fetch('/api/admin/sales');
        const orders = await response.json();
        
        const tbody = document.querySelector('#salesTable');
        tbody.innerHTML = '';
        
        orders.forEach(order => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${order.order_id}</td>
                <td>${order.product_type}</td>
                <td>${order.quantity}</td>
                <td>
                    <select onchange="updateOrderStatus(${order.order_id}, this.value)">
                        <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
                        <option value="In Progress" ${order.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                        <option value="Completed" ${order.status === 'Completed' ? 'selected' : ''}>Completed</option>
                        <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                </td>
                <td>${new Date(order.order_date).toLocaleDateString()}</td>
            `;
        });
    } catch (error) {
        console.error('Error loading sales:', error);
    }
}

// Update order status
async function updateOrderStatus(orderId, status) {
    try {
        const response = await fetch(`/api/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();
        if (response.ok) {
            alert('Order status updated');
            loadSales();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Load products
async function loadProducts() {
    try {
        const response = await fetch('/api/admin/products');
        const products = await response.json();
        
        const tbody = document.querySelector('#productTable');
        tbody.innerHTML = '';
        
        products.forEach(product => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${product.product_id}</td>
                <td>${product.product_name}</td>
                <td>₱<input type="number" value="${product.price}" style="width: 80px;"></td>
                <td>
                    <button onclick="updateProduct(${product.product_id}, this.parentElement.previousElementSibling.querySelector('input').value)">Update</button>
                </td>
            `;
        });
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// Update product
async function updateProduct(productId, price) {
    try {
        const response = await fetch(`/api/admin/products/${productId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ price: parseFloat(price) })
        });

        const data = await response.json();
        if (response.ok) {
            alert('Product updated');
            loadProducts();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Load staff
async function loadStaff() {
    try {
        const response = await fetch('/api/admin/staff');
        const staff = await response.json();
        
        const tbody = document.querySelector('#staffTable');
        tbody.innerHTML = '';
        
        staff.forEach(member => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${member.staff_id}</td>
                <td>${member.staff_name}</td>
                <td>${member.role}</td>
                <td>${member.status}</td>
                <td><button onclick="alert('Edit feature coming soon')">Edit</button></td>
            `;
        });
    } catch (error) {
        console.error('Error loading staff:', error);
    }
}

// Load staff on page initialization
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname === '/admin') {
        loadDashboard();
        loadSales();
        loadProducts();
        loadStaff();
    } else if (window.location.pathname === '/staff') {
        loadOrders();
    }
});
