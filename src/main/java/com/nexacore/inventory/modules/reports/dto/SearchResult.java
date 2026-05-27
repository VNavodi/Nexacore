package com.nexacore.inventory.modules.reports.dto;

/** type is item, invoice, purchase-order, customer or vendor. term finds the record on its own screen. */
public record SearchResult(String type, Long id, String title, String subtitle, String term) {
}
