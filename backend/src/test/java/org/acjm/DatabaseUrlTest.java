package org.acjm;

import org.acjm.config.DatabaseUrlEnvironmentPostProcessor;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

class DatabaseUrlTest {

    @Test
    void convertitUneUrlPostgresEnJdbc() {
        MockEnvironment env = new MockEnvironment().withProperty("DATABASE_URL", "postgres://acjm_user:p%40ss@db.example.com:5432/acjm");
        new DatabaseUrlEnvironmentPostProcessor().postProcessEnvironment(env, new SpringApplication());
        assertThat(env.getProperty("spring.datasource.url")).isEqualTo("jdbc:postgresql://db.example.com:5432/acjm");
        assertThat(env.getProperty("spring.datasource.username")).isEqualTo("acjm_user");
        assertThat(env.getProperty("spring.datasource.password")).isEqualTo("p@ss");
    }

    @Test
    void laisseUneUrlJdbcInchangee() {
        MockEnvironment env = new MockEnvironment().withProperty("DATABASE_URL", "jdbc:postgresql://localhost:5432/acjm");
        new DatabaseUrlEnvironmentPostProcessor().postProcessEnvironment(env, new SpringApplication());
        assertThat(env.getProperty("spring.datasource.url")).isNull();
    }
}
