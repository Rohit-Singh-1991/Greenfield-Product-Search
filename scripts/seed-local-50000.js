// Deterministic local development dataset for SearchHub.
// Creates exactly 50,000 documents in searchhub_catalog.products while preserving
// any non-LOAD records already in the collection (including the 11 smoke-test rows).
// Re-running this script replaces only records whose _id starts with "LOAD-".

const targetCount = 50000;
const batchSize = 1000;
const collection = db.getCollection('products');

collection.deleteMany({ _id: /^LOAD-/ });
collection.deleteOne({ name: 'Test Product' });

const existingCount = collection.countDocuments({});
if (existingCount > targetCount) {
  print('Existing non-LOAD records: ' + existingCount);
  print('No generated records inserted because the collection already exceeds ' + targetCount + '.');
} else {
  const prefixes = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Omega', 'Nova', 'Prime', 'Vertex', 'Eco', 'Smart'];
  const products = [
    ['Cordless Drill', 'TOOLS'], ['Hammer', 'TOOLS'], ['Screwdriver Set', 'TOOLS'],
    ['Measuring Tape', 'TOOLS'], ['Wrench Kit', 'TOOLS'], ['Tool Box', 'TOOLS'],
    ['Desk Organizer', 'OFFICE'], ['Notebook', 'OFFICE'], ['Whiteboard', 'OFFICE'],
    ['Office Chair', 'OFFICE'], ['Paper Shredder', 'OFFICE'], ['File Cabinet', 'OFFICE'],
    ['USB Hub', 'ELECTRONICS'], ['Wireless Mouse', 'ELECTRONICS'], ['Mechanical Keyboard', 'ELECTRONICS'],
    ['Webcam', 'ELECTRONICS'], ['Monitor Stand', 'ELECTRONICS'], ['Bluetooth Speaker', 'ELECTRONICS']
  ];

  const needed = targetCount - existingCount;
  let inserted = 0;

  while (inserted < needed) {
    const batch = [];
    const count = Math.min(batchSize, needed - inserted);

    for (let i = 0; i < count; i++) {
      const sequence = inserted + i + 1;
      const prefix = prefixes[(sequence - 1) % prefixes.length];
      const product = products[Math.floor((sequence - 1) / prefixes.length) % products.length];
      const name = prefix + ' ' + product[0];
      const category = product[1];

      batch.push({
        _id: 'LOAD-' + String(sequence).padStart(6, '0'),
        name: name,
        nameKey: name.trim().toLowerCase(),
        category: category,
        priceCents: 500 + ((sequence * 137) % 249500),
        active: sequence % 17 !== 0
      });
    }

    collection.insertMany(batch, { ordered: true });
    inserted += count;
  }

  print('Inserted ' + inserted + ' deterministic local products.');
}

print('Final products count: ' + collection.countDocuments({}));
