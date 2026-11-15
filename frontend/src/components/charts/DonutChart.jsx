import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { setTooltip } from '../../utils/chartTooltip';
import useResizeObserver from '../../hooks/useResizeObserver';

export default function DonutChart({ data, showLegend = true, centerLabel = 'Total' }) {
  const [containerRef, dimensions] = useResizeObserver();
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);

  useEffect(() => {
    if (!data || data.length === 0 || dimensions.width === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const size = Math.min(dimensions.width, dimensions.height);
    const radius = size / 2 - 15;
    const innerRadius = radius * 0.58;

    const g = svg
      .attr('viewBox', `0 0 ${dimensions.width} ${dimensions.height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .append('g')
      .attr('transform', `translate(${dimensions.width / 2},${dimensions.height / 2})`);

    const total = data.reduce((sum, d) => sum + d.value, 0);

    const pie = d3.pie()
      .value((d) => d.value)
      .sort(null)
      .padAngle(0.03);

    const arc = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(radius)
      .cornerRadius(5);

    const arcHover = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(radius + 8)
      .cornerRadius(5);

    const tooltip = d3.select(tooltipRef.current);

    // Arcs
    const arcs = g.selectAll('.arc')
      .data(pie(data))
      .enter()
      .append('path')
      .attr('class', 'arc')
      .attr('fill', (d) => d.data.color)
      .attr('d', arc)
      .attr('opacity', 0)
      .on('mouseenter', function (event, d) {
        d3.select(this).transition().duration(200).attr('d', arcHover);
        const pct = ((d.data.value / total) * 100).toFixed(1);
        tooltip
          .classed('visible', true)
          .call(setTooltip, d.data.label, [`${d.data.value} (${pct}%)`])
          .style('left', `${event.offsetX + 12}px`)
          .style('top', `${event.offsetY - 12}px`);
      })
      .on('mouseleave', function () {
        d3.select(this).transition().duration(200).attr('d', arc);
        tooltip.classed('visible', false);
      });

    arcs.transition()
      .duration(900)
      .delay((_, i) => i * 100)
      .attr('opacity', 1)
      .attrTween('d', function (d) {
        const interpolate = d3.interpolate({ startAngle: d.startAngle, endAngle: d.startAngle }, d);
        return (t) => arc(interpolate(t));
      });

    // Center text
    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.2em')
      .attr('fill', '#1a2332')
      .attr('font-size', '22px')
      .attr('font-weight', '700')
      .attr('font-family', 'Poppins, sans-serif')
      .text(total.toLocaleString());

    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.3em')
      .attr('fill', '#5f6f84')
      .attr('font-size', '11px')
      .attr('font-family', 'Poppins, sans-serif')
      .attr('font-weight', '500')
      .text(centerLabel);

    // Legend below
    if (showLegend) {
      const legendY = size / 2 + 15;
      const legendGroup = g.append('g')
        .attr('transform', `translate(0, ${legendY})`);

      const legendItemWidth = 85;
      const totalWidth = data.length * legendItemWidth;
      const startX = -totalWidth / 2;

      data.forEach((d, i) => {
        const lg = legendGroup.append('g')
          .attr('transform', `translate(${startX + i * legendItemWidth}, 0)`);

        lg.append('rect')
          .attr('width', 10)
          .attr('height', 10)
          .attr('rx', 3)
          .attr('fill', d.color);

        lg.append('text')
          .attr('x', 14)
          .attr('y', 9)
          .attr('fill', '#536580')
          .attr('font-size', '11px')
          .attr('font-family', 'Poppins, sans-serif')
          .attr('font-weight', '500')
          .text(`${d.label}`);
      });
    }

    return () => {
      arcs.interrupt().on('mouseenter', null).on('mouseleave', null);
      tooltip.classed('visible', false);
    };
  }, [data, dimensions, showLegend, centerLabel]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
      <div ref={tooltipRef} className="d3-tooltip" />
    </div>
  );
}
