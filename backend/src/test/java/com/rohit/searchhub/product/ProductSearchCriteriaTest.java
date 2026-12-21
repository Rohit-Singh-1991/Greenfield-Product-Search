package com.rohit.searchhub.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class ProductSearchCriteriaTest {

    @Test
    void trimsAndNormalizesSearchText() {
        ProductSearchCriteria criteria = ProductSearchCriteria.create("  ALPHA  ", "TOOLS", null, null);
        assertEquals("alpha", criteria.prefix());
        assertEquals(ProductCategory.TOOLS, criteria.category());
        assertEquals(0, criteria.page());
        assertEquals(20, criteria.size());
    }

    @Test
    void blankQueryAndCategoryMeanAllActiveProducts() {
        ProductSearchCriteria criteria = ProductSearchCriteria.create("  ", " ", null, null);
        assertEquals("", criteria.prefix());
        assertNull(criteria.category());
    }

    @Test
    void rejectsUnknownCategory() {
        assertThrows(InvalidSearchException.class,
                () -> ProductSearchCriteria.create("alpha", "TO", 0, 20));
    }

    @Test
    void rejectsInvalidPageAndSize() {
        assertThrows(InvalidSearchException.class,
                () -> ProductSearchCriteria.create("", null, -1, 20));
        assertThrows(InvalidSearchException.class,
                () -> ProductSearchCriteria.create("", null, 0, 101));
    }

    @Test
    void allowsPagesBeyondOneThousandForLargeCatalogs() {
        ProductSearchCriteria criteria = ProductSearchCriteria.create("", null, 1001, 20);
        assertEquals(1001, criteria.page());
    }

    @Test
    void rejectsQueryLongerThanEightyCharacters() {
        assertThrows(InvalidSearchException.class,
                () -> ProductSearchCriteria.create("a".repeat(81), null, 0, 20));
    }
}