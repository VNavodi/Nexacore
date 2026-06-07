package com.nexacore.inventory.modules.integrations.infrastructure;

import com.nexacore.inventory.modules.integrations.domain.OrderStatus;
import com.nexacore.inventory.modules.integrations.domain.WebhookEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface WebhookEventRepository extends JpaRepository<WebhookEvent, Long> {

    Optional<WebhookEvent> findByIdempotencyKey(String idempotencyKey);

    Optional<WebhookEvent> findBySourceAndExternalOrderIdAndStatusNot(String source, String externalOrderId, OrderStatus status);

    @Query("SELECT e.id FROM WebhookEvent e WHERE e.status = :status AND e.nextRetryAt <= :now ORDER BY e.id LIMIT 50")
    List<Long> findDue(OrderStatus status, LocalDateTime now);
}
