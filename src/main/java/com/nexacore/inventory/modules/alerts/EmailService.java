package com.nexacore.inventory.modules.alerts;

import com.nexacore.inventory.modules.shared.exception.ConflictException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/** Sends plain text emails. Off until SMTP_HOST is set. */
@Service
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;
    private final boolean configured;
    private final String from;
    private volatile String lastError;

    public EmailService(JavaMailSender mailSender, @Value("${spring.mail.host:}") String host,
                        @Value("${app.mail.from:}") String from) {
        this.mailSender = mailSender;
        this.configured = StringUtils.hasText(host) && StringUtils.hasText(from);
        this.from = from;
    }

    public EmailStatusResponse getStatus() {
        return new EmailStatusResponse(configured, configured ? from : null, lastError);
    }

    public boolean isConfigured() {
        return configured;
    }

    public void send(String to, String subject, String text) {
        if (!configured) {
            throw new ConflictException("Email is not set up. Set the SMTP values in the .env file and restart the server");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject.replaceAll("[\\r\\n]+", " "));
        message.setText(text);
        try {
            mailSender.send(message);
            lastError = null;
        } catch (MailException exception) {
            log.warn("Sending an email failed", exception);
            lastError = exception instanceof MailAuthenticationException
                ? "The email server refused the username or password"
                : "The email could not be sent. See the server log for details";
            throw new ConflictException(lastError);
        }
    }
}
