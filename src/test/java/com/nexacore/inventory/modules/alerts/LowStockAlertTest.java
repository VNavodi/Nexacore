package com.nexacore.inventory.modules.alerts;

import com.nexacore.inventory.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class LowStockAlertTest extends IntegrationTest {

    @Autowired
    private LowStockAlertService alerts;

    @Test
    void sendsOneEmailPerTimeAnItemRunsLow() throws Exception {
        addProduct("PEN", 10, 3);
        alerts.sendAlerts();
        verify(mailSender, never()).send(any(SimpleMailMessage.class));

        sell(admin, "PEN", 1);
        alerts.sendAlerts();
        alerts.sendAlerts();
        ArgumentCaptor<SimpleMailMessage> email = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, times(1)).send(email.capture());
        assertThat(email.getValue().getTo()).containsExactly("admin@example.com");
        assertThat(email.getValue().getText()).contains("PEN name (PEN): 2 left");

        setStock(20);
        alerts.sendAlerts();
        setStock(0);
        alerts.sendAlerts();
        verify(mailSender, times(2)).send(any(SimpleMailMessage.class));
    }

    @Test
    void failedEmailIsSentAgainLater() throws Exception {
        addProduct("PEN", 10, 1);
        doThrow(new MailSendException("offline")).when(mailSender).send(any(SimpleMailMessage.class));
        alerts.sendAlerts();
        assertThat(get("/settings/email", admin).text("lastError")).contains("could not be sent");

        doNothing().when(mailSender).send(any(SimpleMailMessage.class));
        // A working test email also ends the pause after an error.
        assertThat(post("/settings/email/test", admin, null).status()).isEqualTo(204);
        alerts.sendAlerts();
        verify(mailSender, times(3)).send(any(SimpleMailMessage.class));
    }

    private void setStock(int stock) {
        jdbc.sql("UPDATE products SET stock_on_hand = ?").param(stock).update();
    }
}
