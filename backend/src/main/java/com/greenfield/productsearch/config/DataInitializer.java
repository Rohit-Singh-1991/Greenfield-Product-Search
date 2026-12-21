package com.greenfield.productsearch.config;

import com.greenfield.productsearch.model.Product;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.core.MongoTemplate;

@Configuration
public class DataInitializer {
    @Bean
    CommandLineRunner seedProducts(MongoTemplate mongoTemplate) {
        return args -> {
            if (mongoTemplate.collectionExists(Product.class)
                    && mongoTemplate.count(new org.springframework.data.mongodb.core.query.Query(), Product.class) > 0) {
                return;
            }
            List<Product> sample = List.of(
                product("p-1001", "Wireless Headphones", "Bluetooth over-ear headphones", "Electronics", "2499.00", true),
                product("p-1002", "Mechanical Keyboard", "Compact mechanical keyboard", "Electronics", "3999.00", true),
                product("p-1003", "Running Shoes", "Lightweight daily running shoes", "Fashion", "1899.00", true),
                product("p-1004", "Cotton T-Shirt", "Everyday cotton crew neck tee", "Fashion", "599.00", true),
                product("p-1005", "Coffee Maker", "Automatic drip coffee maker", "Home", "3299.00", true),
                product("p-1006", "Desk Lamp", "Adjustable LED desk lamp", "Home", "999.00", true),
                product("p-1007", "Notebook Set", "Set of three ruled notebooks", "Stationery", "299.00", true),
                product("p-1008", "Travel Backpack", "Water-resistant 28 litre backpack", "Accessories", "2199.00", true),
                product("p-1009", "USB-C Hub", "Six-in-one USB-C adapter", "Electronics", "1599.00", false),
                product("p-1010", "Ceramic Planter", "Indoor ceramic plant pot", "Home", "749.00", true),
                product("p-1011", "Water Bottle", "Insulated stainless steel bottle", "Accessories", "899.00", true),
                product("p-1012", "Yoga Mat", "Non-slip exercise and yoga mat", "Fitness", "1199.00", true)
            );
            mongoTemplate.insert(sample, Product.class);
        };
    }

    private Product product(String id, String name, String description, String category,
                            String price, boolean active) {
        return new Product(id, name, description, category, new BigDecimal(price),
                active, Instant.now());
    }
}