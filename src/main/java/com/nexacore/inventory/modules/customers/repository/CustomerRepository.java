package com.nexacore.inventory.modules.customers.repository;

import com.nexacore.inventory.modules.customers.dto.CustomerResponse;
import com.nexacore.inventory.modules.customers.model.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    @Query("""
        SELECT new com.nexacore.inventory.modules.customers.dto.CustomerResponse(
            c.id, c.name, c.phone, c.email, c.address, COUNT(i), COALESCE(SUM(i.grandTotal), 0), MAX(i.invoiceDate))
        FROM Customer c LEFT JOIN Invoice i ON i.customerId = c.id
            AND i.status = com.nexacore.inventory.modules.sales.model.InvoiceStatus.CONFIRMED
        GROUP BY c.id, c.name, c.phone, c.email, c.address
        ORDER BY LOWER(c.name), c.id
        """)
    List<CustomerResponse> findAllWithSales();

    Optional<Customer> findFirstByEmailIgnoreCaseOrderByIdAsc(String email);

    @Query("SELECT COUNT(i) > 0 FROM Invoice i WHERE i.customerId = :id")
    boolean hasInvoices(Long id);
}
