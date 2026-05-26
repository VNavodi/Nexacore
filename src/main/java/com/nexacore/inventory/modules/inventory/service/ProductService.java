package com.nexacore.inventory.modules.inventory.service;

import com.nexacore.inventory.modules.inventory.dto.ProductDeletionResponse;
import com.nexacore.inventory.modules.inventory.dto.ProductRequest;
import com.nexacore.inventory.modules.inventory.model.Product;
import com.nexacore.inventory.modules.inventory.model.StockMovementType;
import com.nexacore.inventory.modules.inventory.repository.ProductRepository;
import com.nexacore.inventory.modules.inventory.repository.StockMovementRepository;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final StockService stockService;

    public ProductService(ProductRepository productRepository, StockMovementRepository stockMovementRepository,
                          StockService stockService) {
        this.productRepository = productRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.stockService = stockService;
    }

    public List<Product> getAllProducts(boolean includeInactive) {
        return includeInactive
            ? productRepository.findAllByOrderByIdAsc()
            : productRepository.findByActiveTrueOrderByIdAsc();
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Product not found with id: " + id));
    }

    @Transactional
    public Product createProductFromRequest(ProductRequest request) {
        String sku = request.sku().trim();
        if (productRepository.existsBySku(sku)) {
            throw new ConflictException("SKU already exists: " + sku);
        }
        Product product = productRepository.save(Product.builder()
            .sku(sku)
            .name(request.name())
            .category(request.category())
            .costPrice(request.costPrice())
            .sellingPrice(request.sellingPrice())
            .reorderLevel(request.reorderLevel())
            .stockOnHand(0)
            .build());

        int openingStock = request.openingStock() == null ? 0 : request.openingStock();
        return openingStock == 0
            ? product
            : stockService.changeStock(product.getId(), openingStock, StockMovementType.OPENING, null, null);
    }

    /** Changes the product's details. Stock is left alone. */
    @Transactional
    public Product updateProduct(Long id, ProductRequest request) {
        String sku = request.sku().trim();
        if (productRepository.existsBySkuAndIdNot(sku, id)) {
            throw new ConflictException("SKU already exists: " + sku);
        }
        // Locked, so that saving does not write back an old stock figure over a sale made meanwhile.
        Product existing = stockService.lock(id);
        existing.setSku(sku);
        existing.setName(request.name());
        existing.setCategory(request.category());
        existing.setCostPrice(request.costPrice());
        existing.setSellingPrice(request.sellingPrice());
        existing.setReorderLevel(request.reorderLevel());
        return existing;
    }

    @Transactional
    public Product setActive(Long id, boolean active) {
        Product product = stockService.lock(id);
        product.setActive(active);
        return product;
    }

    /** Deletes a product that was never used; otherwise deactivates it to keep old records complete. */
    @Transactional
    public ProductDeletionResponse deleteProduct(Long id) {
        Product product = stockService.lock(id);
        if (productRepository.hasHistory(id)) {
            product.setActive(false);
            return new ProductDeletionResponse(true);
        }
        stockMovementRepository.deleteByProductId(id);
        productRepository.delete(product);
        return new ProductDeletionResponse(false);
    }

    public List<Product> getLowStockProducts() {
        return productRepository.findByActiveTrueAndStockOnHandLessThan(10);
    }

    public List<Product> getProductsByCategory(String category) {
        return productRepository.findByActiveTrueAndCategory(category);
    }

    public Product getBySku(String sku) {
        return productRepository.findBySku(sku)
            .orElseThrow(() -> new NotFoundException("Product not found with sku: " + sku));
    }
}
