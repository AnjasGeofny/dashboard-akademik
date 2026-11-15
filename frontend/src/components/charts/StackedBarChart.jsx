import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { setTooltip } from '../../utils/chartTooltip';
import useResizeObserver from '../../hooks/useResizeObserver';

const COLORS = {
  Hadir: '#059669',
  Izin: '#0055a4',
  Sakit: '#d97706',
  Alpha: '#dc2626',
};

export default function StackedBarChart({ data, xKey, keys = ['hadir', 'izin', 'sakit', 'alpha'], labels = ['Hadir', 'Izin', 'Sakit', 'Alpha'] }) {
  const [containerRef, dimensions] = useResizeObserver();
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);

  useEffect(() => {
    if (!data || data.length === 0 || dimensions.width === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 20, right: 20, bottom: 50, left: 50 };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    if (width <= 0 || height <= 0) return;

    const g = svg
      .attr('viewBox', `0 0 ${dimensions.width} ${dimensions.height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Stack the data
    const stack = d3.stack().keys(keys);
    const stackedData = stack(data);

    // Scales
    const x = d3.scaleBand()
      .domain(data.map((d) => d[xKey]))
      .range([0, width])
      .padding(0.35);

    const y = d3.scaleLinear()
      .domain([0, d3.max(data, (d) => keys.reduce((sum, k) => sum + (d[k] || 0), 0)) * 1.05])
      .range([height, 0])
      .nice();

    const color = d3.scaleOrdinal()
      .domain(labels)
      .range(labels.map((l) => COLORS[l] || '#5f6f84'));

    // Grid
    g.append('g')
      .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(''))
      .call((g) => g.selectAll('line').attr('stroke', '#e8edf3').attr('stroke-dasharray', '3,3'))
      .call((g) => g.select('.domain').remove());

    // X axis
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x))
      .call((g) => g.select('.domain').attr('stroke', '#dce4ed'))
      .call((g) => g.selectAll('text').attr('fill', '#536580').attr('font-size', '11px').attr('font-family', 'Poppins, sans-serif'))
      .call((g) => g.selectAll('line').attr('stroke', '#dce4ed'));

    // Y axis
    g.append('g')
      .call(d3.axisLeft(y).ticks(5))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('text').attr('fill', '#536580').attr('font-size', '11px').attr('font-family', 'Poppins, sans-serif'))
      .call((g) => g.selectAll('line').remove());

    const tooltip = d3.select(tooltipRef.current);

    // Stacked bars
    g.selectAll('.layer')
      .data(stackedData)
      .enter()
      .append('g')
      .attr('class', 'layer')
      .attr('fill', (d, i) => color(labels[i]))
      .selectAll('rect')
      .data((d) => d)
      .enter()
      .append('rect')
      .attr('x', (d) => x(d.data[xKey]))
      .attr('width', x.bandwidth())
      .attr('y', height)
      .attr('height', 0)
      .attr('rx', 3)
      .on('mouseenter', function (event, d) {
        d3.select(this).transition().duration(150).attr('opacity', 0.75);
        const klass = d.data[xKey];
        const rows = keys.map((k, i) => `${labels[i]}: ${d.data[k]}`);
        tooltip
          .classed('visible', true)
          .call(setTooltip, klass, rows)
          .style('left', `${event.offsetX + 12}px`)
          .style('top', `${event.offsetY - 12}px`);
      })
      .on('mouseleave', function () {
        d3.select(this).transition().duration(150).attr('opacity', 1);
        tooltip.classed('visible', false);
      })
      .transition()
      .duration(700)
      .delay((_, i) => i * 30)
      .ease(d3.easeCubicOut)
      .attr('y', (d) => y(d[1]))
      .attr('height', (d) => y(d[0]) - y(d[1]));

    // Legend
    const legend = g.append('g')
      .attr('transform', `translate(0, ${height + 30})`);

    labels.forEach((label, i) => {
      const lg = legend.append('g')
        .attr('transform', `translate(${i * 95}, 0)`);

      lg.append('rect')
        .attr('width', 12)
        .attr('height', 12)
        .attr('rx', 3)
        .attr('fill', color(label));

      lg.append('text')
        .attr('x', 16)
        .attr('y', 10)
        .attr('fill', '#536580')
        .attr('font-size', '11px')
        .attr('font-family', 'Poppins, sans-serif')
        .attr('font-weight', '500')
        .text(label);
    });

    return () => {
      svg.selectAll('*').interrupt().on('mouseenter', null).on('mouseleave', null);
      tooltip.classed('visible', false);
    };
  }, [data, dimensions, xKey, keys, labels]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
      <div ref={tooltipRef} className="d3-tooltip" />
    </div>
  );
}
