package com.rohit.searchhub.product;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;

/** Exercises the Mongo query against the local or CI MongoDB service. */
@SpringBootTest(properties = "spring.data.mongodb.uri=mongodb://localhost:27017/searchhub_catalog_test")
class MongoProductSearchRepositoryTest {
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
        ProductSearchRepository.SearchSlice result = repository.search(
                ProductSearchCriteria.create(" ALPHA ", "TOOLS", 0, 2));
        assertEquals(3, result.total());
        assertEquals(List.of("FIX-001", "FIX-002"),
                result.products().stream().map(ProductDocument::getId).toList());
    }

    @Test
    void treatsRegexCharactersAsLiteralPrefixText() {
        ProductSearchRepository.SearchSlice result = repository.search(
                ProductSearchCriteria.create(".*", null, 0, 20));
        assertEquals(0, result.total());
        assertEquals(List.of(), result.products());
    }

    @Test
    void returnsOnlyTheRequestedPageAndKeepsExactTotal() {
        ProductSearchRepository.SearchSlice result = repository.search(
                ProductSearchCriteria.create("alpha", "TOOLS", 1, 2));
        assertEquals(3, result.total());
        assertEquals(List.of("FIX-003"),
                result.products().stream().map(ProductDocument::getId).toList());
    }

    @Test
    void distinguishesRegexMetacharactersFromOrdinaryText() {
        ProductSearchRepository.SearchSlice literal = repository.search(
                ProductSearchCriteria.create("A+B", null, 0, 20));
        ProductSearchRepository.SearchSlice ordinary = repository.search(
                ProductSearchCriteria.create("AB", null, 0, 20));
        assertEquals(List.of("FIX-005"), literal.products().stream().map(ProductDocument::getId).toList());
        assertEquals(List.of("FIX-006"), ordinary.products().stream().map(ProductDocument::getId).toList());
    }

    @Test
    void returnsEmptyPageBeyondLastPageAndKeepsExactTotal() {
        ProductSearchRepository.SearchSlice result = repository.search(
                ProductSearchCriteria.create("alpha", "TOOLS", 2, 2));

        assertEquals(3, result.total());
        assertEquals(List.of(), result.products());
    }

    @Test
    void combinesOfficeCategoryWithNamePrefix() {
        ProductSearchRepository.SearchSlice result = repository.search(
                ProductSearchCriteria.create("alpha", "OFFICE", 0, 20));

        assertEquals(1, result.total());
        assertEquals(List.of("FIX-007"),
                result.products().stream().map(ProductDocument::getId).toList());
    }
}
