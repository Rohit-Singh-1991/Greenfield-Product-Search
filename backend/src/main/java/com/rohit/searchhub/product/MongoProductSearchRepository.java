package com.rohit.searchhub.product;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Repository;

/** Builds the search predicate and lets MongoDB do the count and page work. */
@Repository
public class MongoProductSearchRepository implements ProductSearchRepository {
    private final MongoTemplate mongoTemplate;

    public MongoProductSearchRepository(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public SearchSlice search(ProductSearchCriteria criteria) {
        Query filter = buildFilter(criteria);
        long total = mongoTemplate.count(filter, ProductDocument.class);

        Query pageQuery = Query.of(filter)
                .with(Sort.by(Sort.Order.asc("nameKey"), Sort.Order.asc("_id")))
                .skip((long) criteria.page() * criteria.size())
                .limit(criteria.size());

        List<ProductDocument> products = mongoTemplate.find(pageQuery, ProductDocument.class);
        return new SearchSlice(products, total);
    }

    private Query buildFilter(ProductSearchCriteria criteria) {
        List<Criteria> conditions = new ArrayList<>();
        conditions.add(Criteria.where("active").is(true));

        if (!criteria.prefix().isEmpty()) {
            // Escape regex metacharacters but retain a simple anchored prefix for Mongo index use.
            String literalPrefix = "^" + Pattern.quote(criteria.prefix());
            conditions.add(Criteria.where("nameKey").regex(literalPrefix));
        }
        if (criteria.category() != null) {
            conditions.add(Criteria.where("category").is(criteria.category().name()));
        }
        return new Query(new Criteria().andOperator(conditions.toArray(Criteria[]::new)));
    }
}