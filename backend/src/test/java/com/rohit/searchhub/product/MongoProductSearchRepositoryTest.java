package com.rohit.searchhub.product;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.data.mongodb.core.MongoTemplate;

/**
 * Exercises the Mongo query against an actual embedded MongoDB instance.
 */
@SpringBootTest
class MongoProductSearchRepositoryTest {

    @DynamicPropertySource
    static void mongoProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.mongodb.port", () -> 0);
    }

    @Autowired
    private ProductSearchRepository repository;

    @Autowired
    private MongoTemplate mongoTemplate;

    @BeforeEach
    void setUp() {
        mongoTemplate.dropCollection(ProductDocument.class);
        mongoTemplate.insertAll(List.of(
                new ProductDocument("FIX-001", "Alpha Drill", "alpha drill", ProductCategory.TOOLS, 10000, true),
                new ProductDocument("FIX-002", "Alpha Drill", "alpha drill", ProductCategory.TOOLS, 12000, true),
                new ProductDocument("FIX-003", "Alpha Driver", "alpha driver", ProductCategory.TOOLS, 8500, true),
                new ProductDocument("FIX-004", "Alpha Hidden", "alpha hidden", ProductCategory.TOOLS, 9000, false),
                new ProductDocument("FIX-005", "A+B Adapter", "a+b adapter", ProductCategory.ELECTRONICS, 2500, true),
                new ProductDocument("FIX-006", "AB Adapter", "ab adapter", ProductCategory.ELECTRONICS, 3000, true),
                new ProductDocument("FIX-007", "Alpha Notebook", "alpha notebook", ProductCategory.OFFICE, 1500, true)
        ));
    }

    @AfterEach
    void cleanUp() {
        mongoTemplate.dropCollection(ProductDocument.class);
    }

    @Test
    void filtersActiveProductsAndUsesStableTieBreaker() {
        ProductSearchCriteria criteria = ProductSearchCriteria.create(" ALPHA ", "TOOLS", 0, 2);
        ProductSearchRepository.SearchSlice result = repository.search(criteria);

        assertEquals(3, result.total());
        assertEquals(List.of("FIX-001", "FIX-002"),
                result.products().stream().map(ProductDocument::getId).toList());
    }

    @Test
    void treatsRegexCharactersAsLiteralPrefixText() {
        ProductSearchCriteria criteria = ProductSearchCriteria.create(".*", null, 0, 20);
        ProductSearchRepository.SearchSlice result = repository.search(criteria);

        assertEquals(0, result.total());
        assertEquals(List.of(), result.products());
    }

    @Test
    void returnsOnlyTheRequestedPageAndKeepsExactTotal() {
        ProductSearchCriteria criteria = ProductSearchCriteria.create("alpha", "TOOLS", 1, 2);
        ProductSearchRepository.SearchSlice result = repository.search(criteria);

        assertEquals(3, result.total());
        assertEquals(List.of("FIX-003"),
                result.products().stream().map(ProductDocument::getId).toList());
    }
}