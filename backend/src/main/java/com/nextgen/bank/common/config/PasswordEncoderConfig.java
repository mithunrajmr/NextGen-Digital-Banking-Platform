package com.nextgen.bank.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Spring Security does not auto-configure a PasswordEncoder. Several modules depend on one
 * (auth credential hashing, card CVV hashing, UPI PIN hashing per BR-UPI-002), so the single
 * shared bean is declared here in `common`. Work factor 12 per the security specifications.
 */
@Configuration
public class PasswordEncoderConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }
}
