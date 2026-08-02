/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { toPng } from 'html-to-image';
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
  Eye,
  Plus,
  Trash2,
  RotateCcw,
  FileText,
  Edit3,
  Save,
  UserPlus,
  FileDown,
  Menu,
  ChevronDown
} from 'lucide-react';
import { downloadNodeProfilePDF } from '../../utils/pdfExport';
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
  config?: OrgChartConfig;
  onConfigChange?: (newConfig: OrgChartConfig) => void;
  backgroundOption?: 'white' | 'light' | 'dark' | 'black';
  onBackgroundOptionChange?: (bg: 'white' | 'light' | 'dark' | 'black') => void;
}

export const OrgChart: React.FC<OrgChartProps> = ({
  data,
  version,
  config: externalConfig,
  onConfigChange,
  backgroundOption: externalBg,
  onBackgroundOptionChange,
}) => {
  // Config state (controlled or fallback to internal)
  const [internalConfig, setInternalConfig] = useState<OrgChartConfig>({
    layout: 'vertical',
    nodeShape: 'card',
    linkType: 'bezier',
    showAvatars: true,
    nodeWidth: 240,
    nodeHeight: 120,
    verticalSpacing: 90,
    horizontalSpacing: 40,
  });

  const config = externalConfig || internalConfig;
  const setConfig = (updater: OrgChartConfig | ((prev: OrgChartConfig) => OrgChartConfig)) => {
    const next = typeof updater === 'function' ? updater(config) : updater;
    if (onConfigChange) {
      onConfigChange(next);
    } else {
      setInternalConfig(next);
    }
  };

  // Background state (controlled or fallback to internal)
  const [internalBg, setInternalBg] = useState<'white' | 'light' | 'dark' | 'black'>('light');
  const backgroundOption = externalBg || internalBg;
  const setBackgroundOption = (bg: 'white' | 'light' | 'dark' | 'black') => {
    if (onBackgroundOptionChange) {
      onBackgroundOptionChange(bg);
    } else {
      setInternalBg(bg);
    }
  };

  const isDarkCanvas = backgroundOption === 'dark' || backgroundOption === 'black';

  // Expand / Collapse state (Set of collapsed node IDs)
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(new Set());

  // Selected node state for detailed sidebar view
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Search input state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Zoom and Pan states
  const [zoomState, setZoomState] = useState({ translateX: 300, translateY: 60, scale: 0.85 });
  const zoomStateRef = useRef(zoomState);
  useEffect(() => {
    zoomStateRef.current = zoomState;
  }, [zoomState]);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const mouseDownPosRef = useRef({ x: 0, y: 0 });
  const touchStartRef = useRef<{
    mode: 'pan' | 'pinch';
    touch1: { x: number; y: number };
    touch2?: { x: number; y: number };
    dist?: number;
    scale: number;
    translateX: number;
    translateY: number;
  } | null>(null);
  const [isExportingPNG, setIsExportingPNG] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Sidebar collapse state
  const [isRightSidebarCollapsed, setIsRightSidebarCollapsed] = useState(false);
  const [fitRequested, setFitRequested] = useState(1);
  const lastToggledNodeIdRef = useRef<string | null>(null);

  // Right-click context menu and toast states
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: OrgChartNodeData;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Show / Hide position and email details on nodes state
  const [showPositionEmail, setShowPositionEmail] = useState<boolean>(false);

  // Show / Hide note text on chart state
  const [showNotesOnChart, setShowNotesOnChart] = useState<boolean>(true);

  // Legend popover overlay toggle state
  const [showLegendPopover, setShowLegendPopover] = useState<boolean>(false);

  // Mobile / tablet compact menu toggle state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Active chart data state with localStorage persistence
  const [chartData, setChartData] = useState<OrgChartNodeData>(() => {
    try {
      const saved = localStorage.getItem(`orgchart_data_${data.id}`);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse localStorage data', e);
    }
    return data;
  });

  // Sync state if initial prop data id changes (e.g., dataset preset changed in App)
  useEffect(() => {
    setSelectedNodeId(null);
    setCollapsedNodeIds(new Set());
    let nextData = data;
    try {
      const saved = localStorage.getItem(`orgchart_data_${data.id}`);
      if (saved) {
        nextData = JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load chart data on dataset change', e);
    }
    setChartData(nextData);

    // Re-center view on the new root node using fit-to-screen
    const timer = setTimeout(() => {
      handleFitToScreen();
    }, 100);
    return () => clearTimeout(timer);
  }, [data.id]);

  // Modal and form state for creating nodes
  const [addNodeParent, setAddNodeParent] = useState<OrgChartNodeData | null>(null);
  const [newNodeForm, setNewNodeForm] = useState<{
    name: string;
    role: string;
    type: 'person' | 'department' | 'assistant';
    email: string;
    location: string;
    bio: string;
    departmentColor: string;
    notes: string;
  }>({
    name: '',
    role: '',
    type: 'person',
    email: '',
    location: '',
    bio: '',
    departmentColor: '#3b82f6',
    notes: '',
  });

  // Notes inline editor state
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesInput, setNotesInput] = useState('');

  // Save updated tree to state and localStorage
  const saveChartData = (updatedTree: OrgChartNodeData) => {
    setChartData(updatedTree);
    try {
      localStorage.setItem(`orgchart_data_${data.id}`, JSON.stringify(updatedTree));
    } catch (e) {
      console.error('Failed to save chart data to localStorage', e);
    }
  };

  // Reset chart data back to default preset
  const handleResetDataset = () => {
    try {
      localStorage.removeItem(`orgchart_data_${data.id}`);
    } catch (e) {}
    setChartData(data);
    setSelectedNodeId(null);
    setSearchQuery('');
    setCollapsedNodeIds(new Set());
    setToastMessage('Chart reset to default dataset');
    setTimeout(() => setToastMessage(null), 2500);
    setTimeout(() => {
      handleFitToScreen();
    }, 50);
  };

  // Add a new direct report / sub-node to a parent node
  const handleAddChildNode = (parentId: string, nodeValues: typeof newNodeForm) => {
    const newNodeId = `node-${Date.now()}`;
    const newNode: OrgChartNodeData = {
      id: newNodeId,
      name: nodeValues.name,
      type: nodeValues.type === 'assistant' ? 'person' : nodeValues.type,
      isAssistant: nodeValues.type === 'assistant',
      role: nodeValues.type === 'department' ? undefined : (nodeValues.role || (nodeValues.type === 'assistant' ? 'Assistant' : 'Team Member')),
      departmentColor: nodeValues.type === 'department' ? (nodeValues.departmentColor || '#10b981') : undefined,
      notes: nodeValues.notes || '',
      details: {
        email: nodeValues.email,
        location: nodeValues.location,
        bio: nodeValues.bio,
        employeeCount: nodeValues.type === 'department' ? 1 : undefined,
      },
      children: [],
    };

    const addRecursive = (curr: OrgChartNodeData): OrgChartNodeData => {
      if (curr.id === parentId) {
        return {
          ...curr,
          children: [...(curr.children || []), newNode],
        };
      }
      if (curr.children) {
        return {
          ...curr,
          children: curr.children.map(addRecursive),
        };
      }
      return curr;
    };

    const updated = addRecursive(chartData);
    saveChartData(updated);

    // Uncollapse parent if collapsed
    if (collapsedNodeIds.has(parentId)) {
      setCollapsedNodeIds((prev) => {
        const next = new Set(prev);
        next.delete(parentId);
        return next;
      });
    }

    setSelectedNodeId(newNodeId);
    setIsRightSidebarCollapsed(false);
    setTimeout(() => {
      handleCenterOnNode(newNodeId);
    }, 120);

    setToastMessage(`Added "${nodeValues.name}" to chart`);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Update node notes helper
  const handleSaveNodeNotes = (nodeId: string, notesText: string) => {
    const updateNotesRecursive = (curr: OrgChartNodeData): OrgChartNodeData => {
      if (curr.id === nodeId) {
        return {
          ...curr,
          notes: notesText,
        };
      }
      if (curr.children) {
        return {
          ...curr,
          children: curr.children.map(updateNotesRecursive),
        };
      }
      return curr;
    };

    const updated = updateNotesRecursive(chartData);
    saveChartData(updated);
    setToastMessage('Notes saved successfully');
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Delete node helper
  const handleDeleteNode = (nodeId: string) => {
    if (nodeId === chartData.id) {
      setToastMessage('Cannot delete the root organization node');
      setTimeout(() => setToastMessage(null), 2500);
      return;
    }

    const deleteRecursive = (curr: OrgChartNodeData): OrgChartNodeData => {
      if (curr.children) {
        return {
          ...curr,
          children: curr.children
            .filter((c) => c.id !== nodeId)
            .map(deleteRecursive),
        };
      }
      return curr;
    };

    const updated = deleteRecursive(chartData);
    saveChartData(updated);

    if (selectedNodeId === nodeId) {
      setSelectedNodeId(chartData.id);
    }

    setToastMessage('Node removed');
    setTimeout(() => setToastMessage(null), 2500);
  };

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

  // Flat list search lookup
  const flatSearchList = useMemo(() => {
    const list: OrgChartNodeData[] = [];
    const traverse = (n: OrgChartNodeData) => {
      list.push(n);
      if (n.children) {
        n.children.forEach(traverse);
      }
    };
    traverse(chartData);
    return list;
  }, [chartData]);

  // Node highlight checker (matches search or selection)
  const isNodeHighlighted = useCallback((id: string) => {
    if (!searchQuery) return false;
    const query = searchQuery.toLowerCase();
    const node = flatSearchList.find((n) => n.id === id);
    if (!node) return false;
    return (
      node.name.toLowerCase().includes(query) ||
      (node.role && node.role.toLowerCase().includes(query))
    );
  }, [searchQuery, flatSearchList]);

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
    findPath(chartData, selectedNodeId, path);
    return path;
  }, [selectedNodeId, chartData]);

  // All descendant node IDs of the currently selected node
  const selectedNodeDescendantIds = useMemo(() => {
    if (!selectedNodeId) return new Set<string>();
    const descendantIds = new Set<string>();

    const collectDescendants = (node: OrgChartNodeData) => {
      if (node.children) {
        for (const child of node.children) {
          descendantIds.add(child.id);
          // Recursively collect children if not collapsed
          if (!collapsedNodeIds.has(child.id)) {
            collectDescendants(child);
          }
        }
      }
    };

    // Find selected node in tree data
    const findSelected = (node: OrgChartNodeData): boolean => {
      if (node.id === selectedNodeId) {
        collectDescendants(node);
        return true;
      }
      if (node.children) {
        for (const child of node.children) {
          if (findSelected(child)) return true;
        }
      }
      return false;
    };

    findSelected(chartData);
    return descendantIds;
  }, [selectedNodeId, chartData, collapsedNodeIds]);

  // Check if a node is part of the active selected node's branch path (or its visible children/descendants)
  const isNodeOnBranchPath = useCallback((nodeId: string) => {
    if (!selectedNodeId) return false;
    return structuralPath.some((n) => n.id === nodeId) || selectedNodeDescendantIds.has(nodeId);
  }, [selectedNodeId, structuralPath, selectedNodeDescendantIds]);

  // Check if a link is part of the active selected node's branch path (or links to visible children/descendants)
  const isLinkOnBranchPath = useCallback((targetId: string) => {
    if (!selectedNodeId) return false;
    return structuralPath.some((n) => n.id === targetId) || selectedNodeDescendantIds.has(targetId);
  }, [selectedNodeId, structuralPath, selectedNodeDescendantIds]);

  // Dynamic background styling helpers for the canvas and app
  const getSvgBackgroundClass = () => {
    switch (backgroundOption) {
      case 'white':
        return 'bg-white transition-colors duration-300';
      case 'light':
        return 'bg-[#fcfaf7] transition-colors duration-300';
      case 'dark':
        return 'bg-slate-900 transition-colors duration-300';
      case 'black':
        return 'bg-black transition-colors duration-300';
      default:
        return 'bg-[#fcfaf7] transition-colors duration-300';
    }
  };

  const getGridColor = () => {
    switch (backgroundOption) {
      case 'white':
        return '#cbd5e1'; // soft slate-300
      case 'light':
        return '#e2dbc8'; // soft pastel beige grid line
      case 'dark':
        return '#6366f1'; // indigo grid
      case 'black':
        return '#334155'; // subtle slate-700
      default:
        return '#e2dbc8';
    }
  };

  const getGridOpacityClass = () => {
    switch (backgroundOption) {
      case 'white':
        return 'opacity-20';
      case 'light':
        return 'opacity-30';
      case 'dark':
        return 'opacity-30';
      case 'black':
        return 'opacity-40';
      default:
        return 'opacity-30';
    }
  };

  const getOuterContainerClass = () => {
    switch (backgroundOption) {
      case 'white':
        return 'bg-white transition-colors duration-300';
      case 'light':
        return 'bg-[#fcfaf7] transition-colors duration-300';
      case 'dark':
        return 'bg-slate-900 transition-colors duration-300';
      case 'black':
        return 'bg-black transition-colors duration-300';
      default:
        return 'bg-[#fcfaf7] transition-colors duration-300';
    }
  };

  const getSidebarClass = () => {
    switch (backgroundOption) {
      case 'white':
        return 'bg-white border-slate-200 text-slate-900 transition-colors duration-300';
      case 'light':
        return 'bg-[#fbf8f3] border-[#e8e2d8] text-stone-900 transition-colors duration-300';
      case 'dark':
        return 'bg-slate-900 border-slate-800 text-slate-100 transition-colors duration-300';
      case 'black':
        return 'bg-black border-zinc-800 text-zinc-100 transition-colors duration-300';
      default:
        return 'bg-[#fbf8f3] border-[#e8e2d8] text-stone-900 transition-colors duration-300';
    }
  };

  const getLinkColor = (targetId: string, isAssistant: boolean) => {
    const isHighlighted = isNodeHighlighted(targetId) || selectedNodeId === targetId || isLinkOnBranchPath(targetId);
    if (backgroundOption === 'white') {
      return isHighlighted ? '#4f46e5' : '#cbd5e1';
    }
    if (backgroundOption === 'light') {
      return isHighlighted ? '#4f46e5' : '#d6cebd';
    }
    if (backgroundOption === 'dark') {
      return isHighlighted ? '#818cf8' : '#334155';
    }
    if (backgroundOption === 'black') {
      return isHighlighted ? '#818cf8' : '#27272a';
    }
    // Default / Light
    return isHighlighted ? '#4f46e5' : '#d6cebd';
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

  // Sync node height & width based on shape selections and showPositionEmail toggle
  useEffect(() => {
    let w = 240;
    let h = showPositionEmail ? 120 : 80;
    if (config.nodeShape === 'capsule') {
      w = 230;
      h = showPositionEmail ? 85 : 58;
    } else if (config.nodeShape === 'circle') {
      w = 140;
      h = showPositionEmail ? 140 : 130;
    } else if (config.nodeShape === 'minimal') {
      w = 200;
      h = showPositionEmail ? 80 : 58;
    }
    setConfig((prev) => ({ ...prev, nodeWidth: w, nodeHeight: h }));
  }, [config.nodeShape, showPositionEmail]);

  // Handle expand/collapse toggle
  const handleToggleCollapse = (id: string) => {
    setSelectedNodeId(id);
    setIsRightSidebarCollapsed(false);
    lastToggledNodeIdRef.current = id;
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

    findPath(chartData, nodeId, path);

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
        let totalHeight = currentH + 8;
        children.forEach((child) => {
          totalHeight += getSubtreeHeight(child, true) + 8;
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
    const root = hierarchy<OrgChartNodeData>(chartData, (d) => {
      if (collapsedNodeIds.has(d.id)) {
        return null;
      }
      if (d.children) {
        return d.children.filter((child) => !child.isAssistant && d.childrenLayout !== 'vertical');
      }
      return null;
    });

    // Determine horizontal spacing and node heights (root node is same width as other nodes)
    const rootNodeH = showPositionEmail ? config.nodeHeight + 25 : config.nodeHeight;
    const rootNodeW = config.nodeWidth;

    const dx = config.layout === 'vertical'
      ? config.nodeWidth + config.horizontalSpacing
      : rootNodeH + config.horizontalSpacing;
    const dy = config.layout === 'vertical'
      ? rootNodeH + config.verticalSpacing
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

      const isOrgNode = node.type === 'org';
      const currentW = isVerticalChild ? config.nodeWidth * 0.85 : config.nodeWidth;
      const currentH = isVerticalChild ? config.nodeHeight * 0.85 : (isOrgNode ? rootNodeH : config.nodeHeight);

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
          sourceWidth: currentW,
          sourceHeight: currentH,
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
          const parentH = currentH;
          const parentW = currentW;

          if (config.layout === 'vertical') {
            currentOffset = ly + parentH + 8;
          } else {
            currentOffset = lx + parentW + 8;
          }

          regularChildren.forEach((child) => {
            traverseAndLayout(child, { x: lx, y: ly }, true, currentOffset);
            
            if (config.layout === 'vertical') {
              const subtreeH = getSubtreeHeight(child, true);
              currentOffset += subtreeH + 8;
            } else {
              const subtreeW = getSubtreeWidth(child, true);
              currentOffset += subtreeW + 8;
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
              sourceWidth: currentW,
              sourceHeight: currentH,
              targetX: customCoords.get(child.id)!.x,
              targetY: customCoords.get(child.id)!.y,
              targetWidth: child.type === 'org' ? rootNodeW : config.nodeWidth,
              targetHeight: child.type === 'org' ? rootNodeH : config.nodeHeight,
              isAssistantLink: false,
            });
          });
        }
      }
    };

    // Run custom traversal layout builder
    traverseAndLayout(chartData);

    return {
      layoutNodes: formattedNodes,
      layoutLinks: formattedLinks,
      minBoundX: minX === Infinity ? 0 : minX,
      maxBoundX: maxX === -Infinity ? 800 : maxX,
      minBoundY: minY === Infinity ? 0 : minY,
      maxBoundY: maxY === -Infinity ? 600 : maxY,
    };
  }, [chartData, collapsedNodeIds, config.layout, config.nodeShape, config.nodeWidth, config.nodeHeight, config.verticalSpacing, config.horizontalSpacing, showPositionEmail]);

  // Center/Fit algorithm: precisely positions and scales the entire visible tree in view
  const handleFitToScreen = useCallback(() => {
    const chartWidth = maxBoundX - minBoundX;
    const chartHeight = maxBoundY - minBoundY;

    if (chartWidth <= 0 || chartHeight <= 0) return;

    const containerW = dimensions.width || 800;
    const containerH = dimensions.height || 600;

    const isMobile = containerW < 640;
    const paddingTop = isMobile ? 65 : 75; // Top clearance below floating search/toolbar
    const paddingBottom = isMobile ? 30 : 45; // Clearance above bottom bar
    const paddingHorizontal = isMobile ? 12 : 40;

    const availW = Math.max(100, containerW - paddingHorizontal * 2);
    const availH = Math.max(100, containerH - paddingTop - paddingBottom);

    const scaleX = availW / chartWidth;
    const scaleY = availH / chartHeight;
    const fitScale = Math.min(scaleX, scaleY);
    // Allow min scale to go down to 0.02 so large expanded trees fit on small mobile screens
    const nextScale = Math.max(0.02, Math.min(1.0, fitScale));

    const chartCenterX = (minBoundX + maxBoundX) / 2;
    const targetContainerX = containerW / 2;
    const nextTranslateX = targetContainerX - chartCenterX * nextScale;

    // Vertical alignment calculation
    const scaledChartH = chartHeight * nextScale;
    let nextTranslateY: number;

    if (scaledChartH <= availH) {
      // Entire chart fits within the visible height - center it perfectly between top toolbar & bottom bar
      const targetContainerY = paddingTop + availH / 2;
      const chartCenterY = (minBoundY + maxBoundY) / 2;
      nextTranslateY = targetContainerY - chartCenterY * nextScale;
    } else {
      // Chart is taller than screen - align top of root node comfortably below top toolbar
      nextTranslateY = paddingTop - minBoundY * nextScale;
    }

    setZoomState({
      translateX: nextTranslateX,
      translateY: nextTranslateY,
      scale: nextScale,
    });
  }, [minBoundX, maxBoundX, minBoundY, maxBoundY, dimensions.width, dimensions.height]);

  // Helper to calculate max levels expanded in a tree
  const getExpandedLevels = (node: OrgChartNodeData, collapsedSet: Set<string>): number => {
    if (collapsedSet.has(node.id) || !node.children || node.children.length === 0) {
      return 1;
    }
    let maxChildDepth = 0;
    for (const child of node.children) {
      const depth = getExpandedLevels(child, collapsedSet);
      if (depth > maxChildDepth) maxChildDepth = depth;
    }
    return 1 + maxChildDepth;
  };

  // Center and scale a given array of nodes so they fit and align in the center of the viewport
  const fitNodesToScreen = useCallback((nodesToFit: any[]) => {
    if (!nodesToFit || nodesToFit.length === 0) {
      handleFitToScreen();
      return;
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    nodesToFit.forEach((node) => {
      const isOrgNode = node.nodeData?.type === 'org';
      const nodeW = node.isVerticalChild ? config.nodeWidth * 0.85 : config.nodeWidth;
      const nodeH = node.isVerticalChild ? config.nodeHeight * 0.85 : (isOrgNode ? (showPositionEmail ? config.nodeHeight + 25 : config.nodeHeight) : config.nodeHeight);
      if (node.x < minX) minX = node.x;
      if (node.x + nodeW > maxX) maxX = node.x + nodeW;
      if (node.y < minY) minY = node.y;
      if (node.y + nodeH > maxY) maxY = node.y + nodeH;
    });

    if (minX === Infinity || maxX === -Infinity || minY === Infinity || maxY === -Infinity) {
      handleFitToScreen();
      return;
    }

    const hlWidth = Math.max(config.nodeWidth, maxX - minX);
    const hlHeight = Math.max(config.nodeHeight, maxY - minY);

    const containerW = dimensions.width || 800;
    const containerH = dimensions.height || 600;

    const isMobile = containerW < 640;
    const paddingTop = isMobile ? 65 : 75;
    const paddingBottom = isMobile ? 30 : 45;
    const paddingHorizontal = isMobile ? 12 : 40;

    const availW = Math.max(100, containerW - paddingHorizontal * 2);
    const availH = Math.max(100, containerH - paddingTop - paddingBottom);

    const scaleX = availW / hlWidth;
    const scaleY = availH / hlHeight;
    const fitScale = Math.min(scaleX, scaleY);

    const scale = Math.max(0.02, Math.min(1.0, fitScale));

    const centerX = (minX + maxX) / 2;
    const targetContainerX = containerW / 2;
    const translateX = targetContainerX - centerX * scale;

    const scaledHeight = hlHeight * scale;
    let translateY: number;
    if (scaledHeight <= availH) {
      const targetContainerY = paddingTop + availH / 2;
      const centerY = (minY + maxY) / 2;
      translateY = targetContainerY - centerY * scale;
    } else {
      translateY = paddingTop - minY * scale;
    }

    setZoomState({
      translateX,
      translateY,
      scale,
    });
  }, [dimensions.width, dimensions.height, config.nodeWidth, config.nodeHeight, showPositionEmail, handleFitToScreen]);

  // Helper to collect branch node IDs (ancestors + target node + visible descendants) dynamically
  const getBranchNodeIdsForNode = useCallback((nodeId: string): Set<string> => {
    const ids = new Set<string>();
    if (!nodeId) return ids;

    // 1. Collect ancestors (path from root down to nodeId)
    const path: string[] = [];
    const findPath = (curr: OrgChartNodeData, targetId: string): boolean => {
      path.push(curr.id);
      if (curr.id === targetId) return true;
      if (curr.children) {
        for (const child of curr.children) {
          if (findPath(child, targetId)) return true;
        }
      }
      path.pop();
      return false;
    };
    findPath(chartData, nodeId);
    path.forEach((id) => ids.add(id));

    // 2. Collect visible descendants of nodeId (non-collapsed children)
    const collectDescendants = (curr: OrgChartNodeData) => {
      if (curr.children) {
        for (const child of curr.children) {
          ids.add(child.id);
          if (!collapsedNodeIds.has(child.id)) {
            collectDescendants(child);
          }
        }
      }
    };

    const findAndCollect = (curr: OrgChartNodeData): boolean => {
      if (curr.id === nodeId) {
        collectDescendants(curr);
        return true;
      }
      if (curr.children) {
        for (const child of curr.children) {
          if (findAndCollect(child)) return true;
        }
      }
      return false;
    };
    findAndCollect(chartData);

    return ids;
  }, [chartData, collapsedNodeIds]);

  // Center and scale map of highlighted nodes (or whole map if no nodes highlighted)
  const handleCenterOnNode = useCallback((nodeId: string | null) => {
    if (!nodeId && !searchQuery.trim()) {
      handleFitToScreen();
      return;
    }

    const branchIds = nodeId ? getBranchNodeIdsForNode(nodeId) : new Set<string>();

    // Collect all highlighted layout nodes (nodes on branch path or search results)
    const highlightedNodes = layoutNodes.filter((n) => {
      const isOnBranch = nodeId ? branchIds.has(n.id) : false;
      const isSearchMatch = searchQuery.trim() ? isNodeHighlighted(n.id) : false;
      return isOnBranch || isSearchMatch;
    });

    if (highlightedNodes.length > 0) {
      fitNodesToScreen(highlightedNodes);
    } else {
      const targetNode = nodeId ? layoutNodes.find((n) => n.id === nodeId) : null;
      if (targetNode) {
        fitNodesToScreen([targetNode]);
      } else {
        handleFitToScreen();
      }
    }
  }, [layoutNodes, searchQuery, getBranchNodeIdsForNode, isNodeHighlighted, fitNodesToScreen, handleFitToScreen]);

  // Auto-fit when a node is toggled or when tree/dataset/details change
  const hasInitialFitRunRef = useRef(false);
  useEffect(() => {
    if (!hasInitialFitRunRef.current) {
      hasInitialFitRunRef.current = true;
      handleFitToScreen();
      return;
    }

    if (lastToggledNodeIdRef.current) {
      const targetId = lastToggledNodeIdRef.current;
      lastToggledNodeIdRef.current = null;
      setTimeout(() => {
        handleCenterOnNode(targetId);
      }, 50);
    }
  }, [chartData.id, fitRequested, showPositionEmail, collapsedNodeIds, handleCenterOnNode, handleFitToScreen]);

  // Auto-fit highlighted search results when search query changes
  useEffect(() => {
    if (searchQuery.trim()) {
      const highlighted = layoutNodes.filter((n) => isNodeHighlighted(n.id));
      if (highlighted.length > 0) {
        fitNodesToScreen(highlighted);
      }
    }
  }, [searchQuery, layoutNodes, fitNodesToScreen, isNodeHighlighted]);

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
    const newScale = Math.max(0.02, Math.min(3.5, zoomState.scale * factor));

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
    mouseDownPosRef.current = { x: e.clientX, y: e.clientY };
    setDragStart({ x: e.clientX - zoomState.translateX, y: e.clientY - zoomState.translateY });
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.interactive-control')) return;

    const moveDist = Math.hypot(
      e.clientX - mouseDownPosRef.current.x,
      e.clientY - mouseDownPosRef.current.y
    );
    if (moveDist > 5) return; // Ignore drag panning

    // Deselect any selected node when clicking blank canvas
    setSelectedNodeId(null);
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

  // Touch Panning and Multi-Touch Pinch Zooming for Mobile Safari / iPhone
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleTouchStartNative = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      if (target?.closest('.interactive-control')) return;

      if (e.touches.length === 1) {
        const touch = e.touches[0];
        mouseDownPosRef.current = { x: touch.clientX, y: touch.clientY };
        setIsDragging(true);
        touchStartRef.current = {
          mode: 'pan',
          touch1: { x: touch.clientX, y: touch.clientY },
          scale: zoomStateRef.current.scale,
          translateX: zoomStateRef.current.translateX,
          translateY: zoomStateRef.current.translateY,
        };
      } else if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        setIsDragging(true);
        touchStartRef.current = {
          mode: 'pinch',
          touch1: { x: t1.clientX, y: t1.clientY },
          touch2: { x: t2.clientX, y: t2.clientY },
          dist: Math.max(10, dist),
          scale: zoomStateRef.current.scale,
          translateX: zoomStateRef.current.translateX,
          translateY: zoomStateRef.current.translateY,
        };
      }
    };

    const handleTouchMoveNative = (e: TouchEvent) => {
      if (!touchStartRef.current) return;
      if (e.cancelable) {
        e.preventDefault(); // Crucial for Mobile Safari: stops viewport bounce/scroll from interrupting SVG touch
      }

      if (e.touches.length === 1 && touchStartRef.current.mode === 'pan') {
        const touch = e.touches[0];
        const dx = touch.clientX - touchStartRef.current.touch1.x;
        const dy = touch.clientY - touchStartRef.current.touch1.y;

        setZoomState({
          scale: touchStartRef.current.scale,
          translateX: touchStartRef.current.translateX + dx,
          translateY: touchStartRef.current.translateY + dy,
        });
      } else if (
        e.touches.length === 2 &&
        touchStartRef.current.mode === 'pinch' &&
        touchStartRef.current.dist &&
        svgRef.current
      ) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = svgRef.current.getBoundingClientRect();

        const centerX = (t1.clientX + t2.clientX) / 2 - rect.left;
        const centerY = (t1.clientY + t2.clientY) / 2 - rect.top;

        const scaleFactor = currentDist / touchStartRef.current.dist;
        const targetScale = Math.max(0.02, Math.min(3.5, touchStartRef.current.scale * scaleFactor));

        const dx = centerX - touchStartRef.current.translateX;
        const dy = centerY - touchStartRef.current.translateY;
        const scaleRatio = targetScale / touchStartRef.current.scale;

        const startCenterX = (touchStartRef.current.touch1.x + touchStartRef.current.touch2!.x) / 2 - rect.left;
        const startCenterY = (touchStartRef.current.touch1.y + touchStartRef.current.touch2!.y) / 2 - rect.top;
        const centerShiftX = centerX - startCenterX;
        const centerShiftY = centerY - startCenterY;

        setZoomState({
          scale: targetScale,
          translateX: centerX - dx * scaleRatio + centerShiftX,
          translateY: centerY - dy * scaleRatio + centerShiftY,
        });
      }
    };

    const handleTouchEndNative = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        setIsDragging(false);
        touchStartRef.current = null;
      } else if (e.touches.length === 1) {
        const touch = e.touches[0];
        setIsDragging(true);
        touchStartRef.current = {
          mode: 'pan',
          touch1: { x: touch.clientX, y: touch.clientY },
          scale: zoomStateRef.current.scale,
          translateX: zoomStateRef.current.translateX,
          translateY: zoomStateRef.current.translateY,
        };
      }
    };

    svg.addEventListener('touchstart', handleTouchStartNative, { passive: false });
    svg.addEventListener('touchmove', handleTouchMoveNative, { passive: false });
    svg.addEventListener('touchend', handleTouchEndNative, { passive: false });
    svg.addEventListener('touchcancel', handleTouchEndNative, { passive: false });

    return () => {
      svg.removeEventListener('touchstart', handleTouchStartNative);
      svg.removeEventListener('touchmove', handleTouchMoveNative);
      svg.removeEventListener('touchend', handleTouchEndNative);
      svg.removeEventListener('touchcancel', handleTouchEndNative);
    };
  }, []);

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

  const hasActiveSelection = !!(
    selectedNodeId &&
    selectedNodeId !== chartData.id &&
    selectedNodeId !== data.id &&
    selectedNodeId !== 'org-root'
  );

  // Expand / Collapse All Utilities
  const handleExpandAll = () => {
    setCollapsedNodeIds(new Set());
    setSelectedNodeId(null);
    setFitRequested((prev) => prev + 1);
  };

  const handleCollapseAll = () => {
    const allIds = new Set<string>();
    const traverse = (n: OrgChartNodeData) => {
      if (n.children && n.children.length > 0) {
        allIds.add(n.id);
        n.children.forEach(traverse);
      }
    };
    traverse(chartData);
    setCollapsedNodeIds(allIds);
    setSelectedNodeId(null);
    setFitRequested((prev) => prev + 1);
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
    setZoomState((prev) => ({ ...prev, scale: Math.min(3.5, prev.scale * 1.2) }));
  };

  const handleZoomOut = () => {
    setZoomState((prev) => ({ ...prev, scale: Math.max(0.02, prev.scale / 1.2) }));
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
    if (!containerRef.current) return;

    setIsExportingPNG(true);

    try {
      // Determine canvas background color matching current canvas setting
      let canvasBg = '#f8fafc';
      const isDark = document.documentElement.classList.contains('dark');
      if (backgroundOption === 'white') {
        canvasBg = '#ffffff';
      } else if (backgroundOption === 'dark') {
        canvasBg = '#0f172a';
      } else if (backgroundOption === 'black') {
        canvasBg = '#000000';
      } else {
        canvasBg = isDark ? '#020617' : '#f8fafc';
      }

      let pngUrl = '';
      try {
        pngUrl = await toPng(containerRef.current, {
          pixelRatio: 2,
          backgroundColor: canvasBg,
          cacheBust: true,
          filter: (node) => {
            // Ignore interactive controls that should not appear in exported image
            if (node.classList && node.classList.contains('interactive-control')) {
              return false;
            }
            // Exclude background grid pattern from export
            if (node.tagName) {
              const tag = node.tagName.toLowerCase();
              if (tag === 'pattern' || node.id === 'grid') return false;
              if (tag === 'rect' && node.getAttribute('fill')?.includes('grid')) return false;
            }
            return true;
          },
        });
      } catch (domExportError) {
        console.warn('html-to-image export failed, executing SVG rasterization fallback:', domExportError);
        // Fallback: Rasterize the pure SVG element directly onto a 2D canvas
        const svgElement = svgRef.current || document.getElementById('org-chart-svg');
        if (!svgElement) throw domExportError;

        const clone = svgElement.cloneNode(true) as SVGElement;
        clone.querySelectorAll('.interactive-control, rect[fill*="grid"], pattern#grid').forEach((el) => el.remove());

        const bbox = svgElement.getBoundingClientRect();
        const width = bbox.width || 1200;
        const height = bbox.height || 800;

        clone.setAttribute('width', `${width}`);
        clone.setAttribute('height', `${height}`);

        const serialized = new XMLSerializer().serializeToString(clone);
        const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
        const blobUrl = URL.createObjectURL(svgBlob);

        pngUrl = await new Promise<string>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = width * 2;
            canvas.height = height * 2;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              URL.revokeObjectURL(blobUrl);
              return reject(new Error('Canvas context unavailable'));
            }
            ctx.fillStyle = canvasBg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(blobUrl);
            try {
              resolve(canvas.toDataURL('image/png'));
            } catch (err) {
              reject(err);
            }
          };
          img.onerror = (err) => {
            URL.revokeObjectURL(blobUrl);
            reject(err);
          };
          img.src = blobUrl;
        });
      }

      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `novasphere-org-chart-${config.layout}-${config.nodeShape}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('PNG export failed:', error);
      setToastMessage('Export failed. Please try again.');
      setTimeout(() => setToastMessage(null), 2500);
    } finally {
      setIsExportingPNG(false);
    }
  };

  return (
    <div className={`w-full h-full flex flex-col lg:flex-row overflow-hidden relative ${getOuterContainerClass()}`} id="org-chart-main">
      
      {/* Main Interaction Screen */}
      <div className="flex-1 flex flex-col relative h-full overflow-hidden select-none" ref={containerRef}>
        
        {/* Navigation / Floating Controls Over Canvas */}
        {(() => {
          const floatingPanelBg = isDarkCanvas
            ? 'bg-slate-900/90 border-slate-800 text-slate-200 shadow-md backdrop-blur-sm'
            : 'bg-white/95 border-slate-200/90 text-slate-800 shadow-sm backdrop-blur-sm';
          const floatingBtnHover = isDarkCanvas
            ? 'hover:bg-slate-800 text-slate-200'
            : 'hover:bg-slate-100 text-slate-700';
          const floatingDivider = isDarkCanvas ? 'bg-slate-800' : 'bg-slate-200';

          return (
            <>
              <div className="absolute top-4 left-4 right-4 z-10 flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between interactive-control">
                
                {/* Search Field & Mobile Menu Button Container */}
                <div className="flex items-center gap-2 w-full xl:w-auto">
                  <div className="relative flex-1 xl:w-80">
                    <div className={`relative flex items-center ${
                      isDarkCanvas ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
                    } border rounded-xl shadow-sm px-3.5 py-2`}>
                      <Search className="w-4 h-4 text-slate-400 mr-2 flex-shrink-0" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search name, title, or skills..."
                        className={`w-full text-sm outline-none bg-transparent ${
                          isDarkCanvas ? 'text-slate-100 placeholder-slate-500' : 'text-slate-800 placeholder-slate-400'
                        }`}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className={`p-1 ${isDarkCanvas ? 'hover:bg-slate-800' : 'hover:bg-slate-100'} rounded-full`}
                        >
                          <X className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      )}
                    </div>

                    {/* Dropdown Results */}
                    {searchFocused && searchQuery && filteredResults.length > 0 && (
                      <div className={`absolute top-full left-0 right-0 mt-1 ${
                        isDarkCanvas ? 'bg-slate-900 border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'
                      } border rounded-xl shadow-lg max-h-60 overflow-y-auto z-20 divide-y`}>
                        {filteredResults.map((res) => (
                          <button
                            key={res.id}
                            onMouseDown={() => handleSelectSearchResult(res)}
                            className={`w-full text-left px-4 py-2.5 ${
                              isDarkCanvas ? 'hover:bg-slate-800/80 text-slate-100' : 'hover:bg-slate-50 text-slate-800'
                            } transition-colors flex items-center justify-between gap-2`}
                          >
                            <div className="min-w-0">
                              <p className={`text-sm font-semibold truncate ${isDarkCanvas ? 'text-slate-100' : 'text-slate-800'}`}>
                                {res.name}
                              </p>
                              <p className={`text-xs truncate ${isDarkCanvas ? 'text-slate-400' : 'text-slate-500'}`}>
                                {res.role || (res.type === 'department' ? 'Department' : 'Organization Root')}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}

                    {searchFocused && searchQuery && filteredResults.length === 0 && (
                      <div className={`absolute top-full left-0 right-0 mt-1 ${
                        isDarkCanvas ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                      } border rounded-xl shadow-lg p-4 text-center text-sm text-slate-400 z-20`}>
                        No matching team members found
                      </div>
                    )}
                  </div>

                  {/* Mobile / Tablet Menu Button (Visible below XL screens) */}
                  <button
                    onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                    className={`xl:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border shadow-xs transition-colors cursor-pointer flex-shrink-0 ${
                      isMobileMenuOpen
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : isDarkCanvas
                          ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                    }`}
                    title="Toggle Chart Controls Menu"
                  >
                    <Menu className="w-4 h-4" />
                    <span>Actions</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isMobileMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {/* B. All Action & Export Controls - Desktop View (xl:flex) */}
                <div className={`hidden xl:flex flex-wrap items-center gap-2 self-end xl:self-auto ${floatingPanelBg} p-1 border rounded-xl shadow-sm`}>
                  <button
                    onClick={() => setShowPositionEmail((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      showPositionEmail
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : floatingBtnHover
                    }`}
                    title="Toggle position and email display on nodes"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    {showPositionEmail ? 'Hide Details' : 'Show Details'}
                  </button>

                  <button
                    onClick={() => setShowNotesOnChart((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      showNotesOnChart
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : floatingBtnHover
                    }`}
                    title="Toggle note text display on chart nodes"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {showNotesOnChart ? 'Hide Notes' : 'Show Notes'}
                  </button>

                  <button
                    onClick={() => setShowLegendPopover((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      showLegendPopover
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : floatingBtnHover
                    }`}
                    title="View chart style legend (border colors, rings, and line types)"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
                    Legend
                  </button>

                  <div className={`h-4 w-[1px] ${floatingDivider} mx-1`} />

                  <button
                    onClick={handleExpandAll}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${floatingBtnHover}`}
                    title="Expand All Nodes"
                  >
                    Expand All
                  </button>
                  <button
                    onClick={handleCollapseAll}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${floatingBtnHover}`}
                    title="Collapse All Nodes"
                  >
                    Collapse All
                  </button>
                  <button
                    onClick={handleResetDataset}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${floatingBtnHover}`}
                    title="Reset chart back to default dataset (clears custom edits)"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                    Reset
                  </button>

                  <div className={`h-4 w-[1px] ${floatingDivider} mx-1`} />

                  <button
                    onClick={handleExportSVG}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${floatingBtnHover}`}
                    title="Export full resolution layout to vector SVG file"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    Export SVG
                  </button>
                  <button
                    onClick={handleExportPNG}
                    disabled={isExportingPNG}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${floatingBtnHover} disabled:opacity-60 disabled:cursor-not-allowed`}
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

                  <div className={`h-4 w-[1px] ${floatingDivider} mx-1`} />

                  <button
                    onClick={() => {
                      const parentToUse = selectedNodeFull || chartData;
                      setNewNodeForm({
                        name: '',
                        role: '',
                        type: 'person',
                        email: '',
                        location: '',
                        bio: '',
                        departmentColor: '#3b82f6',
                        notes: '',
                      });
                      setAddNodeParent(parentToUse);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors flex items-center gap-1 shadow-xs"
                    title="Add a new node to the chart"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Node
                  </button>
                </div>

                {/* Mobile / Tablet Dropdown Menu Card (xl:hidden) */}
                {isMobileMenuOpen && (
                  <div className={`xl:hidden w-full ${
                    isDarkCanvas ? 'bg-slate-900/95 border-slate-800 text-slate-100' : 'bg-white/95 border-slate-200 text-slate-800'
                  } border rounded-2xl shadow-xl backdrop-blur-md p-3.5 space-y-3 z-30 animate-in fade-in slide-in-from-top-2 duration-200`}>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Chart Actions & Options</span>
                      <button
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        onClick={() => {
                          setShowPositionEmail((prev) => !prev);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          showPositionEmail
                            ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                            : isDarkCanvas
                              ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{showPositionEmail ? 'Hide Details' : 'Show Details'}</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowNotesOnChart((prev) => !prev);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          showNotesOnChart
                            ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                            : isDarkCanvas
                              ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{showNotesOnChart ? 'Hide Notes' : 'Show Notes'}</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowLegendPopover((prev) => !prev);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          showLegendPopover
                            ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                            : isDarkCanvas
                              ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                        <span>Legend</span>
                      </button>

                      <button
                        onClick={() => {
                          handleResetDataset();
                          setIsMobileMenuOpen(false);
                        }}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          isDarkCanvas
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>Reset Dataset</span>
                      </button>

                      <button
                        onClick={() => {
                          handleExpandAll();
                          setIsMobileMenuOpen(false);
                        }}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          isDarkCanvas
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <ChevronsDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>Expand All</span>
                      </button>

                      <button
                        onClick={() => {
                          handleCollapseAll();
                          setIsMobileMenuOpen(false);
                        }}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          isDarkCanvas
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <ChevronsUp className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>Collapse All</span>
                      </button>

                      <button
                        onClick={() => {
                          handleExportSVG();
                          setIsMobileMenuOpen(false);
                        }}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          isDarkCanvas
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Download className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>Export SVG</span>
                      </button>

                      <button
                        onClick={() => {
                          handleExportPNG();
                          setIsMobileMenuOpen(false);
                        }}
                        disabled={isExportingPNG}
                        className={`px-3 py-2 rounded-xl font-medium flex items-center gap-2 border ${
                          isDarkCanvas
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        } disabled:opacity-50`}
                      >
                        <Camera className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                        <span>Export PNG</span>
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        const parentToUse = selectedNodeFull || chartData;
                        setNewNodeForm({
                          name: '',
                          role: '',
                          type: 'person',
                          email: '',
                          location: '',
                          bio: '',
                          departmentColor: '#3b82f6',
                          notes: '',
                        });
                        setAddNodeParent(parentToUse);
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Node to Chart</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Legend Popover Overlay */}
              {showLegendPopover && (
                <div className={`absolute top-20 right-4 z-30 w-80 p-4 rounded-xl border shadow-xl ${
                  isDarkCanvas ? 'bg-slate-900/95 border-slate-800 text-slate-100' : 'bg-white/95 border-slate-200 text-slate-800'
                } backdrop-blur-md animate-in fade-in duration-200`}>
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <HelpCircle className="w-4 h-4 text-indigo-500" />
                      <span>Chart Style & Border Legend</span>
                    </div>
                    <button
                      onClick={() => setShowLegendPopover(false)}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-slate-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <p className="font-semibold mb-1 text-[11px] uppercase tracking-wider text-slate-400">Node Border & Accent Colors</p>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex-shrink-0" style={{ borderLeft: '4px solid #3b82f6' }} />
                          <span><strong className="font-semibold">Left Color Bar:</strong> Department or branch color theme</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded border-2 border-indigo-500 bg-indigo-50/20 ring-2 ring-indigo-500 flex-shrink-0" />
                          <span><strong className="font-semibold">Indigo Ring:</strong> Currently selected node</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded border-2 border-pink-500 bg-pink-50/20 ring-2 ring-pink-500 flex-shrink-0" />
                          <span><strong className="font-semibold">Pink Ring:</strong> Search result or active branch highlight</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                      <p className="font-semibold mb-1 text-[11px] uppercase tracking-wider text-slate-400">Avatars & Icons</p>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[8px] font-bold flex items-center justify-center flex-shrink-0">JS</div>
                          <span><strong className="font-semibold">Initials Avatar:</strong> Person profile without photo</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-indigo-600 text-white flex items-center justify-center flex-shrink-0">
                            <Building2 className="w-2.5 h-2.5" />
                          </div>
                          <span><strong className="font-semibold">Building/Layers Icon:</strong> Organization or Department node</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                      <p className="font-semibold mb-1 text-[11px] uppercase tracking-wider text-slate-400">Connection Lines</p>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-[2px] bg-slate-400 dark:bg-slate-600 flex-shrink-0" />
                          <span><strong className="font-semibold">Solid Line:</strong> Direct reporting hierarchy</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-[0px] border-t-2 border-dashed border-amber-500 flex-shrink-0" />
                          <span><strong className="font-semibold">Dashed Line:</strong> Staff Assistant / Advisory node</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* C. Floating Zoom & Instruction Panel (Bottom Left) */}
              <div className={`absolute bottom-4 left-4 z-10 flex items-center gap-2 ${floatingPanelBg} p-1.5 border rounded-xl shadow-sm interactive-control`}>
                <button
                  onClick={handleZoomIn}
                  className={`p-1.5 rounded-lg transition-colors ${floatingBtnHover}`}
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={handleZoomOut}
                  className={`p-1.5 rounded-lg transition-colors ${floatingBtnHover}`}
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={handleFitToScreen}
                  className={`p-1.5 rounded-lg transition-colors ${floatingBtnHover}`}
                  title="Fit to Screen"
                >
                  <Maximize className="w-4 h-4" />
                </button>
                <div className={`h-4 w-[1px] ${floatingDivider} mx-1`} />
                <span className={`text-xs font-mono font-medium px-1.5 select-none ${isDarkCanvas ? 'text-slate-300' : 'text-slate-600'}`}>
                  {Math.round(zoomState.scale * 100)}%
                </span>
                <div className={`h-4 w-[1px] ${floatingDivider} mx-1`} />
                <div className={`text-[11px] font-medium flex items-center gap-1.5 px-2 select-none ${isDarkCanvas ? 'text-slate-300' : 'text-slate-700'}`}>
                  <Info className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                  <span>Drag to pan • Scroll to zoom</span>
                </div>
              </div>
            </>
          );
        })()}

        {/* -------------------- SVG CANVAS -------------------- */}
        <svg
          ref={svgRef}
          id="org-chart-svg"
          style={{ touchAction: 'none' }}
          className={`w-full h-full cursor-grab active:cursor-grabbing outline-none transition-colors duration-300 ${getSvgBackgroundClass()}`}
          onClick={handleCanvasClick}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Subtle Background Grid (Sleek Radial Dot Pattern) */}
          <defs>
            <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1" fill={getGridColor()} className={getGridOpacityClass()} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Interactive Panned and Zoomed View Group */}
          <g
            id="chart-viewport-group"
            transform={`translate(${zoomState.translateX}, ${zoomState.translateY}) scale(${zoomState.scale})`}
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
                    sourceWidth={link.sourceWidth}
                    sourceHeight={link.sourceHeight}
                    targetWidth={link.targetWidth}
                    targetHeight={link.targetHeight}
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
                  height={node.isVerticalChild ? config.nodeHeight * 0.85 : (node.nodeData.type === 'org' ? (showPositionEmail ? config.nodeHeight + 25 : config.nodeHeight) : config.nodeHeight)}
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
                    setTimeout(() => {
                      handleCenterOnNode(n.id);
                    }, 80);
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
                  showPositionEmail={showPositionEmail}
                  showNotesOnChart={showNotesOnChart}
                />
              ))}
            </g>
          </g>
        </svg>
      </div>

      {/* 3. Collapsible Right Sidebar: Node Information (Shown ONLY when a node is selected) */}
      {!isRightSidebarCollapsed && selectedNodeFull && (
        <div className={`w-full lg:w-[380px] border-t lg:border-t-0 lg:border-l flex flex-col h-auto lg:h-full overflow-y-auto flex-shrink-0 shadow-2xl z-10 no-scrollbar ${getSidebarClass()}`}>
          
          {/* Header with collapse button */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (selectedNodeFull) {
                    downloadNodeProfilePDF(
                      selectedNodeFull,
                      selectedNodeManager?.name,
                      selectedNodeReports
                    );
                  }
                }}
                disabled={!selectedNodeFull}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm ${
                  backgroundOption === 'dark' || backgroundOption === 'black'
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
                title="Save Profile as PDF"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Save Profile as PDF</span>
              </button>
            </div>
            <button
              onClick={() => {
                setIsRightSidebarCollapsed(true);
                setSelectedNodeId(null);
              }}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              title="Close Details Panel"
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
                    {/* Avatar / Logo */}
                    {selectedNodeFull.avatar ? (
                      <img
                        src={selectedNodeFull.avatar}
                        alt={selectedNodeFull.name}
                        className={`w-16 h-16 rounded-2xl ${
                          selectedNodeFull.type === 'person' ? 'object-cover' : 'object-contain bg-white p-1'
                        } shadow-md border-2 border-slate-200 dark:border-slate-700 flex-shrink-0`}
                      />
                    ) : selectedNodeFull.type === 'person' ? (
                      <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-400 text-xl border border-slate-200 flex-shrink-0">
                        {selectedNodeFull.name[0]}
                      </div>
                    ) : (
                      <div
                        className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-md border border-slate-100 flex-shrink-0"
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
                      <h2 className={`text-lg font-bold leading-tight ${backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-100' : 'text-slate-900'}`}>
                        {selectedNodeFull.name}
                      </h2>
                      <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-1 flex items-center gap-1">
                        {selectedNodeFull.type === 'person' ? (
                          <>
                            <Briefcase className="w-3.5 h-3.5" />
                            {selectedNodeFull.role || 'Team Member'}
                          </>
                        ) : selectedNodeFull.role ? (
                          selectedNodeFull.role
                        ) : selectedNodeFull.type === 'department' ? (
                          'Department Unit'
                        ) : (
                          'Organization'
                        )}
                      </p>
                      {selectedNodeFull.details?.location && (
                        <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5" />
                          {selectedNodeFull.details.location}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quick Action Bar for selected node */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setNewNodeForm({
                          name: '',
                          role: '',
                          type: 'person',
                          email: '',
                          location: '',
                          bio: '',
                          departmentColor: '#3b82f6',
                          notes: '',
                        });
                        setAddNodeParent(selectedNodeFull);
                      }}
                      className={`flex-1 py-1.5 px-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        backgroundOption === 'dark' || backgroundOption === 'black'
                          ? 'bg-indigo-950/50 hover:bg-indigo-900/70 text-indigo-300 border-indigo-900/60'
                          : 'bg-indigo-50 hover:bg-indigo-100/80 text-indigo-700 border-indigo-200'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Direct Report
                    </button>

                    {selectedNodeFull.id !== chartData.id && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete "${selectedNodeFull.name}"?`)) {
                            handleDeleteNode(selectedNodeFull.id);
                          }
                        }}
                        className={`py-1.5 px-2.5 border rounded-xl text-xs font-bold flex items-center gap-1 transition-colors ${
                          backgroundOption === 'dark' || backgroundOption === 'black'
                            ? 'bg-rose-950/30 hover:bg-rose-900/50 text-rose-300 border-rose-900/50'
                            : 'bg-rose-50 hover:bg-rose-100/80 text-rose-700 border-rose-200'
                        }`}
                        title="Delete this node and remove from chart"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </div>

                  {/* Notes & Annotations Card */}
                  <div className={`space-y-2 p-3.5 rounded-xl border ${
                    backgroundOption === 'dark' || backgroundOption === 'black'
                      ? 'bg-amber-950/20 border-amber-900/40'
                      : 'bg-amber-50/90 border-amber-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <h4 className={`text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 ${
                        backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-amber-400' : 'text-amber-900'
                      }`}>
                        <FileText className="w-3.5 h-3.5 text-amber-500" />
                        Notes & Annotations
                      </h4>
                      {!isEditingNotes && (
                        <button
                          onClick={() => {
                            setNotesInput(selectedNodeFull.notes || '');
                            setIsEditingNotes(true);
                          }}
                          className={`text-[10px] font-bold hover:underline flex items-center gap-1 ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-amber-400' : 'text-amber-800'
                          }`}
                        >
                          <Edit3 className="w-3 h-3" />
                          {selectedNodeFull.notes ? 'Edit Note' : 'Add Note'}
                        </button>
                      )}
                    </div>

                    {isEditingNotes ? (
                      <div className="space-y-2 pt-1">
                        <textarea
                          rows={3}
                          value={notesInput}
                          onChange={(e) => setNotesInput(e.target.value)}
                          placeholder="Add personal notes, meeting summaries, or annotations..."
                          className={`w-full text-xs p-2.5 rounded-lg border ${
                            backgroundOption === 'dark' || backgroundOption === 'black'
                              ? 'bg-slate-900 text-slate-100 border-amber-900/60'
                              : 'bg-white text-slate-900 border-amber-200'
                          } focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none`}
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setIsEditingNotes(false)}
                            className={`px-2.5 py-1 text-[11px] font-semibold ${
                              backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => {
                              handleSaveNodeNotes(selectedNodeFull.id, notesInput);
                              setIsEditingNotes(false);
                            }}
                            className="px-3 py-1 text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-xs flex items-center gap-1"
                          >
                            <Save className="w-3 h-3" />
                            Save Note
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className={`text-xs ${backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-300' : 'text-slate-800'} leading-relaxed font-normal italic`}>
                        {selectedNodeFull.notes ? (
                          selectedNodeFull.notes
                        ) : (
                          <span className={backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400 not-italic' : 'text-slate-500 not-italic'}>
                            No notes attached to this node yet. Click &quot;Add Note&quot; to attach notes.
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  {/* Biography / Description Section */}
                  {selectedNodeFull.details?.bio && (
                    <div className={`p-3.5 rounded-xl border ${
                      backgroundOption === 'dark' || backgroundOption === 'black'
                        ? 'bg-slate-800/40 border-slate-800'
                        : 'bg-slate-100/80 border-slate-200'
                    }`}>
                      <h4 className={`text-xs font-bold uppercase tracking-widest mb-1.5 flex items-center gap-1.5 ${
                        backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-600'
                      }`}>
                        <Info className="w-3.5 h-3.5 text-indigo-500" />
                        Biography
                      </h4>
                      <p className={`text-xs leading-relaxed font-normal ${
                        backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-300' : 'text-slate-800'
                      }`}>
                        {selectedNodeFull.details.bio}
                      </p>
                    </div>
                  )}

                  {/* Level specific stats badges */}
                  {selectedNodeFull.details && (selectedNodeFull.details.budget || selectedNodeFull.details.employeeCount) && (
                    <div className="grid grid-cols-2 gap-3.5">
                      {selectedNodeFull.details.employeeCount && (
                        <div className={`p-3 rounded-xl border ${
                          backgroundOption === 'dark' || backgroundOption === 'black'
                            ? 'bg-slate-800/40 border-slate-800'
                            : 'bg-slate-100/80 border-slate-200'
                        }`}>
                          <p className={`text-[10px] font-bold uppercase tracking-wider ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-600'
                          }`}>Reports Count</p>
                          <p className={`text-base font-bold mt-1 ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-100' : 'text-slate-900'
                          }`}>
                            {selectedNodeFull.details.employeeCount} Members
                          </p>
                        </div>
                      )}
                      {selectedNodeFull.details.budget && (
                        <div className={`p-3 rounded-xl border ${
                          backgroundOption === 'dark' || backgroundOption === 'black'
                            ? 'bg-slate-800/40 border-slate-800'
                            : 'bg-slate-100/80 border-slate-200'
                        }`}>
                          <p className={`text-[10px] font-bold uppercase tracking-wider ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-600'
                          }`}>Allocated Budget</p>
                          <p className={`text-base font-bold mt-1 ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-100' : 'text-slate-900'
                          }`}>
                            {selectedNodeFull.details.budget}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Skills/Competencies Tag Cloud */}
                  {selectedNodeFull.details?.skills && selectedNodeFull.details.skills.length > 0 && (
                    <div className="space-y-2">
                      <h4 className={`text-xs font-bold uppercase tracking-widest ${
                        backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-600'
                      }`}>
                        Primary Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedNodeFull.details.skills.map((skill) => (
                          <span
                            key={skill}
                            className={`text-xs px-2.5 py-1 rounded-lg font-medium border ${
                              backgroundOption === 'dark' || backgroundOption === 'black'
                                ? 'bg-indigo-950/40 text-indigo-400 border-indigo-900/60'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reporting / Hierarchy Map Links */}
                  <div className={`space-y-3 pt-3 border-t ${
                    backgroundOption === 'dark' || backgroundOption === 'black' ? 'border-slate-800' : 'border-slate-200'
                  }`}>
                    <h4 className={`text-xs font-bold uppercase tracking-widest ${
                      backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      Reporting Relationships
                    </h4>

                    <div className="space-y-2">
                      {/* Manager connection */}
                      {selectedNodeManager && (
                        <div className={`flex items-center justify-between p-2.5 rounded-xl border border-dashed transition-colors ${
                          backgroundOption === 'dark' || backgroundOption === 'black'
                            ? 'border-slate-800 hover:border-indigo-400 bg-slate-900/40'
                            : 'border-slate-300 hover:border-indigo-500 bg-slate-50'
                        }`}>
                          <div className="min-w-0">
                            <span className={`text-[10px] font-bold uppercase block leading-none ${
                              backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-500'
                            }`}>Supervised By</span>
                            <span className={`text-xs font-semibold truncate block mt-1 ${
                              backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-300' : 'text-slate-900'
                            }`}>{selectedNodeManager.name}</span>
                          </div>
                          <button
                            onClick={() => handleSelectSearchResult(selectedNodeManager)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-0.5 flex-shrink-0 ${
                              backgroundOption === 'dark' || backgroundOption === 'black'
                                ? 'text-indigo-400 bg-indigo-950/40'
                                : 'text-indigo-700 bg-indigo-100/80 hover:bg-indigo-200'
                            }`}
                          >
                            Go To
                          </button>
                        </div>
                      )}

                      {/* Direct reports/children connection list - NO SCROLL CONTAINER */}
                      {selectedNodeReports.length > 0 && (
                        <div className="space-y-1.5">
                          <span className={`text-[10px] font-bold uppercase block leading-none pb-1 ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-600'
                          }`}>Direct Reports ({selectedNodeReports.length})</span>
                          <div className="space-y-1">
                            {selectedNodeReports.map((report) => (
                              <div
                                key={report.id}
                                className={`flex items-center justify-between p-2 rounded-lg transition-colors ${
                                  backgroundOption === 'dark' || backgroundOption === 'black'
                                    ? 'bg-slate-800/30 hover:bg-slate-800/60'
                                    : 'bg-slate-100 hover:bg-slate-200/80'
                                }`}
                              >
                                <span className={`text-xs font-medium truncate pr-2 ${
                                  backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-200' : 'text-slate-900'
                                }`}>{report.name}</span>
                                <button
                                  onClick={() => handleSelectSearchResult(report)}
                                  className={`text-[10px] font-bold flex-shrink-0 ${
                                    backgroundOption === 'dark' || backgroundOption === 'black'
                                      ? 'text-indigo-400 hover:text-indigo-300'
                                      : 'text-indigo-600 hover:text-indigo-800'
                                  }`}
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
                    <div className={`pt-4 border-t space-y-2 ${
                      backgroundOption === 'dark' || backgroundOption === 'black' ? 'border-slate-800' : 'border-slate-200'
                    }`}>
                      <h4 className={`text-xs font-bold uppercase tracking-widest ${
                        backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-600'
                      }`}>
                        Quick Contact
                      </h4>
                      <div className="space-y-1.5">
                        <a
                          href={`mailto:${selectedNodeFull.details.email}`}
                          className={`flex items-center gap-2 text-xs transition-colors ${
                            backgroundOption === 'dark' || backgroundOption === 'black'
                              ? 'text-slate-300 hover:text-indigo-400'
                              : 'text-slate-800 hover:text-indigo-600'
                          }`}
                        >
                          <Mail className={`w-3.5 h-3.5 ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-500'
                          }`} />
                          {selectedNodeFull.details.email}
                        </a>
                        {selectedNodeFull.details.phone && (
                          <p className={`flex items-center gap-2 text-xs ${
                            backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-300' : 'text-slate-800'
                          }`}>
                            <Phone className={`w-3.5 h-3.5 ${
                              backgroundOption === 'dark' || backgroundOption === 'black' ? 'text-slate-400' : 'text-slate-500'
                            }`} />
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
            {/* Inspect Details */}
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

            {/* Add Sub-node */}
            <button
              onClick={() => {
                const targetNode = contextMenu.node;
                setNewNodeForm({
                  name: '',
                  role: '',
                  type: 'person',
                  email: '',
                  location: '',
                  bio: '',
                  departmentColor: '#3b82f6',
                  notes: '',
                });
                setAddNodeParent(targetNode);
                setContextMenu(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-2 transition-colors text-left"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-500" />
              <span>Add Sub-node / Direct Report</span>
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

            {/* Delete Node (if not root) */}
            {contextMenu.node.id !== chartData.id && (
              <>
                <div className="h-[1px] bg-slate-100 dark:bg-slate-900 my-1" />
                <button
                  onClick={() => {
                    const targetNode = contextMenu.node;
                    setContextMenu(null);
                    if (window.confirm(`Are you sure you want to delete "${targetNode.name}"?`)) {
                      handleDeleteNode(targetNode.id);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 transition-colors text-left"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  <span>Delete Node</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 5. Add Node Floating Dialog Modal */}
      <AnimatePresence>
        {addNodeParent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 select-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`border rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 font-sans ${
                isDarkCanvas
                  ? 'bg-slate-900 border-slate-800 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${
                isDarkCanvas ? 'border-slate-800' : 'border-slate-200'
              }`}>
                <div>
                  <h3 className={`text-sm font-bold flex items-center gap-2 ${
                    isDarkCanvas ? 'text-slate-100' : 'text-slate-900'
                  }`}>
                    <UserPlus className="w-4 h-4 text-indigo-500" />
                    Add Direct Report / Sub-node
                  </h3>
                  <p className={`text-xs mt-0.5 ${
                    isDarkCanvas ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Parent: <span className={`font-semibold ${
                      isDarkCanvas ? 'text-slate-200' : 'text-slate-700'
                    }`}>{addNodeParent.name}</span>
                  </p>
                </div>
                <button
                  onClick={() => setAddNodeParent(null)}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isDarkCanvas ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newNodeForm.name.trim()) return;
                  handleAddChildNode(addNodeParent.id, newNodeForm);
                  setAddNodeParent(null);
                }}
                className="space-y-3"
              >
                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDarkCanvas ? 'text-slate-400' : 'text-slate-600'
                  }`}>
                    Node Category
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['person', 'department', 'assistant'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewNodeForm((prev) => ({ ...prev, type: t }))}
                        className={`py-1.5 px-2 text-xs font-semibold rounded-lg border text-center capitalize transition-colors cursor-pointer ${
                          newNodeForm.type === t
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-600'
                            : (isDarkCanvas ? 'border-slate-800 text-slate-400 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-100')
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDarkCanvas ? 'text-slate-400' : 'text-slate-600'
                  }`}>
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newNodeForm.name}
                    onChange={(e) => setNewNodeForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder={newNodeForm.type === 'department' ? 'e.g. Quality Assurance' : 'e.g. Alex Morgan'}
                    className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      isDarkCanvas
                        ? 'border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-600'
                        : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>

                {newNodeForm.type !== 'department' && (
                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDarkCanvas ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      Job Title / Role
                    </label>
                    <input
                      type="text"
                      value={newNodeForm.role}
                      onChange={(e) => setNewNodeForm((prev) => ({ ...prev, role: e.target.value }))}
                      placeholder="e.g. Senior Software Engineer"
                      className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        isDarkCanvas
                          ? 'border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-600'
                          : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>
                )}

                {newNodeForm.type === 'department' && (
                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDarkCanvas ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      Accent Color
                    </label>
                    <div className="flex gap-2">
                      {['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewNodeForm((prev) => ({ ...prev, departmentColor: c }))}
                          className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${newNodeForm.departmentColor === c ? 'scale-125 ring-2 ring-offset-2 ring-indigo-500' : 'hover:scale-110'}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDarkCanvas ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      Email
                    </label>
                    <input
                      type="email"
                      value={newNodeForm.email}
                      onChange={(e) => setNewNodeForm((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="alex@company.com"
                      className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        isDarkCanvas
                          ? 'border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-600'
                          : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDarkCanvas ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      Location
                    </label>
                    <input
                      type="text"
                      value={newNodeForm.location}
                      onChange={(e) => setNewNodeForm((prev) => ({ ...prev, location: e.target.value }))}
                      placeholder="San Francisco, CA"
                      className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        isDarkCanvas
                          ? 'border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-600'
                          : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDarkCanvas ? 'text-slate-400' : 'text-slate-600'
                  }`}>
                    Notes / Annotations
                  </label>
                  <textarea
                    rows={2}
                    value={newNodeForm.notes}
                    onChange={(e) => setNewNodeForm((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="Attach optional initial note or comments..."
                    className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${
                      isDarkCanvas
                        ? 'border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-600'
                        : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>

                <div className={`flex items-center justify-end gap-2 pt-3 border-t ${
                  isDarkCanvas ? 'border-slate-800' : 'border-slate-200'
                }`}>
                  <button
                    type="button"
                    onClick={() => setAddNodeParent(null)}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                      isDarkCanvas ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Node
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
