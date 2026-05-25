package com.wechat.publisher.trigger.http.resp;

import com.wechat.publisher.common.model.WechatAccount;

/**
 * 返回给前端的公众号账号信息，避免把 AppSecret 明文回传到浏览器。
 */
public record AccountResponse(
        String id,
        Long userId,
        String name,
        String appId,
        boolean hasSecret,
        String author,
        String defaultThumbMediaId
) {

    /**
     * 从领域对象转换为脱敏响应。
     *
     * @param account 公众号账号
     * @return 脱敏账号响应
     */
    public static AccountResponse from(WechatAccount account) {
        return new AccountResponse(
                account.id(),
                account.userId(),
                account.name(),
                account.appId(),
                account.appSecret() != null && !account.appSecret().isBlank(),
                account.author(),
                account.defaultThumbMediaId()
        );
    }
}
