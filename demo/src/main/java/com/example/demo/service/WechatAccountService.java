package com.example.demo.service;

import com.example.demo.common.model.WechatAccount;
import com.example.demo.trigger.http.req.SaveAccountRequest;
import java.util.List;

/**
 * 公众号账号领域服务，负责账号配置的保存、查询和基础校验。
 */
public interface WechatAccountService {

    /**
     * 保存公众号账号配置。
     *
     * @param request 保存请求
     * @return 保存后的账号
     */
    WechatAccount save(SaveAccountRequest request);

    /**
     * 查询全部账号。
     *
     * @return 账号列表
     */
    List<WechatAccount> list();

    /**
     * 根据 ID 查询账号；ID 为空时返回第一个账号。
     *
     * @param id 账号 ID
     * @return 账号
     */
    WechatAccount requireAccount(String id);
}
