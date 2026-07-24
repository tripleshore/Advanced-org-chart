/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { LinkType, ChartLayout } from './types';

interface OrgChartLinkProps {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  linkType: LinkType;
  layout: ChartLayout;
  nodeWidth: number;
  nodeHeight: number;
  sourceWidth?: number;
  sourceHeight?: number;
  targetWidth?: number;
  targetHeight?: number;
  color?: string;
  isHighlighted?: boolean;
  isAssistantLink?: boolean;
  isDimmed?: boolean;
}

export const OrgChartLink: React.FC<OrgChartLinkProps> = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  linkType,
  layout,
  nodeWidth,
  nodeHeight,
  sourceWidth,
  sourceHeight,
  targetWidth,
  targetHeight,
  color = '#cbd5e1', // slate-300
  isHighlighted = false,
  isAssistantLink = false,
  isDimmed = false,
}) => {
  const sW = sourceWidth || nodeWidth;
  const sH = sourceHeight || nodeHeight;
  const tW = targetWidth || nodeWidth;
  const tH = targetHeight || nodeHeight;

  // Calculate exact connection points based on node dimensions and layout
  let sX = 0;
  let sY = 0;
  let tX = 0;
  let tY = 0;

  if (isAssistantLink) {
    if (layout === 'vertical') {
      // Side-by-side connection
      if (targetX < sourceX) {
        // Assistant is on the left
        sX = sourceX;
        sY = sourceY + sH / 2;
        tX = targetX + tW;
        tY = targetY + tH / 2;
      } else {
        // Assistant is on the right
        sX = sourceX + sW;
        sY = sourceY + sH / 2;
        tX = targetX;
        tY = targetY + tH / 2;
      }
    } else {
      // Above/below connection
      if (targetY < sourceY) {
        // Assistant is above
        sX = sourceX + sW / 2;
        sY = sourceY;
        tX = targetX + tW / 2;
        tY = targetY + tH;
      } else {
        // Assistant is below
        sX = sourceX + sW / 2;
        sY = sourceY + sH;
        tX = targetX + tW / 2;
        tY = targetY;
      }
    }
  } else {
    if (layout === 'vertical') {
      // Parent bottom-center
      sX = sourceX + sW / 2;
      sY = sourceY + sH;
      // Child top-center
      tX = targetX + tW / 2;
      tY = targetY;
    } else {
      // Parent right-center
      sX = sourceX + sW;
      sY = sourceY + sH / 2;
      // Child left-center
      tX = targetX;
      tY = targetY + tH / 2;
    }
  }

  let pathData = '';

  if (linkType === 'straight') {
    pathData = `M ${sX} ${sY} L ${tX} ${tY}`;
  } else if (linkType === 'step') {
    if (isAssistantLink) {
      if (layout === 'vertical') {
        const midX = sX + (tX - sX) / 2;
        pathData = `M ${sX} ${sY} L ${midX} ${sY} L ${midX} ${tY} L ${tX} ${tY}`;
      } else {
        const midY = sY + (tY - sY) / 2;
        pathData = `M ${sX} ${sY} L ${sX} ${midY} L ${tX} ${midY} L ${tX} ${tY}`;
      }
    } else if (layout === 'vertical') {
      const midY = sY + (tY - sY) / 2;
      pathData = `M ${sX} ${sY} L ${sX} ${midY} L ${tX} ${midY} L ${tX} ${tY}`;
    } else {
      const midX = sX + (tX - sX) / 2;
      pathData = `M ${sX} ${sY} L ${midX} ${sY} L ${midX} ${tY} L ${tX} ${tY}`;
    }
  } else {
    // default 'bezier'
    if (isAssistantLink) {
      if (layout === 'vertical') {
        const cp1X = sX + (tX - sX) / 2;
        const cp2X = sX + (tX - sX) / 2;
        pathData = `M ${sX} ${sY} C ${cp1X} ${sY}, ${cp2X} ${tY}, ${tX} ${tY}`;
      } else {
        const cp1Y = sY + (tY - sY) / 2;
        const cp2Y = sY + (tY - sY) / 2;
        pathData = `M ${sX} ${sY} C ${sX} ${cp1Y}, ${tX} ${cp2Y}, ${tX} ${tY}`;
      }
    } else if (layout === 'vertical') {
      const cp1Y = sY + (tY - sY) / 2;
      const cp2Y = sY + (tY - sY) / 2;
      pathData = `M ${sX} ${sY} C ${sX} ${cp1Y}, ${tX} ${cp2Y}, ${tX} ${tY}`;
    } else {
      const cp1X = sX + (tX - sX) / 2;
      const cp2X = sX + (tX - sX) / 2;
      pathData = `M ${sX} ${sY} C ${cp1X} ${sY}, ${cp2X} ${tY}, ${tX} ${tY}`;
    }
  }

  return (
    <motion.path
      id={`link-${sourceX}-${sourceY}-${targetX}-${targetY}`}
      d={pathData}
      fill="none"
      stroke={color}
      strokeWidth={isHighlighted ? 2.5 : 1.5}
      strokeDasharray={isAssistantLink ? '4 4' : (isHighlighted ? '0' : 'none')}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: isDimmed ? 0.25 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
      className="transition-colors duration-300"
    />
  );
};
