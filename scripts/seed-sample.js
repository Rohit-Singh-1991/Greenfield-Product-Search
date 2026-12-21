// Optional local smoke-test data. These rows are deliberately not the assignment fixtures.
const products = [
  ['SAMPLE-001', 'Alpha Cordless Drill', 'TOOLS', 10000, true],
  ['SAMPLE-002', 'Alpha Drill Bit Set', 'TOOLS', 2500, true],
  ['SAMPLE-003', 'Beta Claw Hammer', 'TOOLS', 1800, true],
  ['SAMPLE-004', 'Alpha Desk Organizer', 'OFFICE', 2100, true],
  ['SAMPLE-005', 'Alpha Notebook', 'OFFICE', 650, true],
  ['SAMPLE-006', 'Gamma Whiteboard', 'OFFICE', 3400, false],
  ['SAMPLE-007', 'Alpha USB Hub', 'ELECTRONICS', 3200, true],
  ['SAMPLE-008', 'Alpha Wireless Mouse', 'ELECTRONICS', 2200, true],
  ['SAMPLE-009', 'Beta Keyboard', 'ELECTRONICS', 4900, true],
  ['SAMPLE-010', 'A+B Adapter', 'ELECTRONICS', 1500, true],
  ['SAMPLE-011', 'AB Adapter', 'ELECTRONICS', 1700, true]
];

const collection = db.getCollection('products');
if (collection.countDocuments({ _id: /^SAMPLE-/ }) > 0) {
  print('Sample rows already exist. No changes made.');
} else {
  collection.insertMany(products.map(([id, name, category, priceCents, active]) => ({
    _id: id,
    name,
    nameKey: name.trim().toLowerCase(),
    category,
    priceCents,
    active
  })));
  print('Inserted ' + products.length + ' local smoke-test products.');
}