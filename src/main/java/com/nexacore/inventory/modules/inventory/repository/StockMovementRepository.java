package com.nexacore.inventory.modules.inventory.repository;

import com.nexacore.inventory.modules.inventory.model.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    List<StockMovement> findTop100ByProductIdOrderByIdDesc(Long productId);

    void deleteByProductId(Long productId);
}
