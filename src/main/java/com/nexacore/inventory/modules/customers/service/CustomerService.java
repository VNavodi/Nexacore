package com.nexacore.inventory.modules.customers.service;

import com.nexacore.inventory.modules.customers.dto.CustomerRequest;
import com.nexacore.inventory.modules.customers.dto.CustomerResponse;
import com.nexacore.inventory.modules.customers.model.Customer;
import com.nexacore.inventory.modules.customers.repository.CustomerRepository;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;

    @Transactional(readOnly = true)
    public List<CustomerResponse> getCustomers() {
        return customerRepository.findAllWithSales();
    }

    @Transactional
    public Customer createCustomer(CustomerRequest request) {
        return customerRepository.save(apply(new Customer(), request));
    }

    @Transactional
    public Customer updateCustomer(Long id, CustomerRequest request) {
        return apply(find(id), request);
    }

    @Transactional
    public void deleteCustomer(Long id) {
        Customer customer = find(id);
        if (customerRepository.hasInvoices(id)) {
            throw new ConflictException(customer.getName() + " has invoices and cannot be deleted");
        }
        customerRepository.delete(customer);
    }

    private Customer find(Long id) {
        return customerRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Customer not found with id: " + id));
    }

    private Customer apply(Customer customer, CustomerRequest request) {
        customer.setName(request.name().trim());
        customer.setPhone(trimToNull(request.phone()));
        customer.setEmail(trimToNull(request.email()));
        customer.setAddress(trimToNull(request.address()));
        return customer;
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
