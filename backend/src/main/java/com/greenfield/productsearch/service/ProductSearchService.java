package com.greenfield.productsearch.service;

import com.greenfield.productsearch.dto.PageResponse;
import com.greenfield.productsearch.model.Product;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class ProductSearchService {
    private static final List<String> SORT_FIELDS = List.of("name", "price", "createdAt");
    private final MongoTemplate mongoTemplate;

    public ProductSearchService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    public PageResponse<Product> search(String term, String category, boolean activeOnly,
                                        String sortBy, String direction, int page, int size) {
        if (page < 0) throw new IllegalArgumentException("Page must be zero or greater");
        if (size < 1 || size > 100) throw new IllegalArgumentException("Size must be between 1 and 100");

        String sortField = StringUtils.hasText(sortBy) ? sortBy : "name";
        if (!SORT_FIELDS.contains(sortField)) {
            throw new IllegalArgumentException("sortBy must be one of: name, price, createdAt");
        }
        Sort.Direction sortDirection = Sort.Direction.fromOptionalString(direction)
                .orElse(Sort.Direction.ASC);

        Query filter = new Query();
        if (StringUtils.hasText(term)) {
            // Quote user input so regex metacharacters are treated as literal text.
            String prefix = "^" + Pattern.quote(term.trim());
            filter.addCriteria(new Criteria().orOperator(
                    Criteria.where("name").regex(prefix, "i"),
                    Criteria.where("description").regex(prefix, "i")));
        }
        if (StringUtils.hasText(category)) {
            filter.addCriteria(Criteria.where("category").is(category.trim()));
        }
        if (activeOnly) {
            filter.addCriteria(Criteria.where("active").is(true));
        }

        long total = mongoTemplate.count(filter, Product.class);
        Query pageQuery = Query.of(filter)
                .with(Sort.by(sortDirection, sortField))
                .skip((long) page * size)
                .limit(size);
        List<Product> products = mongoTemplate.find(pageQuery, Product.class);
        int totalPages = (int) Math.ceil((double) total / size);
        return new PageResponse<>(products, page, size, total, totalPages,
                page == 0, page >= Math.max(totalPages - 1, 0));
    }
}