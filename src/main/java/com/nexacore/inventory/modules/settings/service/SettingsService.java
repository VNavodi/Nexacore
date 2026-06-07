package com.nexacore.inventory.modules.settings.service;

import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import com.nexacore.inventory.modules.settings.dto.ApplicationSettingsRequest;
import com.nexacore.inventory.modules.settings.dto.AppliedTax;
import com.nexacore.inventory.modules.settings.dto.ApplicationSettingsResponse;
import com.nexacore.inventory.modules.settings.dto.TaxRuleRequest;
import com.nexacore.inventory.modules.settings.dto.TaxRuleResponse;
import com.nexacore.inventory.modules.settings.model.ApplicationSettings;
import com.nexacore.inventory.modules.settings.model.TaxAppliesTo;
import com.nexacore.inventory.modules.settings.model.TaxRule;
import com.nexacore.inventory.modules.settings.repository.ApplicationSettingsRepository;
import com.nexacore.inventory.modules.settings.repository.TaxRuleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class SettingsService {

    private final ApplicationSettingsRepository applicationSettingsRepository;
    private final TaxRuleRepository taxRuleRepository;

    public SettingsService(ApplicationSettingsRepository applicationSettingsRepository,
                           TaxRuleRepository taxRuleRepository) {
        this.applicationSettingsRepository = applicationSettingsRepository;
        this.taxRuleRepository = taxRuleRepository;
    }

    public ApplicationSettingsResponse getSettings() {
        return toResponse(getOrCreateSettings());
    }

    public ApplicationSettingsResponse updateSettings(ApplicationSettingsRequest request) {
        ApplicationSettings settings = getOrCreateSettings();
        settings.setCompanyName(request.companyName().trim());
        settings.setPhone(trimToNull(request.phone()));
        settings.setAddress(trimToNull(request.address()));
        settings.setDefaultCurrency(request.defaultCurrency());
        settings.setNotificationEmail(request.notificationEmail());
        settings.setLowStockThreshold(request.lowStockThreshold());
        settings.setLowStockAlertsEnabled(request.lowStockAlertsEnabled());
        return toResponse(applicationSettingsRepository.save(settings));
    }

    public List<TaxRuleResponse> getTaxRules() {
        return taxRuleRepository.findAllByOrderByIdAsc().stream().map(this::toResponse).toList();
    }

    public TaxRuleResponse createTaxRule(TaxRuleRequest request) {
        TaxRule rule = TaxRule.builder()
            .name(request.name())
            .rate(request.rate())
            .appliesTo(request.appliesTo())
            .active(request.active())
            .build();
        return toResponse(taxRuleRepository.save(rule));
    }

    public TaxRuleResponse updateTaxRule(Long id, TaxRuleRequest request) {
        TaxRule rule = taxRuleRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Tax rule not found with id: " + id));
        rule.setName(request.name());
        rule.setRate(request.rate());
        rule.setAppliesTo(request.appliesTo());
        rule.setActive(request.active());
        return toResponse(taxRuleRepository.save(rule));
    }

    public void deleteTaxRule(Long id) {
        if (!taxRuleRepository.existsById(id)) {
            throw new NotFoundException("Tax rule not found with id: " + id);
        }
        taxRuleRepository.deleteById(id);
    }

    /** The tax for a new sale (SALES) or purchase (PURCHASES). */
    @Transactional(readOnly = true)
    public AppliedTax getAppliedTax(TaxAppliesTo kind) {
        List<TaxRule> rules = taxRuleRepository.findByActiveTrueAndAppliesToInOrderByIdAsc(List.of(kind, TaxAppliesTo.BOTH));
        BigDecimal rate = rules.stream().map(TaxRule::getRate).reduce(BigDecimal.ZERO, BigDecimal::add);
        String label = rules.stream()
            .map(rule -> rule.getName() + " " + rule.getRate().stripTrailingZeros().toPlainString() + "%")
            .collect(Collectors.joining(", "));
        return new AppliedTax(rate, label.isEmpty() ? null : label.substring(0, Math.min(label.length(), 500)));
    }

    /** Called when the first user registers the company. */
    public void setCompany(String companyName, String email) {
        ApplicationSettings settings = getOrCreateSettings();
        settings.setCompanyName(companyName.substring(0, Math.min(companyName.length(), 150)));
        if (email.length() <= 150) {
            settings.setNotificationEmail(email);
        }
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ApplicationSettings getOrCreateSettings() {
        return applicationSettingsRepository.findFirstByOrderByIdAsc()
            .orElseGet(() -> applicationSettingsRepository.save(ApplicationSettings.builder()
                .companyName("Nexacore")
                .defaultCurrency("LKR")
                .notificationEmail("admin@nexacore.local")
                .lowStockThreshold(10)
                .lowStockAlertsEnabled(true)
                .build()));
    }

    private ApplicationSettingsResponse toResponse(ApplicationSettings settings) {
        return new ApplicationSettingsResponse(
            settings.getCompanyName(),
            settings.getPhone(),
            settings.getAddress(),
            settings.getDefaultCurrency(),
            settings.getNotificationEmail(),
            settings.getLowStockThreshold(),
            settings.getLowStockAlertsEnabled()
        );
    }

    private TaxRuleResponse toResponse(TaxRule rule) {
        return new TaxRuleResponse(
            rule.getId(),
            rule.getName(),
            rule.getRate(),
            rule.getAppliesTo(),
            rule.getActive()
        );
    }
}
