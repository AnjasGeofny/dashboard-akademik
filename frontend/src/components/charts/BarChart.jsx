import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { setTooltip } from '../../utils/chartTooltip';
import useResizeObserver from '../../hooks/useResizeObserver';

export default function BarChart({ data, xKey, yKey, color = '#003572', yLabel = '', onBarClick, valueDecimals = 1, yDomain }) {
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

    // Scales
    const x = d3.scaleBand()
      .domain(data.map((d) => d[xKey]))
      .range([0, width])
      .padding(0.35);

    const y = d3.scaleLinear()
      .domain(yDomain || [0, Math.max(1, d3.max(data, (d) => d[yKey]) * 1.1)])
      .range([height, 0])
      .nice();

    // Grid lines
    g.append('g')
      .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(''))
      .call((g) => g.selectAll('line').attr('stroke', '#e8edf3').attr('stroke-dasharray', '3,3'))
      .call((g) => g.select('.domain').remove());

    // X axis
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x))
      .call((g) => g.select('.domain').attr('stroke', '#dce4ed'))
      .call((g) => {
        g.selectAll('text')
          .attr('fill', '#536580')
          .attr('font-size', '11px')
          .attr('font-family', 'Poppins, sans-serif')
          .attr('transform', data.length > 8 ? 'rotate(-35)' : 'rotate(0)')
          .style('text-anchor', data.length > 8 ? 'end' : 'middle');
      })
      .call((g) => g.selectAll('line').attr('stroke', '#dce4ed'));

    // Y axis
    const yAxis = d3.axisLeft(y).ticks(5);
    if (valueDecimals === 0) {
      yAxis.tickValues(y.ticks(5).filter(Number.isInteger)).tickFormat(d3.format('d'));
    }
    g.append('g')
      .call(yAxis)
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('text').attr('fill', '#536580').attr('font-size', '11px').attr('font-family', 'Poppins, sans-serif'))
      .call((g) => g.selectAll('line').remove());

    if (yLabel) {
      g.append('text')
        .attr('transform', 'rotate(-90)')
        .attr('y', -40)
        .attr('x', -height / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#5f6f84')
        .attr('font-size', '11px')
        .attr('font-family', 'Poppins, sans-serif')
        .text(yLabel);
    }

    // Color scale for bars
    const colorScale = typeof color === 'function' ? color : () => color;

    // Bars with rounded tops
    const tooltip = d3.select(tooltipRef.current);

    g.selectAll('.bar')
      .data(data)
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', (d) => x(d[xKey]))
      .attr('width', x.bandwidth())
      .attr('y', height)
      .attr('height', 0)
      .attr('rx', 5)
      .attr('ry', 5)
      .attr('fill', (d, i) => colorScale(d, i))
      .attr('cursor', onBarClick ? 'pointer' : 'default')
      .on('mouseenter', function (event, d) {
        d3.select(this).transition().duration(150).attr('opacity', 0.75);
        tooltip
          .classed('visible', true)
          .call(setTooltip, d[xKey], [`${yLabel || 'Nilai'}: ${typeof d[yKey] === 'number' ? d[yKey].toFixed(valueDecimals) : d[yKey]}`])
          .style('left', `${event.offsetX + 12}px`)
          .style('top', `${event.offsetY - 12}px`);
      })
      .on('mouseleave', function () {
        d3.select(this).transition().duration(150).attr('opacity', 1);
        tooltip.classed('visible', false);
      })
      .on('click', function (event, d) {
        if (onBarClick) onBarClick(d);
      })
      .transition()
      .duration(700)
      .delay((_, i) => i * 50)
      .ease(d3.easeCubicOut)
      .attr('y', (d) => y(d[yKey]))
      .attr('height', (d) => height - y(d[yKey]));

    // Value labels on top
    g.selectAll('.bar-label')
      .data(data)
      .enter()
      .append('text')
      .attr('class', 'bar-label')
      .attr('x', (d) => x(d[xKey]) + x.bandwidth() / 2)
      .attr('y', (d) => y(d[yKey]) - 8)
      .attr('text-anchor', 'middle')
      .attr('fill', '#536580')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('font-family', 'Poppins, sans-serif')
      .text((d) => typeof d[yKey] === 'number' ? d[yKey].toFixed(valueDecimals) : d[yKey])
      .attr('opacity', 0)
      .transition()
      .delay(800)
      .duration(300)
      .attr('opacity', 1);

    return () => {
      svg.selectAll('*').interrupt();
      svg.selectAll('.bar').on('mouseenter', null).on('mouseleave', null).on('click', null);
      tooltip.classed('visible', false);
    };
  }, [data, dimensions, xKey, yKey, color, yLabel, onBarClick, valueDecimals, yDomain]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
      <div ref={tooltipRef} className="d3-tooltip" />
    </div>
  );
}
