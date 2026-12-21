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
        // Enforce HTTP-level bounds before invoking the service. Keeping this guard
        // at the request boundary makes the public API contract explicit.
        if (page != null && (page < 0 || page > 1000)) {
            throw new InvalidSearchException("Page must be between 0 and 1000.");
        }
        if (size != null && (size < 1 || size > 100)) {
            throw new InvalidSearchException("Size must be between 1 and 100.");
        }
        return searchService.search(q, category, page, size);
    }
}