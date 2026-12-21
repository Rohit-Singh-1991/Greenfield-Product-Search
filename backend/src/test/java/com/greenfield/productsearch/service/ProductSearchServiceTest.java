package com.greenfield.productsearch.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.greenfield.productsearch.model.Product;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;

class ProductSearchServiceTest {
    private MongoTemplate mongoTemplate;
    private ProductSearchService service;

    @BeforeEach
    void setUp() {
        mongoTemplate = org.mockito.Mockito.mock(MongoTemplate.class);
        service = new ProductSearchService(mongoTemplate);
    }

    @Test
    void returnsRequestedPageAndAccurateTotals() {
        when(mongoTemplate.count(any(Query.class), eq(Product.class))).thenReturn(13L);
        when(mongoTemplate.find(any(Query.class), eq(Product.class))).thenReturn(List.of(new Product()));

        var result = service.search("wire", "", true, "price", "desc", 1, 12);

        assertEquals(13, result.totalElements());
        assertEquals(2, result.totalPages());
        assertEquals(1, result.page());
        assertEquals(1, result.content().size());
        verify(mongoTemplate).count(any(Query.class), eq(Product.class));
    }

    @Test
    void rejectsUnsupportedSortField() {
        assertThrows(IllegalArgumentException.class,
                () -> service.search("", "", false, "unknown", "asc", 0, 12));
    }

    @Test
    void rejectsInvalidPageSize() {
        assertThrows(IllegalArgumentException.class,
                () -> service.search("", "", false, "name", "asc", 0, 101));
    }
}