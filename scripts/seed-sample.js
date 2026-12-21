const products = [
  ['FIX-001', 'Alpha Drill', 'TOOLS', 10000, true],
  ['FIX-002', 'Alpha Driver Set', 'TOOLS', 4500, true],
  ['FIX-003', 'Alpha Work Gloves', 'TOOLS', 1200, true],
  ['FIX-004', 'Beta Hammer', 'TOOLS', 2500, true],
  ['FIX-005', 'Gamma Measuring Tape', 'TOOLS', 900, false],
  ['FIX-006', 'Alpha Desk Organizer', 'OFFICE', 1800, true],
  ['FIX-007', 'Alpha Notebook', 'OFFICE', 500, true],
  ['FIX-008', 'Beta Filing Tray', 'OFFICE', 1400, true],
  ['FIX-009', 'Gamma Whiteboard', 'OFFICE', 3200, true],
  ['FIX-010', 'Alpha USB Hub', 'ELECTRONICS', 3500, true],
  ['FIX-011', 'Alpha Wireless Mouse', 'ELECTRONICS', 2200, true],
  ['FIX-012', 'Beta Keyboard', 'ELECTRONICS', 4900, true],
  ['FIX-013', 'Gamma Monitor Stand', 'ELECTRONICS', 2800, false],
  ['FIX-014', 'Delta Webcam', 'ELECTRONICS', 5200, true],
  ['FIX-015', 'Delta Stapler', 'OFFICE', 650, true]
];

const collection = db.getCollection('products');
if (collection.countDocuments({ _id: /^FIX-/ }) > 0) {
  print('Sample products already exist. No changes made.');
} else {
  collection.insertMany(products.map(([id, name, category, priceCents, active]) => ({
    _id: id,
    name,
    nameKey: name.trim().toLowerCase(),
    category,
    priceCents,
    active
  })));
  print('Inserted ' + products.length + ' sample products.');
}
