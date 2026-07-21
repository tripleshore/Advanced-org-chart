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
  theme?: 'default' | 'emerald' | 'amber' | 'cosmic' | 'plain-white';
  isVerticalChild?: boolean;
  isDimmed?: boolean;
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
  theme = 'default',
  isVerticalChild = false,
  isDimmed = false,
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
    if (theme === 'default') {
      return {
        nodeBg: 'bg-white dark:bg-slate-900',
        borderClass: 'border-slate-200 dark:border-slate-800',
        textClass: 'text-slate-800 dark:text-slate-100',
        roleClass: 'text-slate-500 dark:text-slate-400',
        footerBg: 'bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800',
        accent: originalAccent,
        badgeBg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
      };
    }
    if (theme === 'emerald') {
      let accent = '#10b981'; // emerald-500
      if (isOrg) accent = '#047857'; // emerald-700
      if (isDept) accent = '#059669'; // emerald-600
      if (isPerson) accent = '#34d399'; // emerald-400
      return {
        nodeBg: 'bg-emerald-50/5 dark:bg-zinc-900',
        borderClass: 'border-emerald-100/30 dark:border-zinc-800/60',
        textClass: 'text-slate-800 dark:text-emerald-100',
        roleClass: 'text-emerald-600/85 dark:text-emerald-400',
        footerBg: 'bg-emerald-50/20 dark:bg-zinc-800/30 border-t border-emerald-100/10 dark:border-zinc-800/40',
        accent,
        badgeBg: 'bg-emerald-100/30 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
      };
    }
    if (theme === 'amber') {
      let accent = '#d97706'; // amber-600
      if (isOrg) accent = '#7c2d12'; // orange-900
      if (isDept) accent = '#9a3412'; // orange-800
      if (isPerson) accent = '#ea580c'; // orange-600
      return {
        nodeBg: 'bg-amber-50/5 dark:bg-neutral-900',
        borderClass: 'border-amber-200/30 dark:border-neutral-800/60',
        textClass: 'text-stone-900 dark:text-amber-100',
        roleClass: 'text-stone-600/85 dark:text-amber-400/80',
        footerBg: 'bg-amber-100/10 dark:bg-neutral-850/20 border-t border-amber-200/10 dark:border-neutral-800/40',
        accent,
        badgeBg: 'bg-amber-100/30 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300',
      };
    }
    if (theme === 'cosmic') {
      let accent = '#a855f7'; // purple-500
      if (isOrg) accent = '#ec4899'; // pink-500
      if (isDept) accent = '#8b5cf6'; // violet-500
      if (isPerson) accent = '#3b82f6'; // blue-500
      return {
        nodeBg: 'bg-slate-900/90',
        borderClass: 'border-indigo-500/20',
        textClass: 'text-slate-100',
        roleClass: 'text-indigo-400',
        footerBg: 'bg-slate-950/60 border-t border-indigo-500/10',
        accent,
        badgeBg: 'bg-indigo-950/40 text-indigo-300 border border-indigo-500/20',
      };
    }
    if (theme === 'plain-white') {
      return {
        nodeBg: 'bg-white',
        borderClass: 'border-slate-300 shadow-sm',
        textClass: 'text-slate-900',
        roleClass: 'text-slate-600',
        footerBg: 'bg-slate-50 border-t border-slate-150',
        accent: originalAccent,
        badgeBg: 'bg-slate-100 text-slate-800 border border-slate-200',
      };
    }
    return {
      nodeBg: 'bg-white dark:bg-slate-900',
      borderClass: 'border-slate-200 dark:border-slate-800',
      textClass: 'text-slate-800 dark:text-slate-100',
      roleClass: 'text-slate-500 dark:text-slate-400',
      footerBg: 'bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800',
      accent: originalAccent,
      badgeBg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    };
  };

  const { nodeBg, borderClass, textClass, roleClass, footerBg, accent: accentColor, badgeBg } = getThemeColors();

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
        className={`w-full h-full ${nodeBg} border ${borderClass} ${isVerticalChild ? 'rounded-none border-t-0' : 'rounded-xl'} relative overflow-hidden flex flex-col justify-between transition-all duration-300 ${ringColor}`}
        style={{ borderLeft: `5px solid ${accentColor}` }}
      >
        <div className={`${isVerticalChild ? 'p-1.5 gap-2' : 'p-3 gap-2.5'} flex items-start`}>
          {/* Avatar / Icon Container */}
          {isPerson ? (
            node.avatar ? (
              <img
                src={node.avatar}
                alt={node.name}
                className={`${isVerticalChild ? 'w-7 h-7' : 'w-11 h-11'} rounded-full object-cover border-2 border-white shadow-sm flex-shrink-0`}
              />
            ) : (
              <div
                className={`${isVerticalChild ? 'w-7 h-7 text-[9px]' : 'w-11 h-11 text-sm'} rounded-full bg-gradient-to-br ${getAvatarBg(
                  node.name
                )} text-white flex items-center justify-center font-bold border-2 border-white shadow-sm flex-shrink-0`}
              >
                {getInitials(node.name)}
              </div>
            )
          ) : (
            <div
              className={`${isVerticalChild ? 'w-7 h-7' : 'w-10 h-10'} rounded-lg flex items-center justify-center text-white flex-shrink-0`}
              style={{ backgroundColor: accentColor }}
            >
              {isOrg ? <Building2 className={`${isVerticalChild ? 'w-3.5 h-3.5' : 'w-5 h-5'}`} /> : <Layers className={`${isVerticalChild ? 'w-3.5 h-3.5' : 'w-5 h-5'}`} />}
            </div>
          )}

          {/* Name & Role */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <h4 className={`${isVerticalChild ? 'text-xs' : 'text-sm'} font-semibold truncate ${textClass}`} title={node.name}>
                {node.name}
              </h4>
              {isOrg && <ShieldCheck className="w-4 h-4 text-indigo-500 flex-shrink-0" />}
            </div>
            {isPerson && (
              <p className={`${isVerticalChild ? 'text-[9px]' : 'text-xs'} font-medium flex items-center gap-1 mt-0.5 truncate ${roleClass}`}>
                <Briefcase className={`${isVerticalChild ? 'w-2.5 h-2.5' : 'w-3 h-3'} flex-shrink-0`} /> {node.role}
              </p>
            )}
            {isDept && (
              <p className={`${isVerticalChild ? 'text-[9px]' : 'text-xs'} font-medium mt-0.5 ${roleClass}`}>
                Department
              </p>
            )}
            {isOrg && (
              <p className={`${isVerticalChild ? 'text-[9px]' : 'text-xs'} font-medium mt-0.5 ${roleClass}`}>
                Organization Root
              </p>
            )}
          </div>
        </div>

        {/* Footer info/badges - Clickable to expand/collapse if has children */}
        <div
          onClick={(e) => {
            if (hasChildren) {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }
          }}
          className={`${isVerticalChild ? 'px-2 py-1 text-[8px]' : 'px-3 py-1.5 text-[10px]'} flex items-center justify-between text-slate-500 dark:text-slate-400 ${footerBg} ${hasChildren ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors duration-150' : ''}`}
        >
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
            isPerson && node.details?.skills && node.details.skills.length > 0 && !isVerticalChild && (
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
    return (
      <div
        className={`w-full h-full ${nodeBg} border ${borderClass} ${isVerticalChild ? 'rounded-md' : 'rounded-full'} flex items-center ${isVerticalChild ? 'p-1.5 gap-2' : 'p-2 gap-3'} transition-all duration-300 ${ringColor} relative`}
        style={{ borderLeft: `6px solid ${accentColor}` }}
      >
        {isPerson ? (
          node.avatar ? (
            <img
              src={node.avatar}
              alt={node.name}
              className={`${isVerticalChild ? 'w-8 h-8' : 'w-12 h-12'} rounded-full object-cover border-2 border-white shadow-sm flex-shrink-0`}
            />
          ) : (
            <div
              className={`${isVerticalChild ? 'w-8 h-8 text-[10px]' : 'w-12 h-12 text-sm'} rounded-full bg-gradient-to-br ${getAvatarBg(
                node.name
              )} text-white flex items-center justify-center font-bold border-2 border-white shadow-sm flex-shrink-0`}
            >
              {getInitials(node.name)}
            </div>
          )
        ) : (
          <div
            className={`${isVerticalChild ? 'w-8 h-8' : 'w-12 h-12'} rounded-full flex items-center justify-center text-white flex-shrink-0 border-2 border-white shadow-sm`}
            style={{ backgroundColor: accentColor }}
          >
            {isOrg ? <Building2 className={`${isVerticalChild ? 'w-4 h-4' : 'w-5 h-5'}`} /> : <Layers className={`${isVerticalChild ? 'w-4 h-4' : 'w-5 h-5'}`} />}
          </div>
        )}

        <div className={`flex-1 min-w-0 ${hasChildren ? 'pr-12' : 'pr-2'}`}>
          <h4 className={`${isVerticalChild ? 'text-xs' : 'text-sm'} font-bold truncate ${textClass}`} title={node.name}>
            {node.name}
          </h4>
          <p className={`${isVerticalChild ? 'text-[10px]' : 'text-[11px]'} font-medium truncate ${roleClass}`}>
            {isPerson ? node.role : isDept ? 'Department' : 'Organization'}
          </p>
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

  const renderHexagonShape = () => {
    const hexBgColor = theme === 'plain-white' ? '#ffffff' : (theme === 'emerald' ? '#064e3b' : theme === 'amber' ? '#451a03' : theme === 'cosmic' ? '#0f052d' : (isOrg ? '#1e1b4b' : isDept ? '#0f172a' : '#1e293b'));
    return (
      <div className={`w-full h-full relative p-0.5 flex items-center justify-center cursor-pointer ${ringColor} rounded-3xl transition-all duration-300`}>
        {/* SVG Wrapper to construct perfect scalable CSS-clipped Hexagon */}
        <div
          className={`w-full h-full flex flex-col items-center justify-center p-3 relative ${theme === 'plain-white' ? 'text-slate-800' : 'text-white'}`}
          style={{
            clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
            backgroundColor: hexBgColor,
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
                className={`w-10 h-10 rounded-full object-cover border-2 flex-shrink-0 mb-1 ${theme === 'plain-white' ? 'border-slate-200' : 'border-slate-700'}`}
              />
            ) : (
              <div
                className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarBg(
                  node.name
                )} text-white flex items-center justify-center font-bold text-xs border-2 flex-shrink-0 mb-1 ${theme === 'plain-white' ? 'border-slate-200' : 'border-slate-700'}`}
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
            <h4 className={`text-[11px] font-bold truncate line-clamp-1 ${theme === 'plain-white' ? 'text-slate-800' : 'text-slate-100'}`} title={node.name}>
              {node.name.split(' ')[0]} {/* short first name for hexagons */}
            </h4>
            <p className={`text-[9px] truncate line-clamp-1 ${theme === 'plain-white' ? 'text-slate-500' : 'text-slate-400'}`}>
              {isPerson ? node.role?.split(' ')[0] : isDept ? 'Dept' : 'Org'}
            </p>
          </div>

          {hasChildren && node.children && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse(node.id);
              }}
              className={`absolute right-4 bottom-2 flex items-center gap-1 px-1.5 py-0.5 rounded-full font-bold border cursor-pointer hover:scale-105 active:scale-95 transition-all text-[8px] bg-slate-900/95 dark:bg-slate-900 text-white border-slate-700`}
            >
              <span className="font-extrabold text-indigo-400">
                {isCollapsed ? '+' : '−'}
              </span>
              <span>
                {node.children.length}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderCircleShape = () => {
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
              className={`${isVerticalChild ? 'w-10 h-10' : 'w-16 h-16'} rounded-full object-cover border-2 border-slate-100 shadow-inner flex-shrink-0 mb-1`}
            />
          ) : (
            <div
              className={`${isVerticalChild ? 'w-10 h-10 text-[10px]' : 'w-16 h-16 text-lg'} rounded-full bg-gradient-to-br ${getAvatarBg(
                node.name
              )} text-white flex items-center justify-center font-bold border-2 border-slate-100 shadow-inner flex-shrink-0 mb-1`}
            >
              {getInitials(node.name)}
            </div>
          )
        ) : (
          <div
            className={`${isVerticalChild ? 'w-10 h-10' : 'w-16 h-16'} rounded-full flex items-center justify-center text-white flex-shrink-0 mb-1 shadow-inner`}
            style={{ backgroundColor: accentColor }}
          >
            {isOrg ? <Building2 className={`${isVerticalChild ? 'w-5 h-5' : 'w-7 h-7'}`} /> : <Layers className={`${isVerticalChild ? 'w-5 h-5' : 'w-7 h-7'}`} />}
          </div>
        )}

        <div className="w-full px-1.5">
          <h4 className={`${isVerticalChild ? 'text-[10px]' : 'text-xs'} font-bold truncate ${textClass}`} title={node.name}>
            {node.name}
          </h4>
          <p className={`${isVerticalChild ? 'text-[8px]' : 'text-[9px]'} truncate ${roleClass}`}>
            {isPerson ? node.role : isDept ? 'Department' : 'Org'}
          </p>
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
    return (
      <div
        className={`w-full h-full ${nodeBg} border-b-2 ${isVerticalChild ? 'p-1.5' : 'p-3'} flex flex-col justify-between transition-all duration-300 hover:opacity-90 ${ringColor}`}
        style={{ borderBottomColor: accentColor }}
      >
        <div className="flex justify-between items-start">
          <div className="min-w-0">
            <h4 className={`${isVerticalChild ? 'text-xs' : 'text-sm'} font-bold truncate ${textClass}`} title={node.name}>
              {node.name}
            </h4>
            <p className={`${isVerticalChild ? 'text-[10px]' : 'text-xs'} font-medium ${roleClass}`}>
              {isPerson ? node.role : isDept ? 'Department' : 'Organization'}
            </p>
          </div>
          {isPerson && node.avatar && (
            <img
              src={node.avatar}
              alt={node.name}
              className={`${isVerticalChild ? 'w-5 h-5' : 'w-7 h-7'} rounded-full object-cover border border-slate-200`}
            />
          )}
        </div>

        <div
          onClick={(e) => {
            if (hasChildren) {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }
          }}
          className={`flex items-center justify-between text-[10px] text-slate-400 font-mono mt-2 ${hasChildren ? 'cursor-pointer hover:text-slate-600 dark:hover:text-slate-200 transition-colors' : ''}`}
        >
          <span>{!isVerticalChild ? `ID: ${node.id.split('-').pop()}` : ''}</span>
          {hasChildren && node.children && (
            <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full font-bold border transition-transform hover:scale-105 active:scale-95 ${badgeBg}`}>
              <span className="text-[10px] leading-none font-extrabold text-indigo-500 dark:text-indigo-400">
                {isCollapsed ? '+' : '−'}
              </span>
              <span className="text-[9px] font-extrabold leading-none">
                {node.children.length}
              </span>
            </div>
          )}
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

  return (
    <g>
      {/* Container Node */}
      <foreignObject
        x={x}
        y={y}
        width={width}
        height={height}
        className={`overflow-visible cursor-pointer transition-all duration-300 ${isDimmed ? 'opacity-30 filter grayscale-[15%]' : 'opacity-100'}`}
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
    </g>
  );
};
