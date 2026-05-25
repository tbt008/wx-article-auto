package com.wechat.publisher;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * 公众号发布后端启动类。
 */
@SpringBootApplication
@ConfigurationPropertiesScan("com.wechat.publisher.config")
public class WechatPublisherApplication {

    public static void main(String[] args) {
        SpringApplication.run(WechatPublisherApplication.class, args);
    }
}
