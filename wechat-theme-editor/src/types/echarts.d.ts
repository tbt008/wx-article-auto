declare module 'echarts' {
  export type EChartsOption = Record<string, unknown>;

  export type ECharts = {
    setOption: (option: EChartsOption) => void;
    resize: () => void;
    dispose: () => void;
  };

  export function init(element: HTMLElement): ECharts;
}
