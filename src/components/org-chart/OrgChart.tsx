/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { hierarchy, tree } from 'd3-hierarchy';
import { motion, AnimatePresence } from 'motion/react';
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Search,
  ChevronRight,
  User,
  Mail,
  Phone,
  MapPin,
  Info,
  X,
  Share2,
  Settings,
  Grid,
  Download,
  Camera,
  Check,
  RefreshCw,
  HelpCircle,
  Building2,
  Layers,
  Briefcase,
  Link,
  ChevronsDown,
  ChevronsUp,
  Compass,
  Eye
} from 'lucide-react';
import {
  OrgChartNodeData,
  NodeShape,
  ChartLayout,
  LinkType,
  OrgChartConfig
} from './types';
import { OrgChartNode } from './OrgChartNode';
import { OrgChartLink } from './OrgChartLink';

interface OrgChartProps {
  data: OrgChartNodeData;
  version: string;
}

export const OrgChart: React.FC<OrgChartProps> = ({ data, version }) => {
  // Config state
  const [config, setConfig] = useState<OrgChartConfig>({
    layout: 'vertical',
    nodeShape: 'card',
    linkType: 'bezier',
    showAvatars: true,
    nodeWidth: 240,
    nodeHeight: 120,
    verticalSpacing: 90,
    horizontalSpacing: 40,
  });

  // Expand / Collapse state (Set of collapsed node IDs)
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(new Set());

  // Selected node state for detailed sidebar view
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('org-root');

  // Search input state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Zoom and Pan states
  const [zoomState, setZoomState] = useState({ translateX: 300, translateY: 60, scale: 0.85 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isExportingPNG, setIsExportingPNG] = useState(false);

  // Background and visual theme state
  const [backgroundOption, setBackgroundOption] = useState<'default' | 'emerald' | 'amber' | 'cosmic' | 'plain-white'>('default');
  const [isRightSidebarCollapsed, setIsRightSidebarCollapsed] = useState(false);

  // Right-click context menu and toast states
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: OrgChartNodeData;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dismiss context menu on click or mouse down outside
  useEffect(() => {
    const handleCloseMenu = () => {
      if (contextMenu) {
        setContextMenu(null);
      }
    };
    window.addEventListener('click', handleCloseMenu);
    window.addEventListener('mousedown', handleCloseMenu);
    return () => {
      window.removeEventListener('click', handleCloseMenu);
      window.removeEventListener('mousedown', handleCloseMenu);
    };
  }, [contextMenu]);

  // Dynamic background styling helpers for the canvas and app
  const getSvgBackgroundClass = () => {
    switch (backgroundOption) {
      case 'emerald':
        return 'bg-emerald-50/30 dark:bg-zinc-950 transition-colors duration-300';
      case 'amber':
        return 'bg-amber-50/30 dark:bg-neutral-950 transition-colors duration-300';
      case 'cosmic':
        return 'bg-slate-950 transition-colors duration-300';
      case 'plain-white':
        return 'bg-white transition-colors duration-300';
      case 'default':
      default:
        return 'bg-slate-50 dark:bg-slate-950/70 transition-colors duration-300';
    }
  };

  const getGridColor = () => {
    switch (backgroundOption) {
      case 'emerald':
        return '#10b981'; // emerald-500
      case 'amber':
        return '#f59e0b'; // amber-500
      case 'cosmic':
        return '#8b5cf6'; // violet-500
      case 'plain-white':
        return '#94a3b8'; // slate-400 subtle grid
      case 'default':
      default:
        return '#6366f1'; // original indigo grid
    }
  };

  const getGridOpacityClass = () => {
    switch (backgroundOption) {
      case 'emerald':
        return 'opacity-25 dark:opacity-45';
      case 'amber':
        return 'opacity-25 dark:opacity-40';
      case 'cosmic':
        return 'opacity-40';
      case 'plain-white':
        return 'opacity-15'; // very soft and plain
      case 'default':
      default:
        return 'opacity-20 dark:opacity-40';
    }
  };

  const getOuterContainerClass = () => {
    switch (backgroundOption) {
      case 'emerald':
        return 'bg-emerald-50/5 dark:bg-zinc-950 transition-colors duration-300';
      case 'amber':
        return 'bg-amber-50/5 dark:bg-neutral-950 transition-colors duration-300';
      case 'cosmic':
        return 'bg-slate-950 transition-colors duration-300';
      case 'plain-white':
        return 'bg-white transition-colors duration-300';
      case 'default':
      default:
        return 'bg-slate-50 dark:bg-slate-950 transition-colors duration-300';
    }
  };

  const getSidebarClass = () => {
    switch (backgroundOption) {
      case 'emerald':
        return 'bg-white/95 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 transition-colors duration-300';
      case 'amber':
        return 'bg-white/95 dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 transition-colors duration-300';
      case 'cosmic':
        return 'bg-slate-900/95 dark:bg-slate-900/95 border-indigo-950/40 dark:border-indigo-950/40 transition-colors duration-300';
      case 'plain-white':
        return 'bg-white border-slate-200 transition-colors duration-300';
      case 'default':
      default:
        return 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 transition-colors duration-300';
    }
  };

  const getLinkColor = (targetId: string, isAssistant: boolean) => {
    const isHighlighted = isNodeHighlighted(targetId) || selectedNodeId === targetId || isLinkOnBranchPath(targetId);
    const isDark = document.documentElement.classList.contains('dark');
    if (backgroundOption === 'emerald') {
      return isHighlighted ? '#10b981' : (isDark ? '#064e3b' : '#a7f3d0');
    }
    if (backgroundOption === 'amber') {
      return isHighlighted ? '#f59e0b' : (isDark ? '#451a03' : '#fde68a');
    }
    if (backgroundOption === 'cosmic') {
      return isHighlighted ? '#a855f7' : '#312e81';
    }
    if (backgroundOption === 'plain-white') {
      return isHighlighted ? '#0f172a' : '#cbd5e1';
    }
    // Default
    return isHighlighted ? '#6366f1' : (isDark ? '#334155' : '#cbd5e1');
  };

  // Container sizing ref
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  // Update dimensions on resize
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({ width: width || 800, height: height || 600 });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Sync node height & width based on shape selections
  useEffect(() => {
    let w = 240;
    let h = 120;
    if (config.nodeShape === 'capsule') {
      w = 230;
      h = 80;
    } else if (config.nodeShape === 'hexagon') {
      w = 140;
      h = 140;
    } else if (config.nodeShape === 'circle') {
      w = 140;
      h = 140;
    } else if (config.nodeShape === 'minimal') {
      w = 200;
      h = 80;
    }
    setConfig((prev) => ({ ...prev, nodeWidth: w, nodeHeight: h }));
  }, [config.nodeShape]);

  // Handle expand/collapse toggle
  const handleToggleCollapse = (id: string) => {
    setCollapsedNodeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Helper to expand all ancestors of a node to ensure it becomes visible
  const expandAncestorsOfNode = (nodeId: string) => {
    // Traverse data tree to find path of ancestors to target nodeId
    const path: string[] = [];
    const findPath = (current: OrgChartNodeData, targetId: string, currentPath: string[]): boolean => {
      if (current.id === targetId) {
        return true;
      }
      if (current.children) {
        for (const child of current.children) {
          currentPath.push(current.id);
          if (findPath(child, targetId, currentPath)) {
            return true;
          }
          currentPath.pop();
        }
      }
      return false;
    };

    findPath(data, nodeId, path);

    if (path.length > 0) {
      setCollapsedNodeIds((prev) => {
        const next = new Set(prev);
        path.forEach((id) => next.delete(id)); // remove from collapsed set = make visible
        return next;
      });
    }
  };

  // 1. Process tree hierarchy and layout mathematics
  const { layoutNodes, layoutLinks, minBoundX, maxBoundX, minBoundY, maxBoundY } = useMemo(() => {
    // Helper to calculate the subtree height (for vertical stacking calculations)
    const getSubtreeHeight = (n: OrgChartNodeData, isVert = false): number => {
      const currentH = isVert ? config.nodeHeight * 0.85 : config.nodeHeight;
      if (collapsedNodeIds.has(n.id)) {
        return currentH;
      }
      const children = (n.children || []).filter((c) => !c.isAssistant);
      if (children.length === 0) {
        return currentH;
      }
      
      if (n.childrenLayout === 'vertical') {
        let totalHeight = currentH;
        children.forEach((child) => {
          totalHeight += getSubtreeHeight(child, true); // no separation between stacked siblings
        });
        return totalHeight;
      } else {
        let maxChildH = 0;
        children.forEach((child) => {
          const h = getSubtreeHeight(child, false);
          if (h > maxChildH) maxChildH = h;
        });
        return currentH + config.verticalSpacing + maxChildH;
      }
    };

    // Helper to calculate the subtree width (for horizontal stacking calculations)
    const getSubtreeWidth = (n: OrgChartNodeData, isVert = false): number => {
      const currentW = isVert ? config.nodeWidth * 0.85 : config.nodeWidth;
      if (collapsedNodeIds.has(n.id)) {
        return currentW;
      }
      const children = (n.children || []).filter((c) => !c.isAssistant);
      if (children.length === 0) {
        return currentW;
      }
      
      if (n.childrenLayout === 'vertical') {
        let maxChildW = 0;
        children.forEach((child) => {
          const w = getSubtreeWidth(child, true);
          if (w > maxChildW) maxChildW = w;
        });
        return Math.max(currentW, maxChildW);
      } else {
        let totalWidth = 0;
        children.forEach((child) => {
          const w = getSubtreeWidth(child, false);
          totalWidth += w + config.horizontalSpacing;
        });
        return Math.max(currentW, totalWidth - config.horizontalSpacing);
      }
    };

    // Initialize d3 hierarchy, filtering out children for collapsed nodes
    // and filtering out assistant and vertical nodes from the standard tree layout to keep columns compact
    const root = hierarchy<OrgChartNodeData>(data, (d) => {
      if (collapsedNodeIds.has(d.id)) {
        return null;
      }
      if (d.children) {
        return d.children.filter((child) => !child.isAssistant && d.childrenLayout !== 'vertical');
      }
      return null;
    });

    // Determine horizontal spacing and node heights
    const dx = config.layout === 'vertical'
      ? config.nodeWidth + config.horizontalSpacing
      : config.nodeHeight + config.horizontalSpacing;
    const dy = config.layout === 'vertical'
      ? config.nodeHeight + config.verticalSpacing
      : config.nodeWidth + config.verticalSpacing;

    // Apply tree layout coordinates with separation equalized to 1 for ultra-compact spacing
    const treeLayout = tree<OrgChartNodeData>().nodeSize([dx, dy]).separation((a, b) => 1);
    const layoutRoot = treeLayout(root);

    // Map calculated layout coordinates
    const customCoords = new Map<string, { x: number; y: number }>();
    layoutRoot.descendants().forEach((node) => {
      const lx = config.layout === 'vertical' ? node.x : node.y;
      const ly = config.layout === 'vertical' ? node.y : node.x;
      customCoords.set(node.data.id, { x: lx, y: ly });
    });

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    const formattedNodes: any[] = [];
    const formattedLinks: any[] = [];

    // Recursive layout builder for the entire tree
    const traverseAndLayout = (
      node: OrgChartNodeData,
      parentCoords?: { x: number; y: number },
      isVerticalChild = false,
      verticalOffset = 0
    ) => {
      let lx = 0;
      let ly = 0;

      const currentW = isVerticalChild ? config.nodeWidth * 0.85 : config.nodeWidth;
      const currentH = isVerticalChild ? config.nodeHeight * 0.85 : config.nodeHeight;

      if (customCoords.has(node.id)) {
        // Standard D3 positioned node
        const coords = customCoords.get(node.id)!;
        lx = coords.x;
        ly = coords.y;
      } else if (isVerticalChild && parentCoords) {
        // Stacked child - NO INDENTATION!
        if (config.layout === 'vertical') {
          lx = parentCoords.x + (config.nodeWidth - currentW) / 2; // centered exactly horizontally with parent
          ly = verticalOffset;
        } else {
          lx = verticalOffset;
          ly = parentCoords.y + (config.nodeHeight - currentH) / 2; // centered exactly vertically with parent
        }
      } else {
        // Fallback for unpositioned nodes
        return;
      }

      // Track bounds for fit-to-screen
      minX = Math.min(minX, lx);
      maxX = Math.max(maxX, lx + currentW);
      minY = Math.min(minY, ly);
      maxY = Math.max(maxY, ly + currentH);

      // Add to nodes list
      formattedNodes.push({
        id: node.id,
        nodeData: node,
        x: lx,
        y: ly,
        hasChildren: !!node.children && node.children.length > 0,
        isCollapsed: collapsedNodeIds.has(node.id),
        isVerticalChild: isVerticalChild,
      });

      // If collapsed, do not lay out children or assistants
      if (collapsedNodeIds.has(node.id)) {
        return;
      }

      // Process assistants first
      const assistants = (node.children || []).filter((child) => child.isAssistant);
      assistants.forEach((assistant, index) => {
        let ax = 0;
        let ay = 0;

        if (config.layout === 'vertical') {
          // Alternate left and right for assistants, or stack if multiple
          if (index % 2 === 0) {
            ax = lx - config.nodeWidth - 50;
          } else {
            ax = lx + config.nodeWidth + 50;
          }
          ay = ly + Math.floor(index / 2) * (config.nodeHeight + 25);
        } else {
          // Alternate above and below for horizontal layout
          ax = lx + Math.floor(index / 2) * (config.nodeWidth + 25);
          if (index % 2 === 0) {
            ay = ly - config.nodeHeight - 50;
          } else {
            ay = ly + config.nodeHeight + 50;
          }
        }

        minX = Math.min(minX, ax);
        maxX = Math.max(maxX, ax + config.nodeWidth);
        minY = Math.min(minY, ay);
        maxY = Math.max(maxY, ay + config.nodeHeight);

        formattedNodes.push({
          id: assistant.id,
          nodeData: assistant,
          x: ax,
          y: ay,
          hasChildren: !!assistant.children && assistant.children.length > 0,
          isCollapsed: collapsedNodeIds.has(assistant.id),
          isAssistant: true,
        });

        // Add assistant link
        formattedLinks.push({
          id: `link-assistant-${node.id}-${assistant.id}`,
          sourceId: node.id,
          targetId: assistant.id,
          sourceX: lx,
          sourceY: ly,
          targetX: ax,
          targetY: ay,
          isAssistantLink: true,
        });
      });

      // Process regular children
      const regularChildren = (node.children || []).filter((child) => !child.isAssistant);
      if (regularChildren.length > 0) {
        if (node.childrenLayout === 'vertical') {
          // Children are stacked (vertically if layout is vertical, horizontally if layout is horizontal)
          // NO connecting lines are pushed (meaning no lines are drawn)
          let currentOffset = 0;
          const parentH = isVerticalChild ? config.nodeHeight * 0.85 : config.nodeHeight;
          const parentW = isVerticalChild ? config.nodeWidth * 0.85 : config.nodeWidth;

          if (config.layout === 'vertical') {
            currentOffset = ly + parentH; // direct touch, no gap
          } else {
            currentOffset = lx + parentW; // direct touch, no gap
          }

          regularChildren.forEach((child) => {
            traverseAndLayout(child, { x: lx, y: ly }, true, currentOffset);
            
            if (config.layout === 'vertical') {
              const subtreeH = getSubtreeHeight(child, true);
              currentOffset += subtreeH; // no space between stacked items
            } else {
              const subtreeW = getSubtreeWidth(child, true);
              currentOffset += subtreeW; // no space between stacked items
            }
          });
        } else {
          // Children are laid out normally by D3
          regularChildren.forEach((child) => {
            traverseAndLayout(child, { x: lx, y: ly }, false, 0);

            // Add normal link connection
            formattedLinks.push({
              id: `link-${node.id}-${child.id}`,
              sourceId: node.id,
              targetId: child.id,
              sourceX: lx,
              sourceY: ly,
              targetX: customCoords.get(child.id)!.x,
              targetY: customCoords.get(child.id)!.y,
              isAssistantLink: false,
            });
          });
        }
      }
    };

    // Run custom traversal layout builder
    traverseAndLayout(data);

    return {
      layoutNodes: formattedNodes,
      layoutLinks: formattedLinks,
      minBoundX: minX === Infinity ? 0 : minX,
      maxBoundX: maxX === -Infinity ? 800 : maxX,
      minBoundY: minY === Infinity ? 0 : minY,
      maxBoundY: maxY === -Infinity ? 600 : maxY,
    };
  }, [data, collapsedNodeIds, config.layout, config.nodeShape, config.nodeWidth, config.nodeHeight, config.verticalSpacing, config.horizontalSpacing]);

  // Center/Fit algorithm
  const handleFitToScreen = () => {
    const chartWidth = maxBoundX - minBoundX;
    const chartHeight = maxBoundY - minBoundY;

    if (chartWidth <= 0 || chartHeight <= 0) return;

    // Pad limits
    const padding = 60;
    const scaleX = (dimensions.width - padding * 2) / chartWidth;
    const scaleY = (dimensions.height - padding * 2) / chartHeight;
    const nextScale = Math.max(0.15, Math.min(1.2, Math.min(scaleX, scaleY)));

    // Position centered
    const nextTranslateX = (dimensions.width - chartWidth * nextScale) / 2 - minBoundX * nextScale;
    const nextTranslateY = (dimensions.height - chartHeight * nextScale) / 2 - minBoundY * nextScale;

    setZoomState({
      translateX: nextTranslateX,
      translateY: nextTranslateY,
      scale: nextScale,
    });
  };

  // Center and highlight a specific node on screen
  const handleCenterOnNode = (nodeId: string) => {
    const targetNode = layoutNodes.find((n) => n.id === nodeId);
    if (!targetNode) return;

    const scale = Math.max(0.85, zoomState.scale); // ensure highly visible and comfortable scale
    const nodeW = targetNode.isVerticalChild ? config.nodeWidth * 0.85 : config.nodeWidth;
    const nodeH = targetNode.isVerticalChild ? config.nodeHeight * 0.85 : config.nodeHeight;

    // Check if selecting the top node (the root node of the dataset)
    const isTopNode = nodeId === data.id;

    let targetX = 0;
    let targetY = 0;

    if (isTopNode) {
      // Centered horizontally, but at the top center of the screen
      targetX = dimensions.width / 2 - (targetNode.x + nodeW / 2) * scale;
      targetY = 80 - targetNode.y * scale;
    } else {
      // Centered perfectly on screen
      targetX = dimensions.width / 2 - (targetNode.x + nodeW / 2) * scale;
      targetY = dimensions.height / 2 - (targetNode.y + nodeH / 2) * scale;
    }

    setZoomState({
      translateX: targetX,
      translateY: targetY,
      scale,
    });
  };

  // On first load, perform initial layout fit-to-screen
  useEffect(() => {
    // Small delay to ensure client bounding rect finishes computing
    const timer = setTimeout(() => {
      handleFitToScreen();
    }, 100);
    return () => clearTimeout(timer);
  }, [dimensions.width, dimensions.height, config.layout]);

  // Mouse wheel zoom centered under cursor
  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // A standard mechanical wheel tick has a deltaY of +/- 100 or 120.
    // We normalize deltaY to represent ticks (fractions for smooth trackpads, integers for wheels)
    const ticks = e.deltaY / 100;
    
    // Zoom exactly 10% (1.10x or 1/1.10x) per complete standard mechanical wheel tick
    const tickPower = -ticks;
    const factor = Math.pow(1.10, tickPower);
    const newScale = Math.max(0.15, Math.min(3, zoomState.scale * factor));

    const dx = mouseX - zoomState.translateX;
    const dy = mouseY - zoomState.translateY;

    setZoomState({
      translateX: mouseX - dx * (newScale / zoomState.scale),
      translateY: mouseY - dy * (newScale / zoomState.scale),
      scale: newScale,
    });
  };

  // Drag pan controls
  const handleMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.interactive-control')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - zoomState.translateX, y: e.clientY - zoomState.translateY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setZoomState((prev) => ({
      ...prev,
      translateX: e.clientX - dragStart.x,
      translateY: e.clientY - dragStart.y,
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch Panning for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.interactive-control')) return;
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      setDragStart({ x: touch.clientX - zoomState.translateX, y: touch.clientY - zoomState.translateY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setZoomState((prev) => ({
        ...prev,
        translateX: touch.clientX - dragStart.x,
        translateY: touch.clientY - dragStart.y,
      }));
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Flat list search lookup
  const flatSearchList = useMemo(() => {
    const list: OrgChartNodeData[] = [];
    const traverse = (n: OrgChartNodeData) => {
      list.push(n);
      if (n.children) {
        n.children.forEach(traverse);
      }
    };
    traverse(data);
    return list;
  }, [data]);

  // Dynamic filter search results
  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    return flatSearchList.filter(
      (n) =>
        n.name.toLowerCase().includes(query) ||
        (n.role && n.role.toLowerCase().includes(query)) ||
        (n.details?.skills && n.details.skills.some((s) => s.toLowerCase().includes(query)))
    );
  }, [searchQuery, flatSearchList]);

  // Click on search result
  const handleSelectSearchResult = (node: OrgChartNodeData) => {
    setSearchQuery('');
    setSearchFocused(false);
    expandAncestorsOfNode(node.id);
    setSelectedNodeId(node.id);
    setIsRightSidebarCollapsed(false);

    // Short delay to allow browser to calculate newly expanded tree structure layout coords
    setTimeout(() => {
      handleCenterOnNode(node.id);
    }, 150);
  };

  // Selected node details object
  const selectedNodeFull = useMemo(() => {
    if (!selectedNodeId) return null;
    return flatSearchList.find((n) => n.id === selectedNodeId) || null;
  }, [selectedNodeId, flatSearchList]);

  // Manager of selected node
  const selectedNodeManager = useMemo(() => {
    if (!selectedNodeId || selectedNodeId === 'org-root') return null;
    return flatSearchList.find((n) =>
      n.children?.some((child) => child.id === selectedNodeId)
    ) || null;
  }, [selectedNodeId, flatSearchList]);

  // Direct reports (children) of selected node
  const selectedNodeReports = useMemo(() => {
    if (!selectedNodeFull) return [];
    return selectedNodeFull.children || [];
  }, [selectedNodeFull]);

  // Path hierarchy trail (Org -> Dept -> Employee)
  const structuralPath = useMemo(() => {
    if (!selectedNodeId) return [];
    const path: OrgChartNodeData[] = [];
    const findPath = (current: OrgChartNodeData, targetId: string, currentPath: OrgChartNodeData[]): boolean => {
      currentPath.push(current);
      if (current.id === targetId) {
        return true;
      }
      if (current.children) {
        for (const child of current.children) {
          if (findPath(child, targetId, currentPath)) {
            return true;
          }
        }
      }
      currentPath.pop();
      return false;
    };
    findPath(data, selectedNodeId, path);
    return path;
  }, [selectedNodeId, data]);

  // Check if a node is part of the active selected node's branch path
  const isNodeOnBranchPath = (nodeId: string) => {
    if (!selectedNodeId) return false;
    return structuralPath.some((n) => n.id === nodeId);
  };

  // Check if a link is part of the active selected node's branch path
  const isLinkOnBranchPath = (targetId: string) => {
    if (!selectedNodeId) return false;
    return structuralPath.some((n) => n.id === targetId);
  };

  const hasActiveSelection = !!(selectedNodeId && selectedNodeId !== 'org-root');

  // Expand / Collapse All Utilities
  const handleExpandAll = () => {
    setCollapsedNodeIds(new Set());
  };

  const handleCollapseAll = () => {
    const allIds = new Set<string>();
    const traverse = (n: OrgChartNodeData) => {
      if (n.children && n.children.length > 0) {
        allIds.add(n.id);
        n.children.forEach(traverse);
      }
    };
    traverse(data);
    setCollapsedNodeIds(allIds);
  };

  // Advanced contextual collapse / expand handlers
  const handleCollapseAllBelow = (nodeId: string) => {
    const targetNode = flatSearchList.find((n) => n.id === nodeId);
    if (!targetNode) return;

    const idsToCollapse = new Set<string>();
    const traverse = (n: OrgChartNodeData) => {
      if (n.children && n.children.length > 0) {
        idsToCollapse.add(n.id);
        n.children.forEach(traverse);
      }
    };
    traverse(targetNode);

    setCollapsedNodeIds((prev) => {
      const next = new Set(prev);
      idsToCollapse.forEach((id) => next.add(id));
      return next;
    });
  };

  const handleExpandAllBelow = (nodeId: string) => {
    const targetNode = flatSearchList.find((n) => n.id === nodeId);
    if (!targetNode) return;

    const idsToExpand = new Set<string>();
    const traverse = (n: OrgChartNodeData) => {
      idsToExpand.add(n.id);
      if (n.children) {
        n.children.forEach(traverse);
      }
    };
    traverse(targetNode);

    setCollapsedNodeIds((prev) => {
      const next = new Set(prev);
      idsToExpand.forEach((id) => next.delete(id));
      return next;
    });
  };

  const handleCollapseAllAbove = (nodeId: string) => {
    // 1. Find ancestor path of this node (from root to target)
    const ancestorPath = new Set<string>();
    const findPath = (current: OrgChartNodeData, targetId: string, currentPath: string[]): boolean => {
      currentPath.push(current.id);
      if (current.id === targetId) {
        currentPath.forEach((id) => ancestorPath.add(id));
        return true;
      }
      if (current.children) {
        for (const child of current.children) {
          if (findPath(child, targetId, currentPath)) {
            return true;
          }
        }
      }
      currentPath.pop();
      return false;
    };
    findPath(data, nodeId, []);

    // 2. Traverse the entire tree and collapse any node with children that is NOT in the ancestorPath
    const idsToCollapse = new Set<string>();
    const traverse = (n: OrgChartNodeData) => {
      if (n.children && n.children.length > 0) {
        if (!ancestorPath.has(n.id)) {
          idsToCollapse.add(n.id);
        }
        n.children.forEach(traverse);
      }
    };
    traverse(data);

    // 3. Set new collapsed nodes: keep ancestor path expanded, collapse everything else
    setCollapsedNodeIds((prev) => {
      const next = new Set(prev);
      // Remove ancestors from collapsed set so they are visible
      ancestorPath.forEach((id) => next.delete(id));
      // Add other branch nodes to collapsed set
      idsToCollapse.forEach((id) => next.add(id));
      return next;
    });

    // 4. Center on target node
    setTimeout(() => {
      handleCenterOnNode(nodeId);
    }, 150);
  };

  const handleCopyDirectLink = (nodeId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('node', nodeId);
    url.hash = ''; // Clear hash for neatness
    const linkStr = url.toString();

    navigator.clipboard.writeText(linkStr)
      .then(() => {
        const targetNode = flatSearchList.find((n) => n.id === nodeId);
        setToastMessage(`Direct link copied for ${targetNode?.name || 'node'}!`);
        setTimeout(() => setToastMessage(null), 3000);
      })
      .catch((err) => {
        console.error('Failed to copy text: ', err);
      });
  };

  // Handle URL deep-linking on load
  useEffect(() => {
    const handleDeepLink = () => {
      const searchParams = new URLSearchParams(window.location.search);
      let nodeId = searchParams.get('node');
      
      if (!nodeId && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        nodeId = hashParams.get('node');
      }

      if (nodeId) {
        const node = flatSearchList.find((n) => n.id === nodeId);
        if (node) {
          // Expand its ancestors to make it visible
          expandAncestorsOfNode(node.id);
          setSelectedNodeId(node.id);
          setIsRightSidebarCollapsed(false);
          
          // Delay to ensure tree layout recalculates first
          setTimeout(() => {
            handleCenterOnNode(node.id);
          }, 300);
        }
      }
    };

    // Delay slightly to allow initial layout and fit-to-screen to compute first
    const timer = setTimeout(() => {
      handleDeepLink();
    }, 600);

    return () => clearTimeout(timer);
  }, [flatSearchList]);

  // Quick zoom level modifiers
  const handleZoomIn = () => {
    setZoomState((prev) => ({ ...prev, scale: Math.min(3, prev.scale + 0.1) }));
  };

  const handleZoomOut = () => {
    setZoomState((prev) => ({ ...prev, scale: Math.max(0.15, prev.scale - 0.1) }));
  };

  // Node highlight checker (matches search or selection)
  const isNodeHighlighted = (id: string) => {
    if (!searchQuery) return false;
    const query = searchQuery.toLowerCase();
    const node = flatSearchList.find((n) => n.id === id);
    if (!node) return false;
    return (
      node.name.toLowerCase().includes(query) ||
      (node.role && node.role.toLowerCase().includes(query))
    );
  };

  // Helper to generate a downloadable SVG
  const handleExportSVG = () => {
    const svgElement = document.getElementById('org-chart-svg');
    if (!svgElement) return;

    const svgString = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `novasphere-org-chart-${config.layout}-${config.nodeShape}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Helper to generate a downloadable high-resolution PNG of the current view
  const handleExportPNG = async () => {
    const svgElement = document.getElementById('org-chart-svg') as unknown as SVGSVGElement | null;
    if (!svgElement) return;

    setIsExportingPNG(true);

    try {
      // Get exact viewport client dimensions of the svg container
      const width = svgElement.clientWidth || 1200;
      const height = svgElement.clientHeight || 800;

      // Scale multiplier (3x for ultra-sharp high-resolution rendering)
      const scale = 3;

      // Clone the SVG so we don't mess up the live, active DOM node
      const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
      clonedSvg.setAttribute('width', (width * scale).toString());
      clonedSvg.setAttribute('height', (height * scale).toString());
      clonedSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);

      // Ensure inline styles for all document stylesheets are added so Tailwind works beautifully
      const styleElement = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      let styles = '';
      try {
        for (let i = 0; i < document.styleSheets.length; i++) {
          const sheet = document.styleSheets[i];
          try {
            for (let j = 0; j < sheet.cssRules.length; j++) {
              styles += sheet.cssRules[j].cssText + '\n';
            }
          } catch (e) {
            // Safe fallback for cross-origin styles
          }
        }
      } catch (e) {
        // Safe fallback
      }
      styleElement.textContent = styles;
      clonedSvg.insertBefore(styleElement, clonedSvg.firstChild);

      // Inline any remote Unsplash images to base64 Data URLs so the browser won't refuse to render them in Canvas!
      const imgElements = clonedSvg.querySelectorAll('img');
      const inlinePromises = Array.from(imgElements).map(async (img) => {
        const src = img.getAttribute('src');
        if (src && src.startsWith('http')) {
          try {
            const response = await fetch(src, { mode: 'cors' });
            const blob = await response.blob();
            await new Promise<void>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                img.setAttribute('src', reader.result as string);
                resolve();
              };
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
          } catch (err) {
            console.warn('Failed to inline avatar image for export:', src, err);
          }
        }
      });

      // Wait for all image conversions to finish
      await Promise.all(inlinePromises);

      // Serialize the fully inlined SVG
      const svgString = new XMLSerializer().serializeToString(clonedSvg);
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => {
          // Create the canvas at 3x scale resolution
          const canvas = document.createElement('canvas');
          canvas.width = width * scale;
          canvas.height = height * scale;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            // Apply background color to canvas (light or dark mode / custom background option)
            let canvasBg = '#f8fafc'; // Default light slate-50
            const isDark = document.documentElement.classList.contains('dark');
            if (backgroundOption === 'emerald') {
              canvasBg = isDark ? '#091e15' : '#f0fdf4';
            } else if (backgroundOption === 'amber') {
              canvasBg = isDark ? '#1c0d02' : '#fdfbeb';
            } else if (backgroundOption === 'cosmic') {
              canvasBg = '#020617';
            } else {
              canvasBg = isDark ? '#020617' : '#f8fafc'; // slate-950 or slate-50
            }
            ctx.fillStyle = canvasBg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Draw our SVG image onto canvas
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            try {
              const pngUrl = canvas.toDataURL('image/png');
              const link = document.createElement('a');
              link.href = pngUrl;
              link.download = `novasphere-org-chart-${config.layout}-${config.nodeShape}.png`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              resolve();
            } catch (err) {
              reject(err);
            }
          } else {
            reject(new Error('Failed to get 2D context'));
          }
        };

        img.onerror = (e) => reject(new Error('Image failed to load: ' + e));
        img.src = url;
      });

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('High-resolution PNG export failed:', error);
      alert('Could not export PNG because of security restrictions or cross-origin images.');
    } finally {
      setIsExportingPNG(false);
    }
  };

  return (
    <div className={`w-full h-full flex flex-col lg:flex-row overflow-hidden relative ${getOuterContainerClass()}`} id="org-chart-main">
      
      {/* 1. Left Sidebar: Library Customizer */}
      <div className={`w-full lg:w-[300px] border-b lg:border-b-0 lg:border-r flex flex-col h-auto lg:h-full overflow-y-auto flex-shrink-0 shadow-sm z-10 no-scrollbar ${getSidebarClass()}`}>
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 mb-3">
            <Settings className="w-4 h-4 text-indigo-500" />
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Library Customizer
            </h3>
          </div>

          <div className="space-y-4">
            {/* Shape Customizer */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Node Shape
              </label>
              <select
                value={config.nodeShape}
                onChange={(e) => setConfig((prev) => ({ ...prev, nodeShape: e.target.value as NodeShape }))}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-medium text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-500"
              >
                <option value="card">Modern Card</option>
                <option value="capsule">Pill Capsule</option>
                <option value="hexagon">Futuristic Hex</option>
                <option value="circle">Full Circle</option>
                <option value="minimal">Minimalist Border</option>
              </select>
            </div>

            {/* Link Customizer */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Connector Lines
              </label>
              <select
                value={config.linkType}
                onChange={(e) => setConfig((prev) => ({ ...prev, linkType: e.target.value as LinkType }))}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-medium text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-500"
              >
                <option value="bezier">Cubic Bezier</option>
                <option value="step">Orthogonal Step</option>
                <option value="straight">Direct Diagonal</option>
              </select>
            </div>

            {/* Spatials adjust sliders (advanced) */}
            <div className="space-y-3.5 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span className="font-semibold">Vertical Separation</span>
                  <span>{config.verticalSpacing}px</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={config.verticalSpacing}
                  onChange={(e) => setConfig((prev) => ({ ...prev, verticalSpacing: Number(e.target.value) }))}
                  className="w-full accent-indigo-500 h-1 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span className="font-semibold">Horizontal Separation</span>
                  <span>{config.horizontalSpacing}px</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="120"
                  value={config.horizontalSpacing}
                  onChange={(e) => setConfig((prev) => ({ ...prev, horizontalSpacing: Number(e.target.value) }))}
                  className="w-full accent-indigo-500 h-1 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            {/* Visual Theme customizer */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Visual Theme
              </label>
              <div className="grid grid-cols-2 gap-1 bg-slate-50 dark:bg-slate-800/40 p-1 rounded-xl border border-slate-150 dark:border-slate-800">
                <button
                  onClick={() => setBackgroundOption('default')}
                  className={`text-[10px] py-1 px-1 rounded-lg font-bold transition-all ${
                    backgroundOption === 'default'
                      ? 'bg-white dark:bg-slate-800 shadow-sm text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  Slate Default
                </button>
                <button
                  onClick={() => setBackgroundOption('emerald')}
                  className={`text-[10px] py-1 px-1 rounded-lg font-bold transition-all ${
                    backgroundOption === 'emerald'
                      ? 'bg-white dark:bg-slate-800 shadow-sm text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  Emerald Wood
                </button>
                <button
                  onClick={() => setBackgroundOption('amber')}
                  className={`text-[10px] py-1 px-1 rounded-lg font-bold transition-all ${
                    backgroundOption === 'amber'
                      ? 'bg-white dark:bg-slate-800 shadow-sm text-amber-600 dark:text-amber-400'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  Amber Spice
                </button>
                <button
                  onClick={() => setBackgroundOption('cosmic')}
                  className={`text-[10px] py-1 px-1 rounded-lg font-bold transition-all ${
                    backgroundOption === 'cosmic'
                      ? 'bg-white dark:bg-slate-800 shadow-sm text-purple-600 dark:text-purple-400'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  Deep Cosmic
                </button>
                <button
                  onClick={() => setBackgroundOption('plain-white')}
                  className={`text-[10px] py-1 px-1 rounded-lg font-bold transition-all col-span-2 ${
                    backgroundOption === 'plain-white'
                      ? 'bg-white dark:bg-slate-800 shadow-sm text-slate-800 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  Plain White (Light)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Interaction Screen */}
      <div className="flex-1 flex flex-col relative h-[60vh] lg:h-full overflow-hidden select-none" ref={containerRef}>
        
        {/* Navigation / Floating Controls Over Canvas */}
        <div className="absolute top-4 left-4 right-4 z-10 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between interactive-control">
          
          {/* A. Search Field */}
          <div className="relative w-full md:w-80">
            <div className="relative flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm px-3.5 py-2">
              <Search className="w-4 h-4 text-slate-400 mr-2 flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, title, or skills..."
                className="w-full text-sm outline-none text-slate-800 dark:text-slate-100 bg-transparent placeholder-slate-400"
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"
                >
                  <X className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}
            </div>

            {/* Dropdown Results */}
            {searchFocused && searchQuery && filteredResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg max-h-60 overflow-y-auto z-20 divide-y divide-slate-100 dark:divide-slate-800">
                {filteredResults.map((res) => (
                  <button
                    key={res.id}
                    onMouseDown={() => handleSelectSearchResult(res)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {res.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {res.role || (res.type === 'department' ? 'Department' : 'Organization Root')}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {searchFocused && searchQuery && filteredResults.length === 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-4 text-center text-sm text-slate-400 z-20">
                No matching team members found
              </div>
            )}
          </div>

          {/* B. Mode Switches */}
          <div className="flex items-center gap-2 self-end md:self-auto bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-1 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm">
            <button
              onClick={() => setConfig(prev => ({ ...prev, layout: prev.layout === 'vertical' ? 'horizontal' : 'vertical' }))}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Grid className="w-3.5 h-3.5" />
              Layout: {config.layout === 'vertical' ? 'Vertical' : 'Horizontal'}
            </button>

            <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1" />

            <button
              onClick={handleExpandAll}
              className="px-2 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Expand All Nodes"
            >
              Expand All
            </button>
            <button
              onClick={handleCollapseAll}
              className="px-2 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Collapse All Nodes"
            >
              Collapse All
            </button>

            <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1" />

            <button
              onClick={() => setIsRightSidebarCollapsed(!isRightSidebarCollapsed)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-850"
              title="Toggle Right Sidebar"
            >
              <User className="w-3.5 h-3.5 text-indigo-500" />
              {isRightSidebarCollapsed ? 'Show Details' : 'Hide Details'}
            </button>
          </div>
        </div>

        {/* C. Floating Zoom & Control Panel (Bottom Left) */}
        <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-1.5 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm interactive-control">
          <button
            onClick={handleZoomIn}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleFitToScreen}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
            title="Fit to Screen"
          >
            <Maximize className="w-4 h-4" />
          </button>
          <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1" />
          <span className="text-xs font-mono text-slate-500 font-medium px-1.5 select-none">
            {Math.round(zoomState.scale * 100)}%
          </span>
        </div>

        {/* D. Brand Banner Header (Top Right Background) */}
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2 pointer-events-auto interactive-control">
          <button
            onClick={handleExportSVG}
            className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs px-3 py-2 rounded-xl shadow-sm font-semibold flex items-center gap-1.5 transition-colors"
            title="Export full resolution layout to vector SVG file"
          >
            <Download className="w-3.5 h-3.5" />
            Export SVG
          </button>
          <button
            onClick={handleExportPNG}
            disabled={isExportingPNG}
            className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs px-3 py-2 rounded-xl shadow-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            title="Export high-resolution PNG image of current view"
          >
            {isExportingPNG ? (
              <>
                <span className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
                Exporting...
              </>
            ) : (
              <>
                <Camera className="w-3.5 h-3.5 text-indigo-500" />
                Export PNG
              </>
            )}
          </button>
        </div>

        {/* -------------------- SVG CANVAS -------------------- */}
        <svg
          id="org-chart-svg"
          className={`w-full h-full cursor-grab active:cursor-grabbing outline-none transition-colors duration-300 ${getSvgBackgroundClass()}`}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Subtle Background Grid (Sleek Radial Dot Pattern) */}
          <defs>
            <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1" fill={getGridColor()} className={getGridOpacityClass()} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Interactive Panned and Zoomed View Group */}
          <motion.g
            animate={{
              transform: `translate(${zoomState.translateX}px, ${zoomState.translateY}px) scale(${zoomState.scale})`
            }}
            transition={isDragging ? { type: 'tween', duration: 0 } : { type: 'spring', stiffness: 140, damping: 22, mass: 1 }}
          >
            
            {/* Draw Link Connection Lines */}
            <g id="chart-links">
              <AnimatePresence>
                {layoutLinks.map((link) => (
                  <OrgChartLink
                    key={link.id}
                    id={link.id}
                    sourceX={link.sourceX}
                    sourceY={link.sourceY}
                    targetX={link.targetX}
                    targetY={link.targetY}
                    linkType={config.linkType}
                    layout={config.layout}
                    nodeWidth={config.nodeWidth}
                    nodeHeight={config.nodeHeight}
                    isHighlighted={isNodeHighlighted(link.targetId) || isLinkOnBranchPath(link.targetId)}
                    isDimmed={hasActiveSelection && link.targetId !== selectedNodeId && !isLinkOnBranchPath(link.targetId)}
                    isAssistantLink={link.isAssistantLink}
                    color={getLinkColor(link.targetId, link.isAssistantLink)}
                  />
                ))}
              </AnimatePresence>
            </g>

            {/* Draw Layout Nodes */}
            <g id="chart-nodes">
              {layoutNodes.map((node) => (
                <OrgChartNode
                  key={node.id}
                  node={node.nodeData}
                  x={node.x}
                  y={node.y}
                  width={node.isVerticalChild ? config.nodeWidth * 0.85 : config.nodeWidth}
                  height={node.isVerticalChild ? config.nodeHeight * 0.85 : config.nodeHeight}
                  shape={config.nodeShape}
                  layout={config.layout}
                  isCollapsed={node.isCollapsed}
                  hasChildren={node.hasChildren}
                  isHighlighted={isNodeHighlighted(node.id) || isNodeOnBranchPath(node.id)}
                  isDimmed={hasActiveSelection && node.id !== selectedNodeId && !isNodeOnBranchPath(node.id)}
                  isSelected={selectedNodeId === node.id}
                  onToggleCollapse={handleToggleCollapse}
                  onClickNode={(n) => {
                    setSelectedNodeId(n.id);
                    setIsRightSidebarCollapsed(false);
                    handleCenterOnNode(n.id);
                  }}
                  onContextMenuNode={(e, n) => {
                    setContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      node: n,
                    });
                  }}
                  theme={backgroundOption}
                  isVerticalChild={node.isVerticalChild}
                />
              ))}
            </g>
          </motion.g>
        </svg>

        {/* Drag Helper Tip overlay */}
        <div className="absolute top-18 right-4 z-5 text-[10px] text-slate-400 bg-white/60 dark:bg-slate-900/40 px-2 py-1 rounded-md border border-slate-200/50 dark:border-slate-800/40 flex items-center gap-1 backdrop-blur-[2px]">
          <Info className="w-3 h-3 text-slate-400" />
          <span>Drag to pan • Scroll to zoom</span>
        </div>
      </div>

      {/* 3. Collapsible Right Sidebar: Node Information */}
      {!isRightSidebarCollapsed && (
        <div className={`w-full lg:w-[380px] border-t lg:border-t-0 lg:border-l flex flex-col h-auto lg:h-full overflow-y-auto flex-shrink-0 shadow-2xl z-10 no-scrollbar ${getSidebarClass()}`}>
          
          {/* Header with collapse button */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-500" />
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Node Information
              </h3>
            </div>
            <button
              onClick={() => setIsRightSidebarCollapsed(true)}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              title="Collapse Panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 p-5 flex flex-col justify-between">
            <AnimatePresence mode="wait">
              {selectedNodeFull ? (
                <motion.div
                  key={selectedNodeFull.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  {/* Header metadata breadcrumb path */}
                  <div className="flex items-center gap-1 flex-wrap text-[10px] font-medium text-slate-400">
                    {structuralPath.map((p, idx) => (
                      <React.Fragment key={p.id}>
                        <span
                          onClick={() => {
                            setSelectedNodeId(p.id);
                            setIsRightSidebarCollapsed(false);
                          }}
                          className="cursor-pointer hover:text-indigo-500 transition-colors truncate max-w-[100px]"
                        >
                          {p.name.split(' ')[0]}
                        </span>
                        {idx < structuralPath.length - 1 && (
                          <ChevronRight className="w-3 h-3 text-slate-300 flex-shrink-0" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Main Profile Info Card */}
                  <div className="flex items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                    {/* Avatar */}
                    {selectedNodeFull.type === 'person' ? (
                      selectedNodeFull.avatar ? (
                        <img
                          src={selectedNodeFull.avatar}
                          alt={selectedNodeFull.name}
                          className="w-16 h-16 rounded-2xl object-cover shadow-md border-2 border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-400 text-xl border border-slate-200">
                          {selectedNodeFull.name[0]}
                        </div>
                      )
                    ) : (
                      <div
                        className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-md border border-slate-100"
                        style={{ backgroundColor: selectedNodeFull.departmentColor || '#6366f1' }}
                      >
                        {selectedNodeFull.type === 'org' ? (
                          <Building2 className="w-8 h-8" />
                        ) : (
                          <Layers className="w-8 h-8" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">
                        {selectedNodeFull.name}
                      </h2>
                      <p className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 mt-1 flex items-center gap-1">
                        {selectedNodeFull.type === 'person' && (
                          <>
                            <Briefcase className="w-3.5 h-3.5" />
                            {selectedNodeFull.role}
                          </>
                        )}
                        {selectedNodeFull.type === 'department' && 'Department Unit'}
                        {selectedNodeFull.type === 'org' && 'Corporate HQ'}
                      </p>
                      {selectedNodeFull.details?.location && (
                        <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5" />
                          {selectedNodeFull.details.location}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Biography / Description Section */}
                  {selectedNodeFull.details?.bio && (
                    <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-indigo-500" />
                        Biography
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                        {selectedNodeFull.details.bio}
                      </p>
                    </div>
                  )}

                  {/* Level specific stats badges */}
                  {selectedNodeFull.details && (selectedNodeFull.details.budget || selectedNodeFull.details.employeeCount) && (
                    <div className="grid grid-cols-2 gap-3.5">
                      {selectedNodeFull.details.employeeCount && (
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reports Count</p>
                          <p className="text-base font-bold text-slate-800 dark:text-slate-100 mt-1">
                            {selectedNodeFull.details.employeeCount} Members
                          </p>
                        </div>
                      )}
                      {selectedNodeFull.details.budget && (
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Allocated Budget</p>
                          <p className="text-base font-bold text-slate-800 dark:text-slate-100 mt-1">
                            {selectedNodeFull.details.budget}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Skills/Competencies Tag Cloud */}
                  {selectedNodeFull.details?.skills && selectedNodeFull.details.skills.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                        Primary Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedNodeFull.details.skills.map((skill) => (
                          <span
                            key={skill}
                            className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 text-xs px-2.5 py-1 rounded-lg font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reporting / Hierarchy Map Links */}
                  <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Reporting Relationships
                    </h4>

                    <div className="space-y-2">
                      {/* Manager connection */}
                      {selectedNodeManager && (
                        <div className="flex items-center justify-between p-2.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition-colors">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block leading-none">Supervised By</span>
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate block mt-1">{selectedNodeManager.name}</span>
                          </div>
                          <button
                            onClick={() => handleSelectSearchResult(selectedNodeManager)}
                            className="text-[10px] font-bold text-indigo-500 hover:text-indigo-600 px-2 py-1 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg flex items-center gap-0.5 flex-shrink-0"
                          >
                            Go To
                          </button>
                        </div>
                      )}

                      {/* Direct reports/children connection list */}
                      {selectedNodeReports.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block leading-none pb-1">Direct Reports ({selectedNodeReports.length})</span>
                          <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                            {selectedNodeReports.map((report) => (
                              <div
                                key={report.id}
                                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/20 hover:bg-slate-100/50 transition-colors"
                              >
                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate pr-2">{report.name}</span>
                                <button
                                  onClick={() => handleSelectSearchResult(report)}
                                  className="text-[10px] font-bold text-indigo-500 hover:text-indigo-600 flex-shrink-0"
                                >
                                  View
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Contact Box */}
                  {selectedNodeFull.type === 'person' && selectedNodeFull.details?.email && (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                        Quick Contact
                      </h4>
                      <div className="space-y-1.5">
                        <a
                          href={`mailto:${selectedNodeFull.details.email}`}
                          className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:text-indigo-500 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {selectedNodeFull.details.email}
                        </a>
                        {selectedNodeFull.details.phone && (
                          <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            {selectedNodeFull.details.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-2">
                  <User className="w-12 h-12 text-slate-300 dark:text-slate-700" />
                  <p className="text-sm font-semibold text-slate-400">
                    Select any node in the chart to inspect details
                  </p>
                </div>
              )}
            </AnimatePresence>

            {/* Version banner footer (bottom of inspect sidebar) */}
            <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>Novasphere OrgChart Engine</span>
              <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-bold">
                v{version}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 4. Custom Context Menu overlay */}
      {contextMenu && (
        <div
          className="fixed z-50 min-w-[240px] bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-[0_10px_30px_rgba(0,0,0,0.15)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.5)] rounded-2xl p-1.5 font-sans overflow-hidden animate-in fade-in zoom-in-95 duration-100 select-none"
          style={{
            top: `${Math.min(contextMenu.y, window.innerHeight - 250)}px`,
            left: `${Math.min(contextMenu.x, window.innerWidth - 250)}px`,
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Header */}
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-900 mb-1">
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Node Actions
            </p>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate mt-0.5">
              {contextMenu.node.name}
            </p>
          </div>

          <div className="space-y-0.5">
            {/* View Details */}
            <button
              onClick={() => {
                setSelectedNodeId(contextMenu.node.id);
                setIsRightSidebarCollapsed(false);
                setContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-2 transition-colors text-left"
            >
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              <span>Inspect Profile Details</span>
            </button>

            {/* Direct Link */}
            <button
              onClick={() => {
                handleCopyDirectLink(contextMenu.node.id);
                setContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-2 transition-colors text-left"
            >
              <Link className="w-3.5 h-3.5 text-slate-400" />
              <span>Copy Direct Link to View</span>
            </button>

            <div className="h-[1px] bg-slate-100 dark:bg-slate-900 my-1" />

            {/* Focus on Node / Collapse Others */}
            <button
              onClick={() => {
                handleCollapseAllAbove(contextMenu.node.id);
                setContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-2 transition-colors text-left"
              title="Focus on this node by collapsing all other branches of the chart"
            >
              <Compass className="w-3.5 h-3.5 text-slate-400" />
              <span>Focus (Collapse Other Branches)</span>
            </button>

            {/* Collapse / Expand Below */}
            {contextMenu.node.children && contextMenu.node.children.length > 0 && (
              <>
                <button
                  onClick={() => {
                    handleCollapseAllBelow(contextMenu.node.id);
                    setContextMenu(null);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-2 transition-colors text-left"
                >
                  <ChevronsDown className="w-3.5 h-3.5 text-slate-400" />
                  <span>Collapse Everything Below</span>
                </button>

                <button
                  onClick={() => {
                    handleExpandAllBelow(contextMenu.node.id);
                    setContextMenu(null);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-2 transition-colors text-left"
                >
                  <ChevronsUp className="w-3.5 h-3.5 text-slate-400" />
                  <span>Expand Everything Below</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 5. Sleek Custom Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-900 px-4 py-2.5 rounded-full shadow-2xl border border-slate-800 dark:border-slate-200 backdrop-blur-sm"
          >
            <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
