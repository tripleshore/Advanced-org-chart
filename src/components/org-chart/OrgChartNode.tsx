/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Building2, Layers, Briefcase, Mail, MapPin, Plus, Minus, ShieldCheck, HelpCircle } from 'lucide-react';
import { OrgChartNodeData, NodeShape, ChartLayout } from './types';

interface OrgChartNodeProps {
  node: OrgChartNodeData;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: NodeShape;
  layout: ChartLayout;
  isCollapsed: boolean;
  hasChildren: boolean;
  isHighlighted: boolean;
  isSelected: boolean;
  onToggleCollapse: (id: string) => void;
  onClickNode: (node: OrgChartNodeData) => void;
  onContextMenuNode?: (e: React.MouseEvent, node: OrgChartNodeData) => void;
}

export const OrgChartNode: React.FC<OrgChartNodeProps> = ({
  node,
  x,
  y,
  width,
  height,
  shape,
  layout,
  isCollapsed,
  hasChildren,
  isHighlighted,
  isSelected,
  onToggleCollapse,
  onClickNode,
  onContextMenuNode,
}) => {
  const isOrg = node.type === 'org';
  const isDept = node.type === 'department';
  const isPerson = node.type === 'person';

  // Extract initials for fallback avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  // Border & Glow styles based on active state
  const ringColor = isSelected
    ? 'ring-4 ring-indigo-500 shadow-xl scale-102'
    : isHighlighted
    ? 'ring-3 ring-pink-500 shadow-lg scale-101'
    : 'hover:shadow-lg hover:scale-101';

  // Theme color for background accent or left border
  const accentColor = node.departmentColor || '#6366f1';

  // Generate fallback avatar colored background
  const getAvatarBg = (name: string) => {
    const colors = [
      'from-blue-500 to-indigo-600',
      'from-pink-500 to-purple-600',
      'from-emerald-400 to-teal-600',
      'from-amber-400 to-orange-500',
      'from-indigo-400 to-violet-600',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  // Main Node Content Renderers depending on Shape
  const renderCardShape = () => {
    return (
      <div
        className={`w-full h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl relative overflow-hidden flex flex-col justify-between transition-all duration-300 ${ringColor}`}
        style={{ borderLeft: `5px solid ${accentColor}` }}
      >
        <div className="p-3 flex items-start gap-2.5">
          {/* Avatar / Icon Container */}
          {isPerson ? (
            node.avatar ? (
              <img
                src={node.avatar}
                alt={node.name}
                className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm flex-shrink-0"
              />
            ) : (
              <div
                className={`w-11 h-11 rounded-full bg-gradient-to-br ${getAvatarBg(
                  node.name
                )} text-white flex items-center justify-center font-bold text-sm border-2 border-white shadow-sm flex-shrink-0`}
              >
                {getInitials(node.name)}
              </div>
            )
          ) : (
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white flex-shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {isOrg ? <Building2 className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
            </div>
          )}

          {/* Name & Role */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                {node.name}
              </h4>
              {isOrg && <ShieldCheck className="w-4 h-4 text-indigo-500 flex-shrink-0" />}
            </div>
            {isPerson && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1 mt-0.5 truncate">
                <Briefcase className="w-3 h-3 flex-shrink-0" /> {node.role}
              </p>
            )}
            {isDept && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                Department
              </p>
            )}
            {isOrg && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                Organization Root
              </p>
            )}
          </div>
        </div>

        {/* Footer info/badges */}
        <div className="bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
          {isPerson && node.details?.location && (
            <span className="flex items-center gap-0.5 truncate max-w-[120px]">
              <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
              {node.details.location}
            </span>
          )}
          {isDept && (
            <span>{node.details?.employeeCount ? `${node.details.employeeCount} Members` : 'Active'}</span>
          )}
          {isOrg && (
            <span>{node.details?.employeeCount ? `${node.details.employeeCount} Total Employees` : 'Active'}</span>
          )}

          {isPerson && node.details?.skills && node.details.skills.length > 0 && (
            <span className="bg-slate-200/60 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded-full font-medium">
              {node.details.skills[0]}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderCapsuleShape = () => {
    return (
      <div
        className={`w-full h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full flex items-center p-2 gap-3 transition-all duration-300 ${ringColor}`}
        style={{ borderLeft: `6px solid ${accentColor}` }}
      >
        {isPerson ? (
          node.avatar ? (
            <img
              src={node.avatar}
              alt={node.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm flex-shrink-0"
            />
          ) : (
            <div
              className={`w-12 h-12 rounded-full bg-gradient-to-br ${getAvatarBg(
                node.name
              )} text-white flex items-center justify-center font-bold text-sm border-2 border-white shadow-sm flex-shrink-0`}
            >
              {getInitials(node.name)}
            </div>
          )
        ) : (
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-white flex-shrink-0 border-2 border-white shadow-sm"
            style={{ backgroundColor: accentColor }}
          >
            {isOrg ? <Building2 className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
          </div>
        )}

        <div className="flex-1 min-w-0 pr-2">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
            {node.name}
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
            {isPerson ? node.role : isDept ? 'Department' : 'Organization'}
          </p>
        </div>
      </div>
    );
  };

  const renderHexagonShape = () => {
    return (
      <div className={`w-full h-full relative p-0.5 flex items-center justify-center cursor-pointer ${ringColor} rounded-3xl transition-all duration-300`}>
        {/* SVG Wrapper to construct perfect scalable CSS-clipped Hexagon */}
        <div
          className="w-full h-full bg-slate-900 text-white flex flex-col items-center justify-center p-3 relative"
          style={{
            clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
            backgroundColor: isOrg ? '#1e1b4b' : isDept ? '#0f172a' : '#1e293b',
            border: `2px solid ${accentColor}`,
          }}
        >
          {/* Accent light on top hex edge */}
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ backgroundColor: accentColor }}
          />

          {isPerson ? (
            node.avatar ? (
              <img
                src={node.avatar}
                alt={node.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-slate-700 flex-shrink-0 mb-1"
              />
            ) : (
              <div
                className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarBg(
                  node.name
                )} text-white flex items-center justify-center font-bold text-xs border-2 border-slate-700 flex-shrink-0 mb-1`}
              >
                {getInitials(node.name)}
              </div>
            )
          ) : (
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white mb-1"
              style={{ backgroundColor: accentColor }}
            >
              {isOrg ? <Building2 className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
            </div>
          )}

          <div className="text-center w-full px-1">
            <h4 className="text-[11px] font-bold text-slate-100 truncate line-clamp-1">
              {node.name.split(' ')[0]} {/* short first name for hexagons */}
            </h4>
            <p className="text-[9px] text-slate-400 truncate line-clamp-1">
              {isPerson ? node.role?.split(' ')[0] : isDept ? 'Dept' : 'Org'}
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderCircleShape = () => {
    return (
      <div
        className={`w-full h-full bg-white dark:bg-slate-900 border-2 rounded-full flex flex-col items-center justify-center p-2 text-center transition-all duration-300 ${ringColor}`}
        style={{ borderColor: accentColor }}
      >
        {isPerson ? (
          node.avatar ? (
            <img
              src={node.avatar}
              alt={node.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-slate-100 shadow-inner flex-shrink-0 mb-1"
            />
          ) : (
            <div
              className={`w-16 h-16 rounded-full bg-gradient-to-br ${getAvatarBg(
                node.name
              )} text-white flex items-center justify-center font-bold text-lg border-2 border-slate-100 shadow-inner flex-shrink-0 mb-1`}
            >
              {getInitials(node.name)}
            </div>
          )
        ) : (
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-white flex-shrink-0 mb-1 shadow-inner"
            style={{ backgroundColor: accentColor }}
          >
            {isOrg ? <Building2 className="w-7 h-7" /> : <Layers className="w-7 h-7" />}
          </div>
        )}

        <div className="w-full px-1.5">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
            {node.name}
          </h4>
          <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate">
            {isPerson ? node.role : isDept ? 'Department' : 'Org'}
          </p>
        </div>
      </div>
    );
  };

  const renderMinimalShape = () => {
    return (
      <div
        className={`w-full h-full bg-white dark:bg-slate-900/40 border-b-2 p-3 flex flex-col justify-between transition-all duration-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 ${ringColor}`}
        style={{ borderBottomColor: accentColor }}
      >
        <div className="flex justify-between items-start">
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
              {node.name}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {isPerson ? node.role : isDept ? 'Department' : 'Organization'}
            </p>
          </div>
          {isPerson && node.avatar && (
            <img
              src={node.avatar}
              alt={node.name}
              className="w-7 h-7 rounded-full object-cover border border-slate-200"
            />
          )}
        </div>
        <div className="text-[10px] text-slate-400 font-mono mt-2">
          ID: {node.id.split('-').pop()}
        </div>
      </div>
    );
  };

  const getShapeRenderer = () => {
    switch (shape) {
      case 'capsule':
        return renderCapsuleShape();
      case 'hexagon':
        return renderHexagonShape();
      case 'circle':
        return renderCircleShape();
      case 'minimal':
        return renderMinimalShape();
      case 'card':
      default:
        return renderCardShape();
    }
  };

  // Expand/collapse button coordinates (centered at the bottom/right edge of the node)
  const buttonX = layout === 'vertical' ? width / 2 : width;
  const buttonY = layout === 'vertical' ? height : height / 2;

  return (
    <g>
      {/* Container Node */}
      <foreignObject
        x={x}
        y={y}
        width={width}
        height={height}
        className="overflow-visible cursor-pointer"
        onClick={() => onClickNode(node)}
        onContextMenu={(e) => {
          if (onContextMenuNode) {
            e.preventDefault();
            e.stopPropagation();
            onContextMenuNode(e, node);
          }
        }}
      >
        {getShapeRenderer()}
      </foreignObject>

      {/* Interactive Expand / Collapse Trigger */}
      {hasChildren && (
        <g
          transform={`translate(${x + buttonX}, ${y + buttonY})`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse(node.id);
          }}
          className="cursor-pointer select-none"
        >
          {/* Larger invisible tap target to improve interactive click area */}
          <circle
            r={22}
            fill="transparent"
            className="cursor-pointer"
          />
          {/* Visual button circle with glow effect on hover */}
          <circle
            r={11}
            fill="#ffffff"
            stroke={accentColor}
            strokeWidth={1.5}
            className="transition-all duration-300 hover:scale-115 hover:fill-slate-50 dark:fill-slate-900 dark:hover:fill-slate-800"
          />
          {/* Pixel-perfect, mathematically centered plus/minus lines */}
          {isCollapsed ? (
            <g>
              <line x1="-4.5" y1="0" x2="4.5" y2="0" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
              <line x1="0" y1="-4.5" x2="0" y2="4.5" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
            </g>
          ) : (
            <line x1="-4.5" y1="0" x2="4.5" y2="0" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
          )}
        </g>
      )}
    </g>
  );
};
