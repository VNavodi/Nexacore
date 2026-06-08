package com.nexacore.inventory;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

// Tests must never send real emails, even when .env has a mail account.
@SpringBootTest(properties = "spring.mail.host=")
class InventoryApplicationTests {

	@Test
	void contextLoads() {
	}

}
