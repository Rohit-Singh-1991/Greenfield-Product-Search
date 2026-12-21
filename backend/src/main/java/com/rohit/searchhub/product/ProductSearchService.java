package com.rohit.searchhub.product;

import java.util.List;
import org.springframework.stereotype.Service;

/** Applies search rules and builds the response returned by the controller. */
@Service
public class ProductSearchService {
    private final ProductSearchRepository repository;

    public ProductSearchService(ProductSearchRepository repository) {
        this.repository = repository;
    }

    public ProductSearchResponse search(String query, String category, Integer page, Integer size) {
        ProductSearchCriteria criteria = ProductSearchCriteria.create(query, category, page, size);
        ProductSearchRepository.SearchSlice result = repository.search(criteria);
        int totalPages = result.total() == 0 ? 0
                : (int) ((result.total() + criteria.size() - 1) / criteria.size());
        List<ProductResponse> items = result.products().stream().map(ProductResponse::from).toList();
        return new ProductSearchResponse(items, criteria.page(), criteria.size(), result.total(), totalPages);
    }
}