package com.rohit.searchhub.product;

import java.util.Locale;

/** Holds normalized and validated values used to build a catalog query. */
public record ProductSearchCriteria(String prefix, ProductCategory category, int page, int size) {
    public static final int MIN_PAGE = 0;
    public static final int MAX_PAGE = 1000;
    public static final int MIN_SIZE = 1;
    public static final int MAX_SIZE = 100;
    public static final int MAX_QUERY_LENGTH = 80;

    public static ProductSearchCriteria create(String query, String category, Integer page, Integer size) {
        String normalized = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (normalized.length() > MAX_QUERY_LENGTH) {
            throw new InvalidSearchException("Search text must not exceed " + MAX_QUERY_LENGTH + " characters.");
        }

        ProductCategory parsedCategory = null;
        if (category != null && !category.trim().isEmpty()) {
            try {
                parsedCategory = ProductCategory.valueOf(category.trim());
            } catch (IllegalArgumentException exception) {
                throw new InvalidSearchException("Category must be TOOLS, OFFICE or ELECTRONICS.");
            }
        }

        int requestedPage = page == null ? MIN_PAGE : page;
        int requestedSize = size == null ? 20 : size;
        if (requestedPage < MIN_PAGE || requestedPage > MAX_PAGE) {
            throw new InvalidSearchException(
                    "Page must be between " + MIN_PAGE + " and " + MAX_PAGE + ".");
        }
        if (requestedSize < MIN_SIZE || requestedSize > MAX_SIZE) {
            throw new InvalidSearchException(
                    "Size must be between " + MIN_SIZE + " and " + MAX_SIZE + ".");
        }
        return new ProductSearchCriteria(normalized, parsedCategory, requestedPage, requestedSize);
    }
}
