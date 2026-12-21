// Run against the disposable assignment database after seeding 50,000 rows
// and starting the backend once so Spring Data can create the declared indexes.
//
// Example:
// mongosh "mongodb://localhost:27017/searchhub_catalog" --quiet --file scripts/explain-search.mongosh.js

const expectedDocuments = 50007;
const collection = db.getCollection('products');
const totalDocuments = collection.countDocuments({});
const generatedDocuments = collection.countDocuments({ _id: /^LOAD-/ });
const fixtureDocuments = collection.countDocuments({ _id: /^FIX-/ });

if (totalDocuments !== expectedDocuments || generatedDocuments !== 50000 || fixtureDocuments !== 7) {
  throw new Error(
    `Expected 50,007 documents (50,000 generated + 7 fixtures); found ${totalDocuments} total, ${generatedDocuments} generated, ${fixtureDocuments} fixtures.`
  );
}

function stageNames(value) {
  if (!value || typeof value !== 'object') return [];
  const ownStage = typeof value.stage === 'string' ? [value.stage] : [];
  return ownStage.concat(...Object.values(value).map(stageNames));
}

function summarizeExplain(explain) {
  // MongoDB returns an array of pipeline stages for some aggregation explain
  // shapes, but find/count explain responses may expose stages differently.
  const pipelineStages = Array.isArray(explain.stages) ? explain.stages : [];
  const cursor = pipelineStages.find(stage => stage && stage.$cursor)?.$cursor;
  const queryPlanner = explain.queryPlanner || cursor?.queryPlanner || {};
  const executionStats = explain.executionStats || cursor?.executionStats || {};

  return {
    winningPlan: queryPlanner.winningPlan || null,
    winningPlanStages: stageNames(queryPlanner.winningPlan || {}),
    executionStats: {
      nReturned: executionStats.nReturned ?? null,
      totalKeysExamined: executionStats.totalKeysExamined ?? null,
      totalDocsExamined: executionStats.totalDocsExamined ?? null,
      executionTimeMillis: executionStats.executionTimeMillis ?? null,
      stages: stageNames(executionStats.executionStages || {}),
    },
  };
}

const broadFilter = { active: true };
const literalAlphaFilter = {
  active: true,
  // This mirrors Pattern.quote("alpha") in MongoProductSearchRepository.
  nameKey: { $regex: '^\\Qalpha\\E' },
};
const alphaToolsFilter = {
  ...literalAlphaFilter,
  category: 'TOOLS',
};

const broadPage = collection.find(broadFilter)
  .sort({ nameKey: 1, _id: 1 })
  .limit(20)
  .explain('executionStats');

const alphaPrefixPage = collection.find(literalAlphaFilter)
  .sort({ nameKey: 1, _id: 1 })
  .limit(20)
  .explain('executionStats');

const alphaToolsPage = collection.find(alphaToolsFilter)
  .sort({ nameKey: 1, _id: 1 })
  .limit(20)
  .explain('executionStats');

const alphaToolsCount = collection.explain('executionStats').aggregate([
  { $match: alphaToolsFilter },
  { $count: 'total' },
]);

const report = {
  database: db.getName(),
  mongoVersion: db.version(),
  dataset: {
    totalDocuments,
    generatedDocuments,
    fixtureDocuments,
    activeDocuments: collection.countDocuments({ active: true }),
    inactiveDocuments: collection.countDocuments({ active: false }),
  },
  indexes: collection.getIndexes().map(index => ({
    name: index.name,
    key: index.key,
  })),
  queryPlans: {
    broadActivePage: summarizeExplain(broadPage),
    alphaLiteralPrefixPage: summarizeExplain(alphaPrefixPage),
    alphaToolsLiteralPrefixPage: summarizeExplain(alphaToolsPage),
    alphaToolsExactCount: summarizeExplain(alphaToolsCount),
  },
};

print(JSON.stringify(report, null, 2));
