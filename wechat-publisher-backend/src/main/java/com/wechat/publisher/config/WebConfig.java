package com.wechat.publisher.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Web 层配置。开发阶段允许 Vite 前端跨域调用后端接口。
 */
@Configuration
public class WebConfig {

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                        .allowedOriginPatterns(
                                "http://localhost:*",
                                "http://127.0.0.1:*",
                                "http://124.223.52.8",
                                "http://124.223.52.8:*",
                                "http://chstar.cc",
                                "http://chstar.cc:*",
                                "https://chstar.cc",
                                "https://chstar.cc:*",
                                "chrome-extension://*"
                        )
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("*");
                registry.addMapping("/wechat-exports/**")
                        .allowedOriginPatterns(
                                "http://localhost:*",
                                "http://127.0.0.1:*",
                                "http://124.223.52.8",
                                "http://124.223.52.8:*",
                                "http://chstar.cc",
                                "http://chstar.cc:*",
                                "https://chstar.cc",
                                "https://chstar.cc:*"
                        )
                        .allowedMethods("GET", "OPTIONS")
                        .allowedHeaders("*");
            }

            @Override
            public void addResourceHandlers(ResourceHandlerRegistry registry) {
                Path exportsDir = resolveFrontendDir().resolve("exports");
                registry.addResourceHandler("/wechat-exports/**")
                        .addResourceLocations(exportsDir.toUri().toString());
            }
        };
    }

    private static Path resolveFrontendDir() {
        return java.util.List.of(
                        Path.of("wechat-theme-editor").toAbsolutePath().normalize(),
                        Path.of("..", "wechat-theme-editor").toAbsolutePath().normalize()
                ).stream()
                .filter(Files::isDirectory)
                .findFirst()
                .orElse(Path.of("..", "wechat-theme-editor").toAbsolutePath().normalize());
    }
}
