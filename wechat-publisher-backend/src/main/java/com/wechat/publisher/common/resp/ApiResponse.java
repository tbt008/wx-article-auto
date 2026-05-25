package com.wechat.publisher.common.resp;

/**
 * HTTP 接口统一响应体，方便前端和本地 skill 用一致方式处理成功与失败。
 *
 * @param success 请求是否完成业务处理
 * @param message 给用户或调用方展示的结果说明
 * @param data    成功时返回的业务数据
 * @param <T>     业务数据类型
 */
public record ApiResponse<T>(boolean success, String message, T data) {

    /**
     * 构造成功响应。
     *
     * @param data 业务数据
     * @param <T>  业务数据类型
     * @return 成功响应
     */
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, "ok", data);
    }

    /**
     * 构造失败响应。
     *
     * @param message 失败原因
     * @param <T>     业务数据类型
     * @return 失败响应
     */
    public static <T> ApiResponse<T> fail(String message) {
        return new ApiResponse<>(false, message, null);
    }
}
