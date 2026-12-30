import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import * as echarts from 'echarts';
import type { ECharts, EChartsOption } from 'echarts';
import { useThemePreference } from '@/stores/theme-store';

export interface EChartProps {
  option: EChartsOption;
  height?: string | number;
  className?: string;
  loading?: boolean;
}

export interface EChartRef {
  getInstance: () => ECharts | null;
  exportToPng: () => string | null;
}

export const EChart = forwardRef<EChartRef, EChartProps>(
  ({ option, height = 320, className, loading = false }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<ECharts | null>(null);
    const { isDark } = useThemePreference();

    useImperativeHandle(ref, () => ({
      getInstance: () => chartRef.current,
      exportToPng: () => {
        if (!chartRef.current) return null;
        return chartRef.current.getDataURL({
          type: 'png',
          pixelRatio: 2,
          backgroundColor: isDark ? '#0d1b33' : '#ffffff',
        });
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;
      const chart = echarts.init(containerRef.current, undefined, { renderer: 'canvas' });
      chartRef.current = chart;

      const observer = new ResizeObserver(() => {
        chart.resize();
      });
      observer.observe(containerRef.current);

      return () => {
        observer.disconnect();
        chart.dispose();
        chartRef.current = null;
      };
    }, []);

    useEffect(() => {
      if (!chartRef.current) return;
      const textColor = isDark ? '#95a7c4' : '#53627a';
      const splitLineColor = isDark ? '#1e3456' : '#e1e8f2';
      const tooltipBg = isDark ? '#0d1b33' : '#ffffff';
      const tooltipBorder = isDark ? '#2a4875' : '#cad5e2';
      const tooltipText = isDark ? '#f3f6fb' : '#0b1b33';

      chartRef.current.setOption(
        {
          backgroundColor: 'transparent',
          textStyle: {
            fontFamily: 'Inter, system-ui, sans-serif',
            color: textColor,
          },
          tooltip: {
            backgroundColor: tooltipBg,
            borderColor: tooltipBorder,
            borderWidth: 1,
            textStyle: {
              color: tooltipText,
              fontSize: 12,
              fontFamily: 'Inter, system-ui, sans-serif',
            },
          },
          ...option,
          xAxis: Array.isArray(option.xAxis)
            ? option.xAxis.map((x) => ({
                axisLine: { lineStyle: { color: splitLineColor } },
                axisLabel: { color: textColor, fontSize: 11 },
                ...x,
              }))
            : option.xAxis
              ? {
                  axisLine: { lineStyle: { color: splitLineColor } },
                  axisLabel: { color: textColor, fontSize: 11 },
                  ...option.xAxis,
                }
              : undefined,
          yAxis: Array.isArray(option.yAxis)
            ? option.yAxis.map((y) => ({
                splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
                axisLabel: { color: textColor, fontSize: 11 },
                ...y,
              }))
            : option.yAxis
              ? {
                  splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
                  axisLabel: { color: textColor, fontSize: 11 },
                  ...option.yAxis,
                }
              : undefined,
        },
        true
      );
    }, [option, isDark]);

    useEffect(() => {
      if (!chartRef.current) return;
      if (loading) {
        chartRef.current.showLoading('default', {
          text: 'Loading series...',
          color: '#1b5cd6',
          textColor: isDark ? '#95a7c4' : '#53627a',
          maskColor: isDark ? 'rgba(13, 27, 51, 0.7)' : 'rgba(255, 255, 255, 0.7)',
        });
      } else {
        chartRef.current.hideLoading();
      }
    }, [loading, isDark]);

    return <div ref={containerRef} style={{ height, width: '100%' }} className={className} />;
  }
);

EChart.displayName = 'EChart';
