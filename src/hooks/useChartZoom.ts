import { useRef, useState, useCallback, useEffect, type RefObject } from 'react';
import * as d3 from 'd3';

interface UseChartZoomOptions {
  xStart: Date;
  xEnd: Date;
  width: number;
  marginLeft: number;
  marginRight: number;
  containerRef: RefObject<HTMLDivElement | null>;
}

export function useChartZoom({
  xStart,
  xEnd,
  width,
  marginLeft,
  marginRight,
  containerRef,
}: UseChartZoomOptions) {
  const innerWidth = width - marginLeft - marginRight;

  const baseScale = d3
    .scaleTime()
    .domain([xStart, xEnd])
    .range([marginLeft, marginLeft + innerWidth]);

  const [transform, setTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<HTMLDivElement, unknown> | null>(null);

  const xScale = transform.rescaleX(baseScale);

  const resetZoom = useCallback(() => {
    if (containerRef.current && zoomBehaviorRef.current) {
      d3.select(containerRef.current as HTMLDivElement)
        .transition()
        .duration(350)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  }, [containerRef]);

  useEffect(() => {
    if (!containerRef.current || innerWidth <= 0) return;

    const zoom = d3
      .zoom<HTMLDivElement, unknown>()
      .scaleExtent([1, 40])
      .translateExtent([
        [marginLeft, -Infinity],
        [marginLeft + innerWidth, Infinity],
      ])
      .extent([
        [marginLeft, 0],
        [marginLeft + innerWidth, 1],
      ])
      .filter((event) => {
        if (event.type === 'wheel') return true;
        return !event.button;
      })
      .on('zoom', (event: d3.D3ZoomEvent<HTMLDivElement, unknown>) => {
        setTransform(event.transform);
      });

    zoomBehaviorRef.current = zoom;
    d3.select(containerRef.current as HTMLDivElement).call(zoom);

    return () => {
      if (containerRef.current) {
        d3.select(containerRef.current as HTMLDivElement).on('.zoom', null);
      }
    };
  }, [innerWidth, marginLeft, containerRef]);

  return { xScale, resetZoom, zoomLevel: transform.k };
}