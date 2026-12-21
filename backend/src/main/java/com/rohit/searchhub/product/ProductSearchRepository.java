package com.rohit.searchhub.product;

import java.util.List;

/** Database boundary for product search. */
public interface ProductSearchRepository {
    SearchSlice search(ProductSearchCriteria criteria);

    record SearchSlice(List<ProductDocument> products, long total) { }
}