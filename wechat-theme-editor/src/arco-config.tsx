import type { ReactNode } from 'react';
import { ConfigProvider } from '@arco-design/web-react';
import zhCN from '@arco-design/web-react/es/locale/zh-CN';

type ArcoAppProviderProps = {
  children: ReactNode;
};

export function ArcoAppProvider({ children }: ArcoAppProviderProps) {
  return (
    <ConfigProvider
      locale={zhCN}
      autoInsertSpaceInButton={false}
      size="default"
      componentConfig={{
        Button: { shape: 'square' },
        Card: { bordered: true },
        Input: { allowClear: true },
        'Input.TextArea': { allowClear: true, autoSize: { minRows: 3, maxRows: 8 } },
        Select: { allowClear: false, showSearch: false },
        Modal: { maskClosable: false, unmountOnExit: true },
        Upload: { showUploadList: false },
      }}
    >
      {children}
    </ConfigProvider>
  );
}
