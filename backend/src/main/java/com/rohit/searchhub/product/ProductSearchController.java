package com.rohit.searchhub.product;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** HTTP adapter for catalog search. */
@RestController
@RequestMapping("/api/products")
public class ProductSearchController {
    private final ProductSearchService searchService;

    public ProductSearchController(ProductSearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping("/search")
    public ProductSearchResponse search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        // Enforce bounds at the HTTP boundary, before any database work.
        if (page != null && (page < ProductSearchCriteria.MIN_PAGE
                || page > ProductSearchCriteria.MAX_PAGE)) {
            throw new InvalidSearchException("Page must be between "
                    + ProductSearchCriteria.MIN_PAGE + " and " + ProductSearchCriteria.MAX_PAGE + ".");
        }
        if (size != null && (size < ProductSearchCriteria.MIN_SIZE
                || size > ProductSearchCriteria.MAX_SIZE)) {
            throw new InvalidSearchException("Size must be between "
                    + ProductSearchCriteria.MIN_SIZE + " and " + ProductSearchCriteria.MAX_SIZE + ".");
        }
        return searchService.search(q, category, page, size);
    }
}
