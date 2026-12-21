package com.rohit.searchhub.product;

import java.util.List;

/**
 * Keeps MongoDB query construction out of the service layer.
 */
public interface ProductSearchRepository {

    SearchSlice search(ProductSearchCriteria criteria);

    record SearchSlice(List<ProductDocument> products, long total) {
    }
}
