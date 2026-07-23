const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize SQLite database
const dbPath = path.join(__dirname, 'properties.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database at', dbPath);
  }
});

// Database helper functions
const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Routes

// Get all properties with filters
app.get('/api/properties', async (req, res) => {
  try {
    const { type, search, minPrice, maxPrice, limit = 1000 } = req.query;
    let sql = 'SELECT * FROM properties WHERE 1=1';
    const params = [];

    if (type && type !== 'All') {
      sql += ' AND property_type = ?';
      params.push(type);
    }

    if (search) {
      sql += ' AND (project_name LIKE ? OR location LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (minPrice) {
      sql += ' AND price >= ?';
      params.push(parseFloat(minPrice));
    }

    if (maxPrice) {
      sql += ' AND price <= ?';
      params.push(parseFloat(maxPrice));
    }

    sql += ` LIMIT ?`;
    params.push(parseInt(limit));

    const properties = await dbAll(sql, params);
    res.json({ success: true, data: properties });
  } catch (error) {
    console.error('Error fetching properties:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get single property by ID
app.get('/api/properties/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const property = await dbGet('SELECT * FROM properties WHERE id = ?', [id]);
    
    if (!property) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    
    res.json({ success: true, data: property });
  } catch (error) {
    console.error('Error fetching property:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create new property (for future use)
app.post('/api/properties', async (req, res) => {
  try {
    const {
      project_name,
      property_type,
      bhk,
      price,
      price_cr,
      area_sqft,
      price_per_sqft,
      location,
      latitude,
      longitude,
    } = req.body;

    const sql = `
      INSERT INTO properties (
        project_name, property_type, bhk, price, price_cr,
        area_sqft, price_per_sqft, location, latitude, longitude
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await dbRun(sql, [
      project_name,
      property_type,
      bhk,
      price,
      price_cr,
      area_sqft,
      price_per_sqft,
      location,
      latitude,
      longitude,
    ]);

    res.json({ success: true, id: result.id });
  } catch (error) {
    console.error('Error creating property:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update property (for future use)
app.put('/api/properties/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const fields = Object.keys(updates)
      .filter(k => ['project_name', 'property_type', 'bhk', 'price', 'price_cr', 'area_sqft', 'price_per_sqft', 'location', 'latitude', 'longitude'].includes(k))
      .map(k => `${k} = ?`);
    
    const values = fields.map(f => updates[f.split(' = ')[0]]);
    values.push(id);

    if (fields.length === 0) {
      return res.json({ success: true, message: 'No fields to update' });
    }

    const sql = `UPDATE properties SET ${fields.join(', ')} WHERE id = ?`;
    await dbRun(sql, values);

    res.json({ success: true, message: 'Property updated' });
  } catch (error) {
    console.error('Error updating property:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete property (for future use)
app.delete('/api/properties/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await dbRun('DELETE FROM properties WHERE id = ?', [id]);
    res.json({ success: true, message: 'Property deleted' });
  } catch (error) {
    console.error('Error deleting property:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) console.error(err);
    console.log('Database connection closed');
    process.exit(0);
  });
});
