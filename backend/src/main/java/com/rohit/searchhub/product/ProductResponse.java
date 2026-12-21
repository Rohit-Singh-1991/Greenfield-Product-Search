package com.rohit.searchhub.product;

/**
 * Public product fields returned to the browser.
 */
public record ProductResponse(String id, String name, ProductCategory category, Integer priceCents) {

    public static ProductResponse from(ProductDocument product) {
        return new ProductResponse(product.getId(), product.getName(),
                product.getCategory(), product.getPriceCents());
    }
}
