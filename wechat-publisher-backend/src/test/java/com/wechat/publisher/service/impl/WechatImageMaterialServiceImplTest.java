package com.wechat.publisher.service.impl;

import com.wechat.publisher.adapter.port.WechatDraftPort;
import com.wechat.publisher.common.model.WechatAccount;
import com.wechat.publisher.common.model.WechatImageMaterial;
import com.wechat.publisher.infrastructure.adapter.repository.InMemoryWechatImageMaterialRepository;
import com.wechat.publisher.service.WechatAccountService;
import java.io.InputStream;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class WechatImageMaterialServiceImplTest {

    private static final Long USER_ID = 1L;
    private static final String ACCOUNT_ID = "acc_test";

    @Test
    void deleteRemovesMaterialMappingFromAccountList() {
        InMemoryWechatImageMaterialRepository repository = new InMemoryWechatImageMaterialRepository();
        WechatImageMaterialServiceImpl service = new WechatImageMaterialServiceImpl(
                repository,
                new StubWechatAccountService(),
                new StubWechatDraftPort()
        );
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "image.png",
                "image/png",
                new byte[]{1, 2, 3}
        );
        WechatImageMaterial material = service.upload(USER_ID, ACCOUNT_ID, "content", file);

        service.delete(material.id());

        assertThat(service.list(USER_ID, ACCOUNT_ID)).isEmpty();
        assertThat(repository.findById(material.id())).isEmpty();
    }

    @Test
    void deleteRejectsUnknownMaterial() {
        WechatImageMaterialServiceImpl service = new WechatImageMaterialServiceImpl(
                new InMemoryWechatImageMaterialRepository(),
                new StubWechatAccountService(),
                new StubWechatDraftPort()
        );

        assertThatThrownBy(() -> service.delete("missing"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("微信图片素材不存在");
    }

    private static final class StubWechatAccountService implements WechatAccountService {
        @Override
        public WechatAccount save(com.wechat.publisher.trigger.http.req.SaveAccountRequest request) {
            throw new UnsupportedOperationException();
        }

        @Override
        public List<WechatAccount> list() {
            return List.of();
        }

        @Override
        public List<WechatAccount> list(Long userId) {
            return List.of();
        }

        @Override
        public WechatAccount requireAccount(String id) {
            return requireAccount(USER_ID, id);
        }

        @Override
        public WechatAccount requireAccount(Long userId, String id) {
            if (!USER_ID.equals(userId) || !ACCOUNT_ID.equals(id)) {
                throw new IllegalArgumentException("公众号账号不存在：" + id);
            }
            Instant now = Instant.now();
            return new WechatAccount(ACCOUNT_ID, USER_ID, "测试公众号", "app-id", "secret", "作者", "", now, now);
        }

        @Override
        public void delete(String id) {
            throw new UnsupportedOperationException();
        }

        @Override
        public com.wechat.publisher.trigger.http.resp.CoverMaterialResponse uploadDefaultCover(Long userId, String accountId, MultipartFile file) {
            throw new UnsupportedOperationException();
        }
    }

    private static final class StubWechatDraftPort implements WechatDraftPort {
        @Override
        public DraftResult addDraft(WechatAccount account, String title, String author, String digest, String contentHtml, String thumbMediaId, String contentSourceUrl) {
            throw new UnsupportedOperationException();
        }

        @Override
        public String uploadCoverMaterial(WechatAccount account, InputStream inputStream, String filename, String contentType) {
            return "media-id";
        }

        @Override
        public String uploadContentImage(WechatAccount account, InputStream inputStream, String filename, String contentType) {
            return "https://mmbiz.qpic.cn/test.png";
        }

        @Override
        public MaterialContent getMaterialContent(WechatAccount account, String mediaId) {
            throw new UnsupportedOperationException();
        }

        @Override
        public MaterialContent getImageUrlContent(String imageUrl) {
            throw new UnsupportedOperationException();
        }
    }
}
