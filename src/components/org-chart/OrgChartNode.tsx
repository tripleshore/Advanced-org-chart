/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Building2, Layers, Briefcase, Mail, MapPin, Plus, Minus, HelpCircle, FileText } from 'lucide-react';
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
  theme?: 'white' | 'light' | 'dark' | 'black';
  isVerticalChild?: boolean;
  isDimmed?: boolean;
  showPositionEmail?: boolean;
  showNotesOnChart?: boolean;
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
  theme = 'light',
  isVerticalChild = false,
  isDimmed = false,
  showPositionEmail = false,
  showNotesOnChart = true,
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

  // Helper to retrieve theme colors for nodes
  const getThemeColors = () => {
    const originalAccent = node.departmentColor || '#6366f1';
    if (theme === 'white') {
      return {
        nodeBg: 'bg-white',
        borderClass: 'border-slate-300 shadow-sm',
        textClass: 'text-slate-900',
        textColor: '#0f172a',
        roleClass: 'text-slate-600',
        roleColor: '#475569',
        footerBg: 'bg-slate-50 border-t border-slate-200',
        footerColor: '#64748b',
        accent: originalAccent,
        badgeBg: 'bg-slate-100 text-slate-800 border border-slate-200',
      };
    }
    if (theme === 'light') {
      return {
        nodeBg: 'bg-[#fffdfa]',
        borderClass: 'border-[#e8e2d8] shadow-sm',
        textClass: 'text-stone-900',
        textColor: '#1c1917',
        roleClass: 'text-stone-600',
        roleColor: '#57534e',
        footerBg: 'bg-[#f7f3ec] border-t border-[#e8e2d8]',
        footerColor: '#78716c',
        accent: originalAccent,
        badgeBg: 'bg-[#ede7dd] text-stone-800 border border-[#dfd7c9]',
      };
    }
    if (theme === 'dark') {
      return {
        nodeBg: 'bg-slate-900',
        borderClass: 'border-slate-800',
        textClass: 'text-slate-100',
        textColor: '#f1f5f9',
        roleClass: 'text-slate-400',
        roleColor: '#94a3b8',
        footerBg: 'bg-slate-950/60 border-t border-slate-800',
        footerColor: '#94a3b8',
        accent: originalAccent,
        badgeBg: 'bg-slate-800 text-slate-200',
      };
    }
    if (theme === 'black') {
      return {
        nodeBg: 'bg-zinc-950',
        borderClass: 'border-zinc-800',
        textClass: 'text-zinc-100',
        textColor: '#f4f4f5',
        roleClass: 'text-zinc-400',
        roleColor: '#a1a1aa',
        footerBg: 'bg-zinc-900/60 border-t border-zinc-800',
        footerColor: '#a1a1aa',
        accent: originalAccent,
        badgeBg: 'bg-zinc-900 text-zinc-200',
      };
    }
    // Default / Light
    return {
      nodeBg: 'bg-[#fffdfa]',
      borderClass: 'border-[#e8e2d8] shadow-sm',
      textClass: 'text-stone-900',
      textColor: '#1c1917',
      roleClass: 'text-stone-600',
      roleColor: '#57534e',
      footerBg: 'bg-[#f7f3ec] border-t border-[#e8e2d8]',
      footerColor: '#78716c',
      accent: originalAccent,
      badgeBg: 'bg-[#ede7dd] text-stone-800 border border-[#dfd7c9]',
    };
  };

  const { nodeBg, borderClass, textClass, textColor, roleClass, roleColor, footerBg, footerColor, accent: accentColor, badgeBg } = getThemeColors();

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
    const compact = !showPositionEmail;
    return (
      <div
        className={`w-full h-full ${nodeBg} border ${borderClass} ${isVerticalChild ? 'rounded-none border-t-0' : 'rounded-xl'} relative overflow-hidden flex flex-col justify-between transition-all duration-300 ${ringColor}`}
        style={{ borderLeft: `5px solid ${accentColor}` }}
      >
        <div className={`${isVerticalChild ? 'p-1.5 gap-2' : compact ? 'p-2 gap-2' : 'p-3 gap-2.5'} flex items-start relative`}>
          {node.notes && (
            <div
              className={`absolute ${compact ? 'top-1 right-1 p-0.5' : 'top-1.5 right-1.5 p-1'} bg-amber-500/15 dark:bg-amber-400/20 text-amber-600 dark:text-amber-400 rounded-md border border-amber-500/30 flex items-center justify-center shadow-xs`}
              title="Has attached note"
            >
              <FileText className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'}`} />
            </div>
          )}
          {/* Avatar / Logo / Icon Container */}
          {node.avatar ? (
            <img
              src={node.avatar}
              alt={node.name}
              crossOrigin="anonymous"
              className={`${
                isVerticalChild ? 'w-7 h-7' : compact ? (isOrg ? 'w-9 h-9' : 'w-8 h-8') : isOrg ? 'w-11 h-11' : 'w-10 h-10'
              } ${isPerson ? 'rounded-full object-cover' : 'rounded-lg object-contain bg-white p-0.5'} border border-slate-200/80 shadow-xs flex-shrink-0`}
            />
          ) : isPerson ? (
            <div
              className={`${isVerticalChild ? 'w-7 h-7 text-[9px]' : compact ? (isOrg ? 'w-9 h-9 text-xs' : 'w-8 h-8 text-xs') : 'w-11 h-11 text-sm'} rounded-full bg-gradient-to-br ${getAvatarBg(
                node.name
              )} text-white flex items-center justify-center font-bold border-2 border-white shadow-sm flex-shrink-0`}
            >
              {getInitials(node.name)}
            </div>
          ) : (
            <div
              className={`${isVerticalChild ? 'w-7 h-7' : compact ? (isOrg ? 'w-9 h-9' : 'w-8 h-8') : 'w-10 h-10'} rounded-lg flex items-center justify-center text-white flex-shrink-0 shadow-xs`}
              style={{ backgroundColor: accentColor }}
            >
              {isOrg ? <Building2 className={`${isVerticalChild || compact ? 'w-4 h-4' : 'w-5 h-5'}`} /> : <Layers className={`${isVerticalChild || compact ? 'w-3.5 h-3.5' : 'w-5 h-5'}`} />}
            </div>
          )}

          {/* Name, Role & Metadata */}
          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-1">
              <h4
                className={`${
                  isOrg
                    ? compact
                      ? 'text-sm font-extrabold tracking-tight line-clamp-1'
                      : 'text-base font-extrabold tracking-tight'
                    : compact
                    ? 'text-xs font-bold line-clamp-1'
                    : isVerticalChild
                    ? 'text-xs font-semibold'
                    : 'text-sm font-bold'
                } leading-tight break-words ${textClass}`}
                style={{ color: textColor }}
                title={node.name}
              >
                {node.name}
              </h4>
            </div>
            {showPositionEmail && isPerson && node.role && (
              <p
                className={`${isVerticalChild ? 'text-[9px]' : 'text-xs'} font-medium flex items-center gap-1 mt-0.5 truncate ${roleClass}`}
                style={{ color: roleColor }}
              >
                <Briefcase className={`${isVerticalChild ? 'w-2.5 h-2.5' : 'w-3 h-3'} flex-shrink-0`} /> {node.role}
              </p>
            )}
            {showPositionEmail && !isPerson && node.role && (
              <p
                className={`${isVerticalChild ? 'text-[9px]' : 'text-xs'} font-semibold mt-0.5 truncate ${roleClass}`}
                style={{ color: roleColor }}
              >
                {node.role}
              </p>
            )}
            {showPositionEmail && !isPerson && !node.role && (
              <p
                className={`${isVerticalChild ? 'text-[9px]' : 'text-xs'} font-medium mt-0.5 ${roleClass}`}
                style={{ color: roleColor }}
              >
                {isOrg ? 'Organization' : 'Department'}
              </p>
            )}

            {/* Top section metadata */}
            {showPositionEmail && (
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                {node.details?.email && (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-0.5 truncate max-w-[150px]">
                    <Mail className="w-2.5 h-2.5 text-slate-400 flex-shrink-0" />
                    {node.details.email}
                  </span>
                )}
                {node.details?.budget && !isVerticalChild && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                    theme === 'dark' || theme === 'black'
                      ? 'bg-indigo-950/70 text-indigo-300 border border-indigo-900/60'
                      : 'bg-indigo-50/90 text-indigo-800 border border-indigo-200/80'
                  }`}>
                    {node.details.budget}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Note Text Banner (Visible when showNotesOnChart is true) */}
        {showNotesOnChart && node.notes && (
          <div
            className={`mx-2.5 mb-1.5 px-2 py-1 rounded-md border text-[10px] italic flex items-center gap-1 leading-tight ${
              theme === 'dark' || theme === 'black'
                ? 'bg-amber-950/40 text-amber-300 border-amber-900/60'
                : 'bg-amber-50 text-amber-900 border-amber-200'
            }`}
            title={`Note: ${node.notes}`}
          >
            <FileText className="w-3 h-3 text-amber-500 flex-shrink-0" />
            <span className="truncate">{node.notes}</span>
          </div>
        )}

        {/* Footer info/badges - Clickable to expand/collapse if has children */}
        <div
          onClick={(e) => {
            if (hasChildren) {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }
          }}
          className={`${isVerticalChild || compact ? 'px-2 py-1 text-[8px]' : 'px-3 py-1.5 text-[10px]'} flex items-center justify-between text-slate-500 dark:text-slate-400 ${footerBg} ${hasChildren ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors duration-150' : ''}`}
        >
          {/* Location in bottom left */}
          {node.details?.location ? (
            <span className="flex items-center gap-1 font-medium truncate max-w-[130px]">
              <MapPin className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-indigo-500 dark:text-indigo-400 flex-shrink-0`} />
              {node.details.location}
            </span>
          ) : node.details?.employeeCount ? (
            <span className="font-medium">
              {isDept
                ? `${node.details.employeeCount} Members`
                : `${node.details.employeeCount.toLocaleString()} Total Employees`}
            </span>
          ) : (
            <span />
          )}

          {hasChildren && node.children ? (
            <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full font-bold border transition-transform duration-150 hover:scale-105 active:scale-95 ${badgeBg}`}>
              <span className="text-[10px] leading-none select-none font-extrabold text-indigo-500 dark:text-indigo-400">
                {isCollapsed ? '+' : '−'}
              </span>
              <span className="text-[9px] font-extrabold leading-none">
                {node.children.length}
              </span>
            </div>
          ) : (
            isPerson && node.details?.skills && node.details.skills.length > 0 && !isVerticalChild && showPositionEmail && (
              <span className={`px-1.5 py-0.5 rounded-full font-medium ${badgeBg}`}>
                {node.details.skills[0]}
              </span>
            )
          )}
        </div>
      </div>
    );
  };

  const renderCapsuleShape = () => {
    const compact = !showPositionEmail;
    return (
      <div
        className={`w-full h-full ${nodeBg} border ${borderClass} ${isVerticalChild ? 'rounded-md' : 'rounded-full'} flex items-center ${compact ? 'p-1.5 gap-2' : isVerticalChild ? 'p-1.5 gap-2' : 'p-2 gap-3'} transition-all duration-300 ${ringColor} relative`}
        style={{ borderLeft: `6px solid ${accentColor}` }}
      >
        {isPerson ? (
          node.avatar ? (
            <img
              src={node.avatar}
              alt={node.name}
              crossOrigin="anonymous"
              className={`${compact ? 'w-8 h-8' : isVerticalChild ? 'w-8 h-8' : 'w-12 h-12'} rounded-full object-cover border-2 border-white shadow-sm flex-shrink-0`}
            />
          ) : (
            <div
              className={`${compact ? 'w-8 h-8 text-[10px]' : isVerticalChild ? 'w-8 h-8 text-[10px]' : 'w-12 h-12 text-sm'} rounded-full bg-gradient-to-br ${getAvatarBg(
                node.name
              )} text-white flex items-center justify-center font-bold border-2 border-white shadow-sm flex-shrink-0`}
            >
              {getInitials(node.name)}
            </div>
          )
        ) : (
          <div
            className={`${compact ? 'w-8 h-8' : isVerticalChild ? 'w-8 h-8' : 'w-12 h-12'} rounded-full flex items-center justify-center text-white flex-shrink-0 border-2 border-white shadow-sm`}
            style={{ backgroundColor: accentColor }}
          >
            {isOrg ? <Building2 className={`${compact || isVerticalChild ? 'w-4 h-4' : 'w-5 h-5'}`} /> : <Layers className={`${compact || isVerticalChild ? 'w-4 h-4' : 'w-5 h-5'}`} />}
          </div>
        )}

        <div className={`flex-1 min-w-0 ${hasChildren ? 'pr-12' : 'pr-2'}`}>
          <h4
            className={`${
              isOrg
                ? compact
                  ? 'text-xs font-extrabold line-clamp-1'
                  : 'text-sm font-extrabold'
                : compact
                ? 'text-[11px] font-bold line-clamp-1'
                : isVerticalChild
                ? 'text-xs font-semibold'
                : 'text-sm font-bold'
            } leading-tight break-words ${textClass}`}
            style={{ color: textColor }}
            title={node.name}
          >
            {node.name}
          </h4>
          {showPositionEmail && (
            <p
              className={`${isVerticalChild ? 'text-[10px]' : 'text-[11px]'} font-medium truncate ${roleClass}`}
              style={{ color: roleColor }}
            >
              {isPerson ? node.role : isDept ? 'Department' : (node.role || 'Organization')}
            </p>
          )}
        </div>

        {hasChildren && node.children && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }}
            className={`absolute right-3.5 bottom-1/2 translate-y-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded-full font-bold border cursor-pointer hover:scale-105 active:scale-95 transition-all ${badgeBg}`}
          >
            <span className="text-[10px] leading-none font-extrabold text-indigo-500 dark:text-indigo-400">
              {isCollapsed ? '+' : '−'}
            </span>
            <span className="text-[9px] font-extrabold leading-none">
              {node.children.length}
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderCircleShape = () => {
    const compact = !showPositionEmail;
    return (
      <div
        className={`w-full h-full ${nodeBg} border-2 ${borderClass} ${isVerticalChild ? 'rounded-md' : 'rounded-full'} flex flex-col items-center justify-center p-2 text-center transition-all duration-300 ${ringColor} relative`}
        style={{ borderColor: accentColor }}
      >
        {isPerson ? (
          node.avatar ? (
            <img
              src={node.avatar}
              alt={node.name}
              crossOrigin="anonymous"
              className={`${compact ? 'w-10 h-10' : isVerticalChild ? 'w-10 h-10' : 'w-16 h-16'} rounded-full object-cover border-2 border-slate-100 shadow-inner flex-shrink-0 mb-1`}
            />
          ) : (
            <div
              className={`${compact ? 'w-10 h-10 text-[10px]' : isVerticalChild ? 'w-10 h-10 text-[10px]' : 'w-16 h-16 text-lg'} rounded-full bg-gradient-to-br ${getAvatarBg(
                node.name
              )} text-white flex items-center justify-center font-bold border-2 border-slate-100 shadow-inner flex-shrink-0 mb-1`}
            >
              {getInitials(node.name)}
            </div>
          )
        ) : (
          <div
            className={`${compact ? 'w-10 h-10' : isVerticalChild ? 'w-10 h-10' : 'w-16 h-16'} rounded-full flex items-center justify-center text-white flex-shrink-0 mb-1 shadow-inner`}
            style={{ backgroundColor: accentColor }}
          >
            {isOrg ? <Building2 className={`${compact || isVerticalChild ? 'w-5 h-5' : 'w-7 h-7'}`} /> : <Layers className={`${compact || isVerticalChild ? 'w-5 h-5' : 'w-7 h-7'}`} />}
          </div>
        )}

        <div className="w-full px-1.5">
          <h4
            className={`${
              isOrg
                ? compact
                  ? 'text-xs font-extrabold line-clamp-1'
                  : 'text-xs font-extrabold'
                : compact
                ? 'text-[10px] font-bold line-clamp-1'
                : isVerticalChild
                ? 'text-[10px]'
                : 'text-xs font-bold'
            } leading-tight break-words ${textClass}`}
            style={{ color: textColor }}
            title={node.name}
          >
            {node.name}
          </h4>
          {showPositionEmail && (
            <p
              className={`${isVerticalChild ? 'text-[8px]' : 'text-[9px]'} truncate ${roleClass}`}
              style={{ color: roleColor }}
            >
              {isPerson ? node.role : isDept ? 'Department' : (node.role || 'Organization')}
            </p>
          )}
        </div>

        {hasChildren && node.children && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }}
            className={`absolute right-1 bottom-1 flex items-center gap-1 px-1.5 py-0.5 rounded-full font-bold border cursor-pointer hover:scale-105 active:scale-95 transition-all ${badgeBg}`}
          >
            <span className="text-[10px] leading-none font-extrabold text-indigo-500 dark:text-indigo-400">
              {isCollapsed ? '+' : '−'}
            </span>
            <span className="text-[9px] font-extrabold leading-none">
              {node.children.length}
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderMinimalShape = () => {
    const compact = !showPositionEmail;
    return (
      <div
        className={`w-full h-full ${nodeBg} border-b-2 ${compact || isVerticalChild ? 'p-1.5' : 'p-2.5'} flex flex-col justify-between transition-all duration-300 hover:opacity-90 ${ringColor} rounded-sm shadow-2xs`}
        style={{ borderBottomColor: accentColor }}
      >
        <div className="flex justify-between items-start">
          <div className="min-w-0 pr-1">
            <h4
              className={`${
                isOrg
                  ? compact
                    ? 'text-xs font-extrabold line-clamp-1'
                    : 'text-sm font-extrabold'
                  : compact || isVerticalChild
                  ? 'text-[11px] font-bold line-clamp-1'
                  : 'text-xs font-bold'
              } leading-tight break-words ${textClass}`}
              title={node.name}
            >
              {node.name}
            </h4>
            {showPositionEmail && (
              <p className={`${isVerticalChild ? 'text-[9px]' : 'text-[11px]'} font-medium truncate ${roleClass}`}>
                {isPerson ? node.role : isDept ? 'Department' : (node.role || 'Organization')}
              </p>
            )}
          </div>
          {isPerson && node.avatar && (
            <img
              src={node.avatar}
              alt={node.name}
              className={`${compact || isVerticalChild ? 'w-4 h-4' : 'w-6 h-6'} rounded-full object-cover border border-slate-200 flex-shrink-0`}
            />
          )}
        </div>

        {hasChildren && node.children && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }}
            className="flex items-center justify-end text-[10px] text-slate-400 font-mono mt-0.5"
          >
            <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full font-bold border transition-transform hover:scale-105 active:scale-95 ${badgeBg}`}>
              <span className="text-[10px] leading-none font-extrabold text-indigo-500 dark:text-indigo-400">
                {isCollapsed ? '+' : '−'}
              </span>
              <span className="text-[9px] font-extrabold leading-none">
                {node.children.length}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const getShapeRenderer = () => {
    switch (shape) {
      case 'capsule':
        return renderCapsuleShape();
      case 'circle':
        return renderCircleShape();
      case 'minimal':
        return renderMinimalShape();
      case 'card':
      default:
        return renderCardShape();
    }
  };

  return (
    <g>
      {/* Container Node */}
      <foreignObject
        x={x}
        y={y}
        width={width}
        height={height}
        className={`overflow-visible cursor-pointer transition-all duration-300 ${isDimmed ? 'opacity-30 filter grayscale-[15%]' : 'opacity-100'}`}
        onClick={(e) => {
          e.stopPropagation();
          onClickNode(node);
        }}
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
    </g>
  );
};
