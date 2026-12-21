package com.rohit.searchhub.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;

@ExtendWith(MockitoExtension.class)
class MongoProductSearchRepositoryTest {
    @Mock
    private MongoTemplate mongoTemplate;

    @InjectMocks
    private MongoProductSearchRepository repository;

    @Test
    void appliesActiveCategoryAndLiteralPrefixFiltersBeforePaging() {
        when(mongoTemplate.count(any(Query.class), eq(ProductDocument.class))).thenReturn(25L);
        when(mongoTemplate.find(any(Query.class), eq(ProductDocument.class))).thenReturn(List.of());

        ProductSearchCriteria criteria = ProductSearchCriteria.create("A+B", "TOOLS", 2, 10);
        ProductSearchRepository.SearchSlice result = repository.search(criteria);

        ArgumentCaptor<Query> countQuery = ArgumentCaptor.forClass(Query.class);
        ArgumentCaptor<Query> pageQuery = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).count(countQuery.capture(), eq(ProductDocument.class));
        verify(mongoTemplate).find(pageQuery.capture(), eq(ProductDocument.class));

        String filter = countQuery.getValue().getQueryObject().toJson();
        assertTrue(filter.contains("active"));
        assertTrue(filter.contains("category"));
        assertTrue(filter.contains("nameKey"));
        assertTrue(filter.contains("A+B"));
        assertEquals(20L, pageQuery.getValue().getSkip());
        assertEquals(10, pageQuery.getValue().getLimit());
        assertEquals(25L, result.total());
    }

    @Test
    void returnsOnlyTheRequestedPageAndKeepsTheExactTotal() {
        ProductDocument product = new ProductDocument("FIX-003", "Alpha Driver", "alpha driver",
                ProductCategory.TOOLS, 8500, true);
        when(mongoTemplate.count(any(Query.class), eq(ProductDocument.class))).thenReturn(3L);
        when(mongoTemplate.find(any(Query.class), eq(ProductDocument.class))).thenReturn(List.of(product));

        ProductSearchRepository.SearchSlice result = repository.search(
                ProductSearchCriteria.create("alpha", "TOOLS", 1, 2));

        assertEquals(3L, result.total());
        assertEquals(List.of("FIX-003"), result.products().stream().map(ProductDocument::getId).toList());
    }
}
