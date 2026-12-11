import React, { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PieController,
  Plugin,
  PointElement,
  ScatterController,
  Tooltip,
} from 'chart.js';

Chart.register(
  BarController,
  DoughnutController,
  PieController,
  LineController,
  ScatterController,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

Chart.defaults.font.family = "'DM Sans', system-ui, -apple-system, sans-serif";
Chart.defaults.color = '#334155';

function shadeColor(color: unknown, amount: number): string {
  if (typeof color !== 'string') return '#312E81';
  const hex = color.trim();
  if (hex.startsWith('#')) {
    let clean = hex.slice(1);
    if (clean.length === 3) {
      clean = clean
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (clean.length === 6) {
      const num = parseInt(clean, 16);
      if (!Number.isNaN(num)) {
        const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
        const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
        const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
        return `rgb(${r}, ${g}, ${b})`;
      }
    }
  }
  const rgbMatch = hex.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    const r = Math.min(255, Math.max(0, Number(rgbMatch[1]) + amount));
    const g = Math.min(255, Math.max(0, Number(rgbMatch[2]) + amount));
    const b = Math.min(255, Math.max(0, Number(rgbMatch[3]) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }
  return hex;
}

const extrude3DPlugin: Plugin = {
  id: 'extrude3DPlugin',
  beforeDatasetDraw(chart, args) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(args.index);
    if (!meta || meta.hidden) return;

    if (meta.type === 'doughnut' || meta.type === 'pie') {
      const depth = 11;
      ctx.save();
      for (let layer = depth; layer >= 1; layer--) {
        meta.data.forEach((el) => {
          const props = el.getProps(
            ['x', 'y', 'startAngle', 'endAngle', 'innerRadius', 'outerRadius', 'options'],
            true
          ) as {
            x: number;
            y: number;
            startAngle: number;
            endAngle: number;
            innerRadius: number;
            outerRadius: number;
            options?: { backgroundColor?: string };
          };
          if (props.endAngle <= props.startAngle) return;
          const baseColor = props.options?.backgroundColor || '#6366F1';
          ctx.beginPath();
          ctx.arc(props.x, props.y + layer, props.outerRadius, props.startAngle, props.endAngle);
          if (props.innerRadius > 0) {
            ctx.arc(
              props.x,
              props.y + layer,
              props.innerRadius,
              props.endAngle,
              props.startAngle,
              true
            );
          } else {
            ctx.lineTo(props.x, props.y + layer);
          }
          ctx.closePath();
          ctx.fillStyle = shadeColor(baseColor, -48);
          ctx.fill();
          if (layer === depth) {
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = '#1E1B4B';
            ctx.stroke();
          }
        });
      }
      ctx.restore();
    }

    if (meta.type === 'line') {
      ctx.save();
      ctx.shadowColor = 'rgba(79, 70, 229, 0.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 6;
    }
  },
  afterDatasetDraw(chart, args) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(args.index);
    if (!meta || meta.hidden) return;

    if (meta.type === 'line') {
      ctx.restore();
      return;
    }

    if (meta.type === 'doughnut' || meta.type === 'pie') {
      ctx.save();
      meta.data.forEach((el) => {
        const props = el.getProps(
          ['x', 'y', 'startAngle', 'endAngle', 'innerRadius', 'outerRadius'],
          true
        ) as {
          x: number;
          y: number;
          startAngle: number;
          endAngle: number;
          innerRadius: number;
          outerRadius: number;
        };
        if (props.endAngle <= props.startAngle) return;
        ctx.beginPath();
        ctx.arc(props.x, props.y, props.outerRadius, props.startAngle, props.endAngle);
        if (props.innerRadius > 0) {
          ctx.arc(props.x, props.y, props.innerRadius, props.endAngle, props.startAngle, true);
        } else {
          ctx.lineTo(props.x, props.y);
        }
        ctx.closePath();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#1E1B4B';
        ctx.stroke();
      });
      ctx.restore();
      return;
    }

    if (meta.type === 'bar') {
      ctx.save();
      meta.data.forEach((el) => {
        const props = el.getProps(
          ['x', 'y', 'base', 'width', 'height', 'horizontal', 'options'],
          true
        ) as {
          x: number;
          y: number;
          base: number;
          width: number;
          height: number;
          horizontal: boolean;
          options?: { backgroundColor?: string };
        };

        const baseColor = props.options?.backgroundColor || '#6366F1';
        const dx = 6;
        const dy = -5;

        if (!props.horizontal) {
          const span = props.base - props.y;
          if (Math.abs(span) < 2) return;
          const topY = Math.min(props.y, props.base);
          const bottomY = Math.max(props.y, props.base);
          const leftX = props.x - props.width / 2;
          const rightX = props.x + props.width / 2;

          // Right 3D Face
          ctx.beginPath();
          ctx.moveTo(rightX, topY);
          ctx.lineTo(rightX + dx, topY + dy);
          ctx.lineTo(rightX + dx, bottomY + dy);
          ctx.lineTo(rightX, bottomY);
          ctx.closePath();
          ctx.fillStyle = shadeColor(baseColor, -42);
          ctx.fill();
          ctx.lineWidth = 1.25;
          ctx.strokeStyle = '#1E1B4B';
          ctx.stroke();

          // Top 3D Face
          ctx.beginPath();
          ctx.moveTo(leftX, topY);
          ctx.lineTo(leftX + dx, topY + dy);
          ctx.lineTo(rightX + dx, topY + dy);
          ctx.lineTo(rightX, topY);
          ctx.closePath();
          ctx.fillStyle = shadeColor(baseColor, 36);
          ctx.fill();
          ctx.stroke();

          // Front Comic Ink Outline + Specular Shine
          ctx.strokeRect(leftX, topY, props.width, bottomY - topY);
          if (props.width > 8 && bottomY - topY > 8) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.fillRect(leftX + 2.5, topY + 2.5, Math.max(2, props.width * 0.24), bottomY - topY - 5);
          }
        } else {
          const span = props.x - props.base;
          if (Math.abs(span) < 2) return;
          const leftX = Math.min(props.base, props.x);
          const rightX = Math.max(props.base, props.x);
          const topY = props.y - props.height / 2;
          const bottomY = props.y + props.height / 2;

          // Top 3D Face
          ctx.beginPath();
          ctx.moveTo(leftX, topY);
          ctx.lineTo(leftX + dx, topY + dy);
          ctx.lineTo(rightX + dx, topY + dy);
          ctx.lineTo(rightX, topY);
          ctx.closePath();
          ctx.fillStyle = shadeColor(baseColor, 36);
          ctx.fill();
          ctx.lineWidth = 1.25;
          ctx.strokeStyle = '#1E1B4B';
          ctx.stroke();

          // Right Cap 3D Face
          ctx.beginPath();
          ctx.moveTo(rightX, topY);
          ctx.lineTo(rightX + dx, topY + dy);
          ctx.lineTo(rightX + dx, bottomY + dy);
          ctx.lineTo(rightX, bottomY);
          ctx.closePath();
          ctx.fillStyle = shadeColor(baseColor, -42);
          ctx.fill();
          ctx.stroke();

          // Front Comic Ink Outline + Specular Shine
          ctx.strokeRect(leftX, topY, rightX - leftX, props.height);
          if (rightX - leftX > 10 && props.height > 7) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.fillRect(leftX + 3, topY + 2.5, rightX - leftX - 6, Math.max(2, props.height * 0.25));
          }
        }
      });
      ctx.restore();
    }
  },
};

interface ChartCanvasProps {
  config: ChartConfiguration;
  heightClass?: string;
  ariaLabel: string;
}

export const ChartCanvas: React.FC<ChartCanvasProps> = ({
  config,
  heightClass = 'h-72',
  ariaLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const existingPlugins = config.plugins ?? [];

    chartInstanceRef.current = new Chart(canvas, {
      ...config,
      plugins: [extrude3DPlugin, ...existingPlugins],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 620,
          easing: 'easeOutQuart',
        },
        ...config.options,
        layout: {
          padding: { top: 12, right: 14, bottom: 10, left: 6 },
          ...config.options?.layout,
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [config]);

  return (
    <div className={`relative w-full ${heightClass}`}>
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
};
