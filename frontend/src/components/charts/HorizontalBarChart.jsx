import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { setTooltip } from '../../utils/chartTooltip';
import useResizeObserver from '../../hooks/useResizeObserver';

export default function HorizontalBarChart({ data, labelKey, valueKey, color = '#003572', valueLabel = '' }) {
  const [containerRef, dimensions] = useResizeObserver();
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);

  useEffect(() => {
    if (!data || data.length === 0 || dimensions.width === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 10, right: 60, bottom: 20, left: 75 };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    if (width <= 0 || height <= 0) return;

    const g = svg
      .attr('viewBox', `0 0 ${dimensions.width} ${dimensions.height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Sort by value descending
    const sorted = [...data].sort((a, b) => b[valueKey] - a[valueKey]);

    // Scales
    const y = d3.scaleBand()
      .domain(sorted.map((d) => d[labelKey]))
      .range([0, height])
      .padding(0.3);

    const x = d3.scaleLinear()
      .domain([0, d3.max(sorted, (d) => d[valueKey]) * 1.1])
      .range([0, width])
      .nice();

    // Grid
    g.append('g')
      .call(d3.axisBottom(x).ticks(5).tickSize(height).tickFormat(''))
      .call((g) => g.selectAll('line').attr('stroke', '#e8edf3').attr('stroke-dasharray', '3,3'))
      .call((g) => g.select('.domain').remove());

    // Y axis (labels)
    g.append('g')
      .call(d3.axisLeft(y).tickSize(0))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('text').attr('fill', '#1a2332').attr('font-size', '12px').attr('font-weight', '500').attr('font-family', 'Poppins, sans-serif'));

    // Color scale
    const colorScale = d3.scaleLinear()
      .domain([d3.min(sorted, (d) => d[valueKey]), d3.max(sorted, (d) => d[valueKey])])
      .range(['#2b7dd6', color]);

    const tooltip = d3.select(tooltipRef.current);

    // Bars
    g.selectAll('.bar')
      .data(sorted)
      .enter()
      .append('rect')
      .attr('y', (d) => y(d[labelKey]))
      .attr('x', 0)
      .attr('height', y.bandwidth())
      .attr('width', 0)
      .attr('rx', 5)
      .attr('fill', (d) => colorScale(d[valueKey]))
      .on('mouseenter', function (event, d) {
        d3.select(this).transition().duration(150).attr('opacity', 0.75);
        tooltip
          .classed('visible', true)
          .call(setTooltip, d[labelKey], [`${valueLabel || 'Nilai'}: ${d[valueKey].toFixed(1)}`])
          .style('left', `${event.offsetX + 12}px`)
          .style('top', `${event.offsetY - 12}px`);
      })
      .on('mouseleave', function () {
        d3.select(this).transition().duration(150).attr('opacity', 1);
        tooltip.classed('visible', false);
      })
      .transition()
      .duration(700)
      .delay((_, i) => i * 50)
      .ease(d3.easeCubicOut)
      .attr('width', (d) => x(d[valueKey]));

    // Value labels
    g.selectAll('.val-label')
      .data(sorted)
      .enter()
      .append('text')
      .attr('y', (d) => y(d[labelKey]) + y.bandwidth() / 2)
      .attr('x', (d) => x(d[valueKey]) + 8)
      .attr('dy', '0.35em')
      .attr('fill', '#536580')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('font-family', 'Poppins, sans-serif')
      .text((d) => d[valueKey].toFixed(1))
      .attr('opacity', 0)
      .transition()
      .delay(800)
      .duration(300)
      .attr('opacity', 1);

    return () => {
      svg.selectAll('*').interrupt().on('mouseenter', null).on('mouseleave', null);
      tooltip.classed('visible', false);
    };
  }, [data, dimensions, labelKey, valueKey, color, valueLabel]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
      <div ref={tooltipRef} className="d3-tooltip" />
    </div>
  );
}
