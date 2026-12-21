package com.rohit.searchhub.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProductSearchServiceTest {

    @Mock
    private ProductSearchRepository repository;

    @InjectMocks
    private ProductSearchService service;

    @Test
    void calculatesExactPageMetadataAndMapsPublicFields() {
        ProductDocument first = new ProductDocument("FIX-001", "Alpha Drill", "alpha drill",
                ProductCategory.TOOLS, 10000, true);
        ProductDocument second = new ProductDocument("FIX-002", "Alpha Drill", "alpha drill",
                ProductCategory.TOOLS, 12000, true);
        when(repository.search(org.mockito.ArgumentMatchers.any()))
                .thenReturn(new ProductSearchRepository.SearchSlice(List.of(first, second), 3));

        ProductSearchResponse response = service.search(" ALPHA ", "TOOLS", 0, 2);

        assertEquals(2, response.items().size());
        assertEquals(3, response.total());
        assertEquals(2, response.totalPages());
        assertEquals("FIX-001", response.items().get(0).id());
        verify(repository).search(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void emptyCatalogHasZeroTotalPages() {
        when(repository.search(org.mockito.ArgumentMatchers.any()))
                .thenReturn(new ProductSearchRepository.SearchSlice(List.of(), 0));

        ProductSearchResponse response = service.search(null, null, null, null);

        assertEquals(0, response.total());
        assertEquals(0, response.totalPages());
        assertEquals(List.of(), response.items());
    }
}
