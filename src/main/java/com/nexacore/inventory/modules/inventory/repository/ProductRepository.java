package com.nexacore.inventory.modules.inventory.repository;

import com.nexacore.inventory.modules.inventory.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findAllByOrderByIdAsc();

    List<Product> findByActiveTrueOrderByIdAsc();

    List<Product> findByActiveTrueAndCategory(String category);

    /** Products at or below their reorder level, or the level from settings when they have none. */
    @Query(nativeQuery = true, value = """
        SELECT * FROM products p WHERE p.active AND p.stock_on_hand <=
            COALESCE(p.reorder_level, (SELECT low_stock_threshold FROM application_settings ORDER BY id LIMIT 1), 0)
        ORDER BY p.stock_on_hand, p.id
        """)
    List<Product> findLowStock();


    Optional<Product> findBySku(String sku);

    @Query("SELECT p.id FROM Product p WHERE p.sku = :sku")
    Optional<Long> findIdBySku(String sku);

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, Long id);

    /** True when the product was ever sold, ordered or adjusted, so its record must be kept. */
    @Query(nativeQuery = true, value = """
        SELECT EXISTS (SELECT 1 FROM stock_movements WHERE product_id = :id AND type <> 'OPENING')
            OR EXISTS (SELECT 1 FROM invoice_items WHERE product_id = :id)
            OR EXISTS (SELECT 1 FROM purchase_order_lines WHERE product_id = :id)
            OR EXISTS (SELECT 1 FROM stock_adjustments a JOIN products p ON p.sku = a.sku WHERE p.id = :id)
        """)
    boolean hasHistory(Long id);
}
