import { useEffect, useId, useRef, useState } from 'react';
import * as d3 from 'd3';
import useResizeObserver from '../../hooks/useResizeObserver';

const statuses = [
  { key: 'baik', label: 'Baik', color: 'primary-light' },
  { key: 'dipantau', label: 'Perlu Dipantau', color: 'chart-warning' },
  { key: 'perhatian', label: 'Perlu Perhatian', color: 'chart-danger' },
  { key: 'incomplete', label: 'Data belum lengkap', color: 'text-muted' },
];

export default function ClassMonitoringChart({ data }) {
  const [containerRef, dimensions] = useResizeObserver();
  const svgRef = useRef(null);
  const rootRef = useRef(null);
  const clipPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [tooltipRecord, setTooltip] = useState(null);
  const tooltip = data.find((entry) => entry.classId === tooltipRecord?.classId);

  useEffect(() => {
    if (!tooltip) return;
    const dismiss = (event) => {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !rootRef.current?.contains(event.target))) setTooltip(null);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [tooltip]);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const focusedClassId = svgRef.current.contains(document.activeElement)
      ? document.activeElement.getAttribute('data-class-id') : null;
    svg.selectAll('*').remove();
    if (!data.length || !dimensions.width || !dimensions.height) return;

    const margin = { top: 24, right: 20, bottom: 40, left: 45 };
    const chartWidth = Math.max(dimensions.width, data.length * 44 + margin.left + margin.right);
    const width = chartWidth - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;
    if (width <= 0 || height <= 0) return;

    svg.attr('viewBox', `0 0 ${chartWidth} ${dimensions.height}`).style('width', `${chartWidth}px`);
    const chart = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
    const x = d3.scaleBand().domain(data.map((entry) => entry.classId)).range([0, width]);
    const y = d3.scaleLinear().domain([0, Math.max(1, d3.max(data, (entry) => entry.total) * 1.1)]).nice().range([height, 0]);
    const barWidth = Math.min(72, x.bandwidth() * 0.68);
    const barOffset = (x.bandwidth() - barWidth) / 2;
    const ticks = y.ticks(5).filter(Number.isInteger);

    chart.append('g')
      .call(d3.axisLeft(y).tickValues(ticks).tickFormat(d3.format('d')).tickSize(-width))
      .call((axis) => axis.select('.domain').remove())
      .call((axis) => axis.selectAll('line').attr('stroke', 'var(--color-border)').attr('stroke-dasharray', '3,4'))
      .call((axis) => axis.selectAll('text').attr('fill', 'var(--color-text-muted)').attr('font-size', 11));

    chart.append('line').attr('x1', 0).attr('x2', width).attr('y1', height).attr('y2', height)
      .attr('stroke', 'var(--color-border)');
    chart.append('text').attr('transform', 'rotate(-90)').attr('x', -height / 2).attr('y', -32)
      .attr('text-anchor', 'middle').attr('fill', 'var(--color-text-muted)').attr('font-size', 11).text('Jumlah siswa');

    const stack = d3.stack().keys(statuses.map((status) => status.key))(data);
    const rows = chart.selectAll('.class-monitoring-row').data(data).join('g')
      .attr('class', 'class-monitoring-row')
      .attr('data-class-id', (entry) => entry.classId)
      .attr('transform', (entry) => `translate(${x(entry.classId)},0)`)
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', (entry) => `Kelas ${entry.label}, ${entry.total} siswa. Baik ${entry.baik}, perlu dipantau ${entry.dipantau}, perlu perhatian ${entry.perhatian}. Tampilkan rincian.`)
      .style('cursor', 'pointer')
      .on('mouseenter', (_, entry) => setTooltip(entry))
      .on('mouseleave', () => setTooltip(null))
      .on('focus', (_, entry) => setTooltip(entry))
      .on('blur', () => setTooltip(null))
      .on('click', (_, entry) => setTooltip(entry))
      .on('keydown', (event, entry) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setTooltip(entry);
        }
      });

    rows.append('rect')
      .attr('x', 0).attr('y', -24)
      .attr('width', x.bandwidth()).attr('height', height + 52).attr('rx', 6)
      .attr('fill', 'transparent');

    rows.append('text').attr('x', x.bandwidth() / 2).attr('y', height + 21)
      .attr('text-anchor', 'middle').attr('fill', 'var(--color-text-secondary)').attr('font-size', 11)
      .text((entry) => entry.label);

    rows.each(function (entry, index) {
      const row = d3.select(this);
      const clipId = `class-bar-${clipPrefix}-${index}`;
      row.append('clipPath').attr('id', clipId).append('rect')
        .attr('x', barOffset).attr('y', y(entry.total)).attr('width', barWidth)
        .attr('height', height - y(entry.total)).attr('rx', 5);
      const segments = row.append('g').attr('clip-path', `url(#${clipId})`);
      statuses.forEach((status, statusIndex) => {
        const segment = stack[statusIndex][index];
        const segmentHeight = y(segment[0]) - y(segment[1]);
        if (!entry[status.key]) return;
        segments.append('rect').attr('class', 'status-segment')
          .attr('x', barOffset).attr('y', y(segment[1])).attr('width', barWidth).attr('height', segmentHeight)
          .attr('fill', `var(--color-${status.color})`);
      });
    });

    rows.append('text').attr('class', 'class-total')
      .attr('x', x.bandwidth() / 2).attr('y', (entry) => y(entry.total) - 10).attr('text-anchor', 'middle')
      .attr('fill', 'var(--color-text-secondary)').attr('font-size', 11).attr('font-weight', 600)
      .text((entry) => entry.total);

    if (focusedClassId) rows.filter((entry) => entry.classId === focusedClassId).node()?.focus();

    return () => {
      rows.on('click', null).on('keydown', null).on('mouseenter', null).on('mouseleave', null).on('focus', null).on('blur', null);
      svg.selectAll('*').interrupt();
    };
  }, [data, dimensions, clipPrefix]);

  return (
    <div ref={rootRef} className="relative flex h-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-text-secondary" aria-label="Legenda status monitoring">
        {statuses.map((status) => (
          <span key={status.key} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: `var(--color-${status.color})` }} aria-hidden="true" />
            {status.label}
          </span>
        ))}
      </div>
      <div ref={containerRef} className="min-h-0 flex-1 overflow-x-auto">
        <svg ref={svgRef} className="h-full font-sans" role="group" aria-label="Jumlah siswa dan status monitoring per kelas" />
      </div>
      {tooltip && (
        <div className="pointer-events-none absolute right-0 top-8 z-10 w-52 max-w-full rounded-lg bg-sidebar p-3 text-xs text-white shadow-lg" role="status">
          <p className="font-semibold">Kelas {tooltip.label} · {tooltip.total} siswa</p>
          <dl className="mt-2 space-y-1">
            {statuses.map((status) => (
              <div key={status.key} className="flex justify-between gap-4">
                <dt>{status.label}</dt>
                <dd className="font-semibold tabular-nums">{tooltip[status.key]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
