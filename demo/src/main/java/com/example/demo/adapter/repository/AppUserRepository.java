package com.example.demo.adapter.repository;

import com.example.demo.common.model.AppUser;
import java.util.Optional;

/**
 * 后台用户仓储端口。
 */
public interface AppUserRepository {

    Optional<AppUser> findByUsername(String username);
}
