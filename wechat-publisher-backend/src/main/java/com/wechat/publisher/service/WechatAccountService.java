package com.wechat.publisher.service;

import com.wechat.publisher.common.model.WechatAccount;
import com.wechat.publisher.trigger.http.req.SaveAccountRequest;
import com.wechat.publisher.trigger.http.resp.CoverMaterialResponse;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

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

    List<WechatAccount> list(Long userId);

    /**
     * 根据 ID 查询账号；ID 为空时返回第一个账号。
     *
     * @param id 账号 ID
     * @return 账号
     */
    WechatAccount requireAccount(String id);

    WechatAccount requireAccount(Long userId, String id);

    void delete(String id);

    CoverMaterialResponse uploadDefaultCover(Long userId, String accountId, MultipartFile file);
}
