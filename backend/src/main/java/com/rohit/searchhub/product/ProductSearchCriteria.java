package com.rohit.searchhub.product;

import java.util.Locale;

/**
 * Validated search values shared by the service and repository query.
 */
public record ProductSearchCriteria(String prefix, ProductCategory category, int page, int size) {

    public static ProductSearchCriteria create(String query, String category, Integer page, Integer size) {
        String normalized = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (normalized.length() > 80) {
            throw new InvalidSearchException("Search text must not exceed 80 characters.");
        }

        ProductCategory parsedCategory = null;
        if (category != null && !category.trim().isEmpty()) {
            try {
                // Category values are intentionally case-sensitive in the API contract.
                parsedCategory = ProductCategory.valueOf(category.trim());
            } catch (IllegalArgumentException exception) {
                throw new InvalidSearchException("Category must be TOOLS, OFFICE or ELECTRONICS.");
            }
        }

        int requestedPage = page == null ? 0 : page;
        int requestedSize = size == null ? 20 : size;

        if (requestedPage < 0 || requestedPage > 1000) {
            throw new InvalidSearchException("Page must be between 0 and 1000.");
        }
        if (requestedSize < 1 || requestedSize > 100) {
            throw new InvalidSearchException("Size must be between 1 and 100.");
        }

        return new ProductSearchCriteria(normalized, parsedCategory, requestedPage, requestedSize);
    }
}
