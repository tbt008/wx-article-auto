package com.wechat.publisher.adapter.repository;

import com.wechat.publisher.common.model.WechatAccount;
import java.util.List;
import java.util.Optional;

/**
 * 公众号账号仓储端口，业务层只关心账号配置读写，不感知存储介质。
 */
public interface WechatAccountRepository {

    /**
     * 保存账号配置。
     *
     * @param account 账号配置
     * @return 保存后的账号配置
     */
    WechatAccount save(WechatAccount account);

    /**
     * 按 ID 查询账号。
     *
     * @param id 账号 ID
     * @return 账号配置
     */
    Optional<WechatAccount> findById(String id);

    /**
     * 查询所有账号。
     *
     * @return 账号列表
     */
    List<WechatAccount> findAll();

    List<WechatAccount> findByUserId(Long userId);

    Optional<WechatAccount> findFirstByUserId(Long userId);

    void deleteById(String id);
}
