package com.rohit.searchhub.product;

import java.util.List;

/**
 * A page of products and the exact total before pagination is applied.
 */
public record ProductSearchResponse(
        List<ProductResponse> items,
        int page,
        int size,
        long total,
        int totalPages
) {
}
