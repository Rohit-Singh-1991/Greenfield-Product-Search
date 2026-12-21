package com.greenfield.productsearch.controller;

import com.greenfield.productsearch.dto.PageResponse;
import com.greenfield.productsearch.model.Product;
import com.greenfield.productsearch.service.ProductSearchService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
@Validated
public class ProductController {
    private final ProductSearchService searchService;

    public ProductController(ProductSearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping
    public PageResponse<Product> search(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String category,
            @RequestParam(defaultValue = "false") boolean activeOnly,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String direction,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(100) int size) {
        return searchService.search(q, category, activeOnly, sortBy, direction, page, size);
    }
}