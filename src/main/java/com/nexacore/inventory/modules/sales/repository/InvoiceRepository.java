package com.nexacore.inventory.modules.sales.repository;

import com.nexacore.inventory.modules.sales.dto.SalesSummaryDTO;
import com.nexacore.inventory.modules.sales.model.Invoice;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    @Query("SELECT new com.nexacore.inventory.modules.sales.dto.SalesSummaryDTO(i.invoiceDate, COUNT(i), SUM(i.grandTotal)) " +
           "FROM Invoice i WHERE i.status = com.nexacore.inventory.modules.sales.model.InvoiceStatus.CONFIRMED " +
           "GROUP BY i.invoiceDate ORDER BY i.invoiceDate DESC")
    List<SalesSummaryDTO> getSalesSummary();

    @Query(value = "SELECT nextval('invoice_number_seq')", nativeQuery = true)
    long nextInvoiceNumber();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Invoice i WHERE i.id = :id")
    Optional<Invoice> findByIdForUpdate(Long id);
}
