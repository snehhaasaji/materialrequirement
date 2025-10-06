const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const path = require('path');
const session = require('express-session');

const app = express();
const port = 3000;

// Database connection setup
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Sneha@2005',
    database: 'mrp_system'
});

db.connect(err => {
    if (err) {
        console.error('Error connecting to the database: ' + err.stack);
        return;
    }
    console.log('Connected to MySQL database as id ' + db.threadId);
});

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(session({
    secret: 'mrp-super-secret-key',
    resave: false,
    saveUninitialized: true
}));

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (req.session.isLoggedIn && req.session.isAdmin) {
        next();
    } else {
        res.redirect('/login');
    }
};

app.get('/', (req, res) => {
    res.render('login');
});

// Login route
app.get('/login', (req, res) => {
    res.render('login');
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const query = 'SELECT * FROM admin_users WHERE username = ?';
    db.query(query, [username], (err, results) => {
        if (err || results.length === 0) {
            return res.render('login', { error: 'Invalid username' });
        }
        const user = results[0];
        if (user.password_hash == password) {
            req.session.isLoggedIn = true;
            req.session.isAdmin = true;
            res.redirect('/dashboard');
        } else {
            return res.render('login', { error: 'Invalid password' });
        }
    });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// ----------------------------------------------------
// Main Dashboard and Page Routes
// ----------------------------------------------------
app.get('/dashboard', requireAuth, (req, res) => {
    res.render('dashboard');
});

app.get('/products', requireAuth, (req, res) => {
    db.query('SELECT * FROM products', (err, products) => {
        if (err) throw err;
        console.log('Products:', products);
        res.render('products', { products });
    });
});

app.get('/materials', requireAuth, (req, res) => {
    db.query('SELECT * FROM materials', (err, materials) => {
        if (err) throw err;
        res.render('materials', { materials });
    });
});

app.get('/bom', requireAuth, (req, res) => {
    const data = {};
    const queries = [
        'SELECT * FROM products',
        'SELECT * FROM materials',
        `SELECT bom.*, products.product_name AS product_name, materials.material_name AS material_name
         FROM bom
         JOIN products ON bom.product_id = products.product_id
         JOIN materials ON bom.material_id = materials.material_id`
    ];
    let completedQueries = 0;
    const queryData = (index) => {
        db.query(queries[index], (err, results) => {
            if (err) throw err;
            switch (index) {
                case 0: data.products = results; break;
                case 1: data.materials = results; break;
                case 2: data.boms = results; break;
            }
            completedQueries++;
            if (completedQueries === queries.length) {
                res.render('bom', { data });
            }
        });
    };
    for (let i = 0; i < queries.length; i++) {
        queryData(i);
    }
});

app.get('/mps', requireAuth, (req, res) => {
    const data = {};
    const queries = [
        'SELECT * FROM products',
        'SELECT mps.*, products.product_name AS product_name FROM mps JOIN products ON mps.product_id = products.product_id'
    ];
    let completedQueries = 0;
    const queryData = (index) => {
        db.query(queries[index], (err, results) => {
            if (err) throw err;
            switch (index) {
                case 0: data.products = results; break;
                case 1: data.mps = results; break;
            }
            completedQueries++;
            if (completedQueries === queries.length) {
                res.render('mps', { data });
            }
        });
    };
    for (let i = 0; i < queries.length; i++) {
        queryData(i);
    }
});

app.get('/mrp', requireAuth, (req, res) => {
    db.query(
        `SELECT mrp_results.*, materials.material_name AS material_name, mps.due_date AS mps_due_date
         FROM mrp_results
         JOIN materials ON mrp_results.material_id = materials.material_id
         JOIN mps ON mrp_results.mps_id = mps.mps_id`,
        (err, mrpResults) => {
            if (err) throw err;
            res.render('mrp_results', { mrpResults });
        }
    );
});

// ----------------------------------------------------
// CRUD Operations
// ----------------------------------------------------

// CRUD for Materials
app.post('/materials/add', requireAuth, (req, res) => {
    const { material_name, material_description, in_stock, lead_time } = req.body;
    const sql = 'INSERT INTO materials (material_name, material_description, in_stock, lead_time) VALUES (?, ?, ?, ?)';
    db.query(sql, [material_name, material_description, in_stock, lead_time], (err) => {
        if (err) throw err;
        res.redirect('/materials');
    });
});
app.post('/materials/update/:id', requireAuth, (req, res) => {
    const { material_name, material_description, in_stock, lead_time } = req.body;
    const sql = 'UPDATE materials SET material_name = ?, material_description = ?, in_stock = ?, lead_time = ? WHERE material_id = ?';
    db.query(sql, [material_name, material_description, in_stock, lead_time, req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/materials');
    });
});
app.post('/materials/delete/:id', requireAuth, (req, res) => {
    const sql = 'DELETE FROM materials WHERE material_id = ?';
    db.query(sql, [req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/materials');
    });
});

// CRUD for Products
app.post('/products/add', requireAuth, (req, res) => {
    const { product_name, product_description, in_stock } = req.body;
    const sql = 'INSERT INTO products (product_name, product_description, in_stock) VALUES (?, ?, ?)';
    db.query(sql, [product_name, product_description, in_stock], (err) => {
        if (err) throw err;
        res.redirect('/products');
    });
});
app.post('/products/update/:id', requireAuth, (req, res) => {
    const { product_name, product_description, in_stock } = req.body;
    const sql = 'UPDATE products SET product_name = ?, product_description = ?, in_stock = ? WHERE product_id = ?';
    db.query(sql, [product_name, product_description, in_stock, req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/products');
    });
});
app.post('/products/delete/:id', requireAuth, (req, res) => {
    const sql = 'DELETE FROM products WHERE product_id = ?';
    db.query(sql, [req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/products');
    });
});

// CRUD for BOM
app.post('/bom/add', requireAuth, (req, res) => {
    const { product_id, material_id, quantity_required } = req.body;
    const sql = 'INSERT INTO bom (product_id, material_id, quantity_required) VALUES (?, ?, ?)';
    db.query(sql, [product_id, material_id, quantity_required], (err) => {
        if (err) throw err;
        res.redirect('/bom');
    });
});
app.post('/bom/update/:id', requireAuth, (req, res) => {
    const { product_id, material_id, quantity_required } = req.body;
    const sql = 'UPDATE bom SET product_id = ?, material_id = ?, quantity_required = ? WHERE bom_id = ?';
    db.query(sql, [product_id, material_id, quantity_required, req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/bom');
    });
});
app.post('/bom/delete/:id', requireAuth, (req, res) => {
    const sql = 'DELETE FROM bom WHERE bom_id = ?';
    db.query(sql, [req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/bom');
    });
});

// CRUD for MPS
app.post('/mps/add', requireAuth, (req, res) => {
    const { product_id, due_date, quantity_to_produce } = req.body;
    const sql = 'INSERT INTO mps (product_id, due_date, quantity_to_produce) VALUES (?, ?, ?)';
    db.query(sql, [product_id, due_date, quantity_to_produce], (err) => {
        if (err) throw err;
        res.redirect('/mps');
    });
});
app.post('/mps/update/:id', requireAuth, (req, res) => {
    const { product_id, due_date, quantity_to_produce } = req.body;
    const sql = 'UPDATE mps SET product_id = ?, due_date = ?, quantity_to_produce = ? WHERE mps_id = ?';
    db.query(sql, [product_id, due_date, quantity_to_produce, req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/mps');
    });
});
app.post('/mps/delete/:id', requireAuth, (req, res) => {
    const sql = 'DELETE FROM mps WHERE mps_id = ?';
    db.query(sql, [req.params.id], (err) => {
        if (err) throw err;
        res.redirect('/mps');
    });
});

// ----------------------------------------------------
// MRP Calculation Logic
// ----------------------------------------------------
app.post('/mrp/run', requireAuth, (req, res) => {
    db.query('DELETE FROM mrp_results', (err) => {
        if (err) throw err;

        db.query('SELECT * FROM mps', (err, mpsResults) => {
            if (err) throw err;

            let calculations = [];
            if (mpsResults.length === 0) {
                return res.redirect('/mrp');
            }

            let completedBomQueries = 0;
            mpsResults.forEach(mpsEntry => {
                db.query('SELECT * FROM bom WHERE product_id = ?', [mpsEntry.product_id], (err, bomResults) => {
                    if (err) throw err;

                    let completedMaterialQueries = 0;
                    if (bomResults.length === 0) {
                        completedBomQueries++;
                        if (completedBomQueries === mpsResults.length) {
                            if (calculations.length > 0) {
                                const sql = 'INSERT INTO mrp_results (mps_id, material_id, net_requirements, planned_order_release) VALUES ?';
                                db.query(sql, [calculations], (err) => {
                                    if (err) throw err;
                                    res.redirect('/mrp');
                                });
                            } else {
                                res.redirect('/mrp');
                            }
                        }
                    }

                    bomResults.forEach(bomEntry => {
                        const gross_req = mpsEntry.quantity_to_produce * bomEntry.quantity_required;

                        db.query('SELECT in_stock, lead_time FROM materials WHERE material_id = ?', [bomEntry.material_id], (err, materialResult) => {
                            if (err) throw err;
                            const current_stock = materialResult[0].in_stock;
                            const lead_time = materialResult[0].lead_time;

                            const net_req = Math.max(0, gross_req - current_stock);

                            const due_date = new Date(mpsEntry.due_date);
                            const release_date = new Date(due_date);
                            release_date.setDate(due_date.getDate() - lead_time);

                            calculations.push([mpsEntry.mps_id, bomEntry.material_id, net_req, release_date.toISOString().slice(0, 10)]);

                            completedMaterialQueries++;
                            if (completedMaterialQueries === bomResults.length) {
                                completedBomQueries++;
                                if (completedBomQueries === mpsResults.length) {
                                    if (calculations.length > 0) {
                                        const sql = 'INSERT INTO mrp_results (mps_id, material_id, net_requirements, planned_order_release) VALUES ?';
                                        db.query(sql, [calculations], (err) => {
                                            if (err) throw err;
                                            res.redirect('/mrp');
                                        });
                                    } else {
                                        res.redirect('/mrp');
                                    }
                                }
                            }
                        });
                    });
                });
            });
        });
    });
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});