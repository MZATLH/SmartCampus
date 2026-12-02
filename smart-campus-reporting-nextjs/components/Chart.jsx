'use client';

import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

const PALETTE = [
  '#6366f1',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
  '#14b8a6',
  '#94a3b8',
];

export default function DashboardChart({ type, labels = [], values = [], label = 'Laporan' }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return undefined;

    chartRef.current = new Chart(canvasRef.current, {
      type,
      data: {
        labels,
        datasets: [
          {
            label,
            data: values,
            backgroundColor: type === 'line' ? 'rgba(99, 102, 241, 0.15)' : PALETTE,
            borderColor: '#6366f1',
            borderWidth: type === 'line' ? 2.5 : 1,
            fill: type === 'line',
            tension: 0.35,
            pointBackgroundColor: '#6366f1',
            pointRadius: type === 'line' ? 3 : 0,
            borderRadius: type === 'bar' ? 8 : 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: type === 'doughnut',
            position: 'bottom',
            labels: { boxWidth: 10, usePointStyle: true, font: { size: 11 } },
          },
        },
        scales:
          type === 'doughnut'
            ? undefined
            : {
                x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                y: {
                  beginAtZero: true,
                  ticks: { precision: 0, font: { size: 11 } },
                  grid: { color: '#f1f5f9' },
                },
              },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [type, JSON.stringify(labels), JSON.stringify(values), label]);

  return <canvas ref={canvasRef} />;
}
