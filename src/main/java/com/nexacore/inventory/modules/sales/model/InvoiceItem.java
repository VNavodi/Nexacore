package com.nexacore.inventory.modules.sales.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;

@Entity
@Table(name = "invoice_items")
@Data
public class InvoiceItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id", nullable = false)
    @JsonIgnore
    private Invoice invoice;

    @Column(name = "product_id")
    private Long productId;

    @Column(name = "sku_number")
    private String skuNumber;

    @Column(name = "item_name", nullable = false)
    private String itemName;

    @Column(name = "qty", nullable = false)
    private Integer qty;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice;

    /** What the item cost us when it was sold. Null for sales made before this was recorded. */
    @Column(name = "cost_price")
    private BigDecimal costPrice;

    @Column(name = "discount")
    private BigDecimal discount;

    @Column(name = "line_total", nullable = false)
    private BigDecimal lineTotal;
}
