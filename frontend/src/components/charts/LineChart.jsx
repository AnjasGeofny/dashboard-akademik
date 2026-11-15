import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { setTooltip } from '../../utils/chartTooltip';
import useResizeObserver from '../../hooks/useResizeObserver';

export default function LineChart({ data, xKey, yKey, color = '#003572', yDomain, yLabel = '' }) {
  const [containerRef, dimensions] = useResizeObserver();
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);

  useEffect(() => {
    if (!data || data.length === 0 || dimensions.width === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    if (width <= 0 || height <= 0) return;

    const g = svg
      .attr('viewBox', `0 0 ${dimensions.width} ${dimensions.height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const x = d3.scalePoint()
      .domain(data.map((d) => d[xKey]))
      .range([0, width])
      .padding(0.5);

    const yMin = yDomain ? yDomain[0] : 0;
    const yMax = yDomain ? yDomain[1] : 100;

    const y = d3.scaleLinear()
      .domain([yMin, yMax])
      .range([height, 0])
      .nice();

    // Grid lines
    g.append('g')
      .attr('class', 'grid')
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

    // Area gradient - using school navy blue
    const gradientId = `line-area-gradient-${Math.random().toString(36).substr(2, 9)}`;
    const areaGradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', gradientId)
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%');
    areaGradient.append('stop').attr('offset', '0%').attr('stop-color', color).attr('stop-opacity', 0.18);
    areaGradient.append('stop').attr('offset', '100%').attr('stop-color', color).attr('stop-opacity', 0);

    // Area
    const area = d3.area()
      .defined((d) => Number.isFinite(d[yKey]))
      .x((d) => x(d[xKey]))
      .y0(height)
      .y1((d) => y(d[yKey]))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill', `url(#${gradientId})`)
      .attr('d', area)
      .attr('opacity', 0)
      .transition()
      .duration(900)
      .attr('opacity', 1);

    // Line
    const line = d3.line()
      .defined((d) => Number.isFinite(d[yKey]))
      .x((d) => x(d[xKey]))
      .y((d) => y(d[yKey]))
      .curve(d3.curveMonotoneX);

    const path = g.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', color)
      .attr('stroke-width', 2.5)
      .attr('d', line);

    // Animate line
    const totalLength = path.node().getTotalLength();
    path
      .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
      .attr('stroke-dashoffset', totalLength)
      .transition()
      .duration(1200)
      .ease(d3.easeCubicOut)
      .attr('stroke-dashoffset', 0);

    // Dots
    const dots = g.selectAll('.dot')
      .data(data.filter((d) => Number.isFinite(d[yKey])))
      .enter()
      .append('circle')
      .attr('class', 'dot')
      .attr('cx', (d) => x(d[xKey]))
      .attr('cy', (d) => y(d[yKey]))
      .attr('r', 0)
      .attr('fill', '#fff')
      .attr('stroke', color)
      .attr('stroke-width', 2.5);

    dots.transition()
      .delay((_, i) => 900 + i * 100)
      .duration(300)
      .attr('r', 4.5);

    // Tooltip
    const tooltip = d3.select(tooltipRef.current);

    dots
      .on('mouseenter', function (event, d) {
        d3.select(this).transition().duration(150).attr('r', 7).attr('stroke-width', 3);
        tooltip
          .classed('visible', true)
          .call(setTooltip, d[xKey], [`${yLabel || 'Nilai'}: ${d[yKey].toFixed(1)}`])
          .style('left', `${event.offsetX + 12}px`)
          .style('top', `${event.offsetY - 12}px`);
      })
      .on('mouseleave', function () {
        d3.select(this).transition().duration(150).attr('r', 4.5).attr('stroke-width', 2.5);
        tooltip.classed('visible', false);
      });

    return () => {
      svg.selectAll('*').interrupt().on('mouseenter', null).on('mouseleave', null);
      tooltip.classed('visible', false);
    };
  }, [data, dimensions, xKey, yKey, color, yDomain, yLabel]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
      <div ref={tooltipRef} className="d3-tooltip" />
    </div>
  );
}
