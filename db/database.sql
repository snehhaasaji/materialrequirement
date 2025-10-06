-- Create the database
DROP DATABASE IF EXISTS mrp_system;
CREATE DATABASE mrp_system;
USE mrp_system;

-- Products Table
CREATE TABLE products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(255) NOT NULL,
    product_description TEXT,
    in_stock INT NOT NULL DEFAULT 0
);

-- Materials Table
CREATE TABLE materials (
    material_id INT AUTO_INCREMENT PRIMARY KEY,
    material_name VARCHAR(255) NOT NULL,
    material_description TEXT,
    in_stock INT NOT NULL DEFAULT 0,
    lead_time INT NOT NULL
);

-- Bill of Materials (BOM) Table
CREATE TABLE bom (
    bom_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT,
    material_id INT,
    quantity_required INT NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(product_id),
    FOREIGN KEY (material_id) REFERENCES materials(material_id)
);

-- Master Production Schedule (MPS) Table
CREATE TABLE mps (
    mps_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT,
    due_date DATE NOT NULL,
    quantity_to_produce INT NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);

-- Admin Users Table
CREATE TABLE admin_users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);


CREATE TABLE mrp_results (
    mrp_id INT AUTO_INCREMENT PRIMARY KEY,
    mps_id INT,
    material_id INT,
    net_requirements INT,
    planned_order_release DATE,
    FOREIGN KEY (mps_id) REFERENCES mps(mps_id),
    FOREIGN KEY (material_id) REFERENCES materials(material_id)
);


INSERT INTO admin_users (username, password_hash) VALUES ('admin', '123');
-- Insert dummy data into products
INSERT INTO products (product_name, in_stock) VALUES
('Saree', 10),
('Shirt', 5),
('Pant', 15);

-- Insert dummy data into materials
INSERT INTO materials (material_id,material_name, in_stock, lead_time) VALUES
(1,'Cotton', 20, 7),
(2,'Silk', 50, 3),
(3,'Velvet', 30, 5),
(4,'Polyester', 10, 10),
(5,'Polycotton', 25, 4);

-- Insert dummy data into bom
-- Saree (product_id: 1) requires...
INSERT INTO bom (product_id, material_id, quantity_required) VALUES
(1, 1, 1),  -- 1 Cotton
(1, 2, 2),  -- 2 Silk
(1, 3, 1),  -- 1 Velvet
(1, 4, 1);  -- 1 Polyester

-- Shirt (product_id: 2) requires...
INSERT INTO bom (product_id, material_id, quantity_required) VALUES
(2, 1, 1),
(2, 2, 2),
(2, 3, 1),
(2, 5, 1); -- 1 polycotton

-- Pant (product_id: 3) requires...
INSERT INTO bom (product_id, material_id, quantity_required) VALUES
(3, 1, 1),
(3, 2, 2),
(3, 3, 1),
(3, 5, 1);

-- Insert dummy data into mps
INSERT INTO mps (product_id, due_date, quantity_to_produce) VALUES
(1, '2023-11-20', 50),
(2, '2023-11-25', 30),
(3, '2023-12-01', 25);
