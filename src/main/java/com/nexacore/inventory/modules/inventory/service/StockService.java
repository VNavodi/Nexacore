package com.nexacore.inventory.modules.inventory.service;

import com.nexacore.inventory.modules.inventory.dto.StockAdjustmentRequest;
import com.nexacore.inventory.modules.inventory.model.Product;
import com.nexacore.inventory.modules.inventory.model.StockMovement;
import com.nexacore.inventory.modules.inventory.model.StockMovementType;
import com.nexacore.inventory.modules.inventory.repository.ProductRepository;
import com.nexacore.inventory.modules.inventory.repository.StockMovementRepository;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import com.nexacore.inventory.modules.shared.security.CurrentUser;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * The only place that changes stock. Each change locks the product, so simultaneous sales
 * cannot use the same units, and is recorded as a StockMovement.
 */
@Service
public class StockService {

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final EntityManager entityManager;

    public StockService(ProductRepository productRepository, StockMovementRepository stockMovementRepository,
                        EntityManager entityManager) {
        this.productRepository = productRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.entityManager = entityManager;
    }

    /**
     * Locks the product until the transaction ends and reads its current values.
     * Lock several products in order of id, so that two transactions cannot wait for each other.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public Product lock(Long productId) {
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> new NotFoundException("Product not found with id: " + productId));
        entityManager.flush();
        entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);
        return product;
    }

    /** Adds quantity to the stock, or removes it when negative. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Product changeStock(Long productId, int quantity, StockMovementType type, String reference, String notes) {
        Product product = lock(productId);
        int before = product.getStockOnHand();
        long after = (long) before + quantity;
        if (after < 0) {
            throw new ConflictException("Not enough stock for %s (%s): %d available, %d needed"
                .formatted(product.getName(), product.getSku(), before, -(long) quantity));
        }
        if (after > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("The quantity is too large");
        }

        product.setStockOnHand((int) after);
        stockMovementRepository.save(StockMovement.builder()
            .productId(productId)
            .type(type)
            .quantity(quantity)
            .stockAfter((int) after)
            .reference(reference)
            .notes(notes)
            .username(CurrentUser.name())
            .build());
        return product;
    }

    @Transactional
    public Product applyStockAdjustment(StockAdjustmentRequest request) {
        if (request.quantity() == 0) {
            throw new IllegalArgumentException("Quantity must not be zero");
        }
        String sku = request.sku().trim();
        Long productId = productRepository.findIdBySku(sku)
            .orElseThrow(() -> new NotFoundException("Product not found with sku: " + sku));

        String notes = request.notes() == null || request.notes().isBlank()
            ? request.reason().trim()
            : request.reason().trim() + ": " + request.notes().trim();
        return changeStock(productId, calculateDelta(request.operation(), request.quantity()),
            StockMovementType.ADJUSTMENT, null, notes);
    }

    @Transactional(readOnly = true)
    public List<StockMovement> getMovements(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new NotFoundException("Product not found with id: " + productId);
        }
        return stockMovementRepository.findTop100ByProductIdOrderByIdDesc(productId);
    }

    private int calculateDelta(String operation, int quantity) {
        String normalized = operation.trim().toLowerCase(Locale.ROOT);
        if (!normalized.startsWith("adjust") && quantity < 0) {
            throw new IllegalArgumentException("Quantity must be positive for " + normalized);
        }
        return switch (normalized) {
            case "increase", "adjust", "adjustment" -> quantity;
            case "decrease" -> -quantity;
            default -> throw new IllegalArgumentException("Operation must be increase, decrease, or adjustment");
        };
    }
}
