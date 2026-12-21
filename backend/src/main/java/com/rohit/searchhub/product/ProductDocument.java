package com.rohit.searchhub.product;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * MongoDB representation of a catalog product.
 *
 * nameKey is seeded as a lowercase normalized value so prefix searches do not
 * need to transform the stored name for every request.
 */
@Document(collection = "products")
@CompoundIndexes({
        @CompoundIndex(name = "active_name_id_idx", def = "{'active': 1, 'nameKey': 1, '_id': 1}"),
        @CompoundIndex(name = "active_category_name_id_idx",
                def = "{'active': 1, 'category': 1, 'nameKey': 1, '_id': 1}")
})
public class ProductDocument {

    @Id
    private String id;
    private String name;
    private String nameKey;
    private ProductCategory category;
    private Integer priceCents;
    private boolean active;

    protected ProductDocument() {
    }

    public ProductDocument(String id, String name, String nameKey,
                           ProductCategory category, Integer priceCents, boolean active) {
        this.id = id;
        this.name = name;
        this.nameKey = nameKey;
        this.category = category;
        this.priceCents = priceCents;
        this.active = active;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getNameKey() { return nameKey; }
    public ProductCategory getCategory() { return category; }
    public Integer getPriceCents() { return priceCents; }
    public boolean isActive() { return active; }
}
