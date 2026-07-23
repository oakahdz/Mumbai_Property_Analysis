const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'properties.db');

// Remove existing database if it exists
if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
  console.log('Existing database removed');
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error creating database:', err);
    process.exit(1);
  }
  console.log('Database created successfully');
});

// Create properties table
const createTableSQL = `
  CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_name TEXT NOT NULL,
    property_type TEXT NOT NULL,
    bhk TEXT,
    price REAL NOT NULL,
    price_cr REAL,
    area_sqft REAL,
    price_per_sqft REAL,
    location TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_property_type ON properties(property_type);
  CREATE INDEX IF NOT EXISTS idx_location ON properties(location);
  CREATE INDEX IF NOT EXISTS idx_price ON properties(price);
`;

db.exec(createTableSQL, (err) => {
  if (err) {
    console.error('Error creating table:', err);
    process.exit(1);
  }
  console.log('Table created successfully');
  loadData();
});

// Load JSON data into database
function loadData() {
  const dataDir = path.join(__dirname, '../src/data');
  const dataFiles = [
    'properties_ready_for_heatmap.json',
    'properties_flat_geocoded.json',
    'commercial_properties_geocoded.json',
  ];

  let totalInserted = 0;

  dataFiles.forEach((file) => {
    const filePath = path.join(dataDir, file);
    
    try {
      const jsonData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const properties = jsonData.data?.properties || [];

      properties.forEach((prop) => {
        const sql = `
          INSERT INTO properties (
            project_name, property_type, bhk, price, price_cr,
            area_sqft, price_per_sqft, location, latitude, longitude
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.run(
          sql,
          [
            prop.project_name,
            prop.property_type,
            prop.bhk || null,
            prop.price,
            prop.price_cr,
            prop.area_sqft,
            prop.price_per_sqft,
            prop.location,
            prop.latitude,
            prop.longitude,
          ],
          (err) => {
            if (err) {
              console.error(`Error inserting property from ${file}:`, err);
            }
          }
        );

        totalInserted++;
      });

      console.log(`Loaded ${properties.length} properties from ${file}`);
    } catch (error) {
      console.error(`Error reading ${file}:`, error);
    }
  });

  // Verify data loaded after a short delay
  setTimeout(() => {
    db.get('SELECT COUNT(*) as count FROM properties', (err, row) => {
      if (err) {
        console.error('Error counting properties:', err);
      } else {
        console.log(`\n✓ Database migration complete!`);
        console.log(`✓ Total properties in database: ${row.count}`);
      }
      db.close();
    });
  }, 500);
}
