package com.nexacore.inventory.modules.settings.repository;

import com.nexacore.inventory.modules.settings.model.TaxAppliesTo;
import com.nexacore.inventory.modules.settings.model.TaxRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaxRuleRepository extends JpaRepository<TaxRule, Long> {

    List<TaxRule> findAllByOrderByIdAsc();

    List<TaxRule> findByActiveTrueAndAppliesToInOrderByIdAsc(List<TaxAppliesTo> appliesTo);
}
