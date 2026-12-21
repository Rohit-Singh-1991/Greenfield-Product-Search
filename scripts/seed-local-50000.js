// Full deterministic assignment dataset: 50,000 generated Item rows + 7 fixtures.
// Destructive: replaces all documents in searchhub_catalog.products.
// Run only against a disposable local assignment database.
const collection = db.getCollection('products');
const generatedCount = 50000;
const batchSize = 1000;
const fixtures = [
  { _id: 'FIX-001', name: 'Alpha Drill', category: 'TOOLS', active: true, priceCents: 10000 },
  { _id: 'FIX-002', name: 'Alpha Drill', category: 'TOOLS', active: true, priceCents: 12000 },
  { _id: 'FIX-003', name: 'Alpha Driver', category: 'TOOLS', active: true, priceCents: 8500 },
  { _id: 'FIX-004', name: 'Alpha Hidden', category: 'TOOLS', active: false, priceCents: 9000 },
  { _id: 'FIX-005', name: 'A+B Adapter', category: 'ELECTRONICS', active: true, priceCents: 2500 },
  { _id: 'FIX-006', name: 'AB Adapter', category: 'ELECTRONICS', active: true, priceCents: 3000 },
  { _id: 'FIX-007', name: 'Alpha Notebook', category: 'OFFICE', active: true, priceCents: 1500 }
];
const prefixes = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Omega', 'Nova', 'Prime', 'Vertex', 'Eco', 'Smart'];
const products = [
  ['Cordless Drill', 'TOOLS'], ['Hammer', 'TOOLS'], ['Screwdriver Set', 'TOOLS'],
  ['Measuring Tape', 'TOOLS'], ['Wrench Kit', 'TOOLS'], ['Tool Box', 'TOOLS'],
  ['Desk Organizer', 'OFFICE'], ['Notebook', 'OFFICE'], ['Whiteboard', 'OFFICE'],
  ['Office Chair', 'OFFICE'], ['Paper Shredder', 'OFFICE'], ['File Cabinet', 'OFFICE'],
  ['USB Hub', 'ELECTRONICS'], ['Wireless Mouse', 'ELECTRONICS'], ['Mechanical Keyboard', 'ELECTRONICS'],
  ['Webcam', 'ELECTRONICS'], ['Monitor Stand', 'ELECTRONICS'], ['Bluetooth Speaker', 'ELECTRONICS']
];
collection.deleteMany({});
for (let offset = 0; offset < generatedCount; offset += batchSize) {
  const batch = [];
  const limit = Math.min(batchSize, generatedCount - offset);
  for (let i = 0; i < limit; i++) {
    const sequence = offset + i + 1;
    const prefix = prefixes[(sequence - 1) % prefixes.length];
    const product = products[Math.floor((sequence - 1) / prefixes.length) % products.length];
    const name = prefix + ' ' + product[0];
    batch.push({
      _id: 'LOAD-' + String(sequence).padStart(6, '0'),
      name,
      nameKey: name.trim().toLowerCase(),
      category: product[1],
      priceCents: 500 + ((sequence * 137) % 249500),
      active: sequence % 17 !== 0
    });
  }
  collection.insertMany(batch, { ordered: true });
}
collection.insertMany(fixtures.map(item => ({ ...item, nameKey: item.name.trim().toLowerCase() })));
printjson({
  total: collection.countDocuments({}),
  generated: collection.countDocuments({ _id: /^LOAD-/ }),
  fixtures: collection.countDocuments({ _id: /^FIX-/ }),
  active: collection.countDocuments({ active: true }),
  inactive: collection.countDocuments({ active: false })
});
