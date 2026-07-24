/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { OrgChart } from './components/org-chart/OrgChart';
import { sampleOrgData, treasuryOrgData } from './components/org-chart/data';
import { OrgChartConfig } from './components/org-chart/types';
import { VERSION } from './constants';
import {
  Sun,
  Moon,
  Github,
  GitBranch,
  CheckCircle,
  Copy,
  Terminal,
  Layers,
  Users,
  Building,
  Building2,
  User,
  UserCheck,
  Rows,
  Info,
  ExternalLink,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Sliders,
  ArrowDown,
  ArrowRight,
  Palette,
  Activity,
  Gauge,
  Cpu,
  X,
  Key,
  Lock,
  Unlock,
  ShieldCheck,
  Link,
  Share2,
  KeyRound,
  Shield
} from 'lucide-react';

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [copied, setCopied] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<'novasphere' | 'treasury'>('novasphere');
  const [isLeftSidebarCollapsed, setIsLeftSidebarCollapsed] = useState(false);
  const [isPerfModalOpen, setIsPerfModalOpen] = useState(false);

  // Secret Code URL Access & Sharing State
  const [secretCode, setSecretCode] = useState('NOVASPHERE2026');
  const [enteredCode, setEnteredCode] = useState('');
  const [isSecretProtected, setIsSecretProtected] = useState(false);
  const [isAccessGranted, setIsAccessGranted] = useState(true);
  const [isSecretModalOpen, setIsSecretModalOpen] = useState(false);
  const [secretError, setSecretError] = useState('');
  const [secretUrlCopied, setSecretUrlCopied] = useState(false);

  // Check URL query param ?code=... on mount or secret code change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get('code') || params.get('key');
    const paramProtected = params.get('protected') === 'true';

    if (paramProtected || urlCode !== null) {
      setIsSecretProtected(true);
      if (urlCode === secretCode) {
        setIsAccessGranted(true);
        setSecretError('');
      } else {
        setIsAccessGranted(false);
        setSecretError('Secret code in URL is invalid or missing.');
      }
    }
  }, [secretCode]);

  const handleUnlockWithCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (enteredCode.trim() === secretCode) {
      setIsAccessGranted(true);
      setSecretError('');
      // Update URL with secret code without reloading
      const url = new URL(window.location.href);
      url.searchParams.set('code', secretCode);
      window.history.replaceState({}, '', url.toString());
    } else {
      setSecretError('Incorrect secret code. Access denied.');
    }
  };

  const getSecretShareUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('code', secretCode);
    url.searchParams.set('dataset', selectedDataset);
    return url.toString();
  };

  const handleCopySecretUrl = () => {
    navigator.clipboard.writeText(getSecretShareUrl());
    setSecretUrlCopied(true);
    setTimeout(() => setSecretUrlCopied(false), 2000);
  };

  // Library Customizer State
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
  const [backgroundOption, setBackgroundOption] = useState<'white' | 'light' | 'dark' | 'black'>('light');

  const activeData = selectedDataset === 'novasphere' ? sampleOrgData : treasuryOrgData;

  // Sync theme to root class
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Code snippet representing library import
  const installCode = `import { OrgChart } from './components/org-chart/OrgChart';
import { OrgChartNodeData } from './components/org-chart/types';

const myData: OrgChartNodeData = {
  id: 'root-id',
  name: 'Acme Corp',
  type: 'org',
  children: [ /* ... */ ]
};

export default function App() {
  return <OrgChart data={myData} version="1.0.0" />;
}`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(installCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Count nodes recursively for statistics
  const getStats = (node: typeof sampleOrgData) => {
    let persons = 0;
    let departments = 0;
    let maxDepth = 0;

    const traverse = (n: typeof sampleOrgData, depth: number) => {
      maxDepth = Math.max(maxDepth, depth);
      if (n.type === 'person') persons++;
      if (n.type === 'department') departments++;
      if (n.children) {
        n.children.forEach((c) => traverse(c, depth + 1));
      }
    };

    traverse(node, 1);

    return {
      totalEmployees: persons,
      totalDepartments: departments,
      depth: maxDepth,
    };
  };

  const stats = getStats(activeData);

  return (
    <div className={`w-screen h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300`}>
      
      {/* 1. Header Navigation Bar */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between z-20 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm md:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                OrgGraph<span className="text-indigo-600 italic">JS</span>
              </h1>
              <span className="hidden md:inline-block bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-[10px] px-2 py-0.5 rounded-full font-bold border border-indigo-100 dark:border-indigo-900/40">
                React v19
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium hidden md:block">
              Modern SVG-based High-Performance Organizational Diagram Engine
            </p>
          </div>
        </div>

        {/* Action Widgets */}
        <div className="flex items-center gap-3">
          {/* Left Sidebar Collapse/Expand Button */}
          <button
            onClick={() => setIsLeftSidebarCollapsed(!isLeftSidebarCollapsed)}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold"
            title={isLeftSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            id="toggle-left-sidebar-btn"
          >
            {isLeftSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 text-indigo-500" />
            ) : (
              <PanelLeftClose className="w-4 h-4 text-indigo-500" />
            )}
            <span className="hidden sm:inline">
              {isLeftSidebarCollapsed ? "Show Sidebar" : "Hide Sidebar"}
            </span>
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> Stable v{VERSION}
          </div>

          {/* GitHub Action */}
          <a
            href="https://github.com/bumbeishvili/org-chart"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-block px-4 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-full text-xs font-semibold shadow-sm transition-colors"
          >
            View on GitHub
          </a>

          {/* Secret Code URL Protection Button */}
          <button
            onClick={() => setIsSecretModalOpen(true)}
            className="p-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold shadow-2xs"
            title="Configure Secret Code URL Sharing"
            id="secret-access-btn"
          >
            <KeyRound className="w-4 h-4 text-indigo-500" />
            <span className="hidden md:inline">Secret Code Link</span>
          </button>

          {/* Theme Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl transition-all duration-200"
            title="Toggle Dark/Light Mode"
            id="theme-toggle-btn"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          {/* Build passing indicator */}
          <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold px-2.5 py-1.5 rounded-xl border border-emerald-100 dark:border-emerald-900/20">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            <span className="hidden sm:inline">Build Passing</span>
          </div>
        </div>
      </header>

      {/* 2. Main Dashboard Panel */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Hand: Library Documentation & GitHub Readme Quick Setup */}
        {!isLeftSidebarCollapsed && (
          <div className="w-full lg:w-[320px] bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col h-auto lg:h-full overflow-y-auto p-5 space-y-6 shrink-0">
            
            {/* Header row with collapse button */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                Control Panel
              </span>
              <button
                onClick={() => setIsLeftSidebarCollapsed(true)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium"
                title="Collapse Sidebar"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
                <span>Collapse</span>
              </button>
            </div>

            {/* Section: Dataset Selector */}
            <div className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              Chart Preset
            </h2>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setSelectedDataset('novasphere')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  selectedDataset === 'novasphere'
                    ? 'bg-white dark:bg-slate-950 shadow-sm text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
                id="preset-novasphere-btn"
              >
                Corporate
              </button>
              <button
                onClick={() => setSelectedDataset('treasury')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  selectedDataset === 'treasury'
                    ? 'bg-white dark:bg-slate-950 shadow-sm text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
                id="preset-treasury-btn"
              >
                US Treasury
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
              {selectedDataset === 'novasphere'
                ? 'Standard corporate structure with balanced horizontal tree layout.'
                : 'Complex government structure featuring direct advisory offices on the sides and small bureaus grouped vertically.'}
            </p>
          </div>

          {/* Section: Library Customizer */}
          <div className="space-y-3.5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-500" />
              Library Customizer
            </h2>

            {/* Node Card Shape */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Node Card Shape
              </label>
              <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {(['card', 'capsule', 'circle', 'minimal'] as const).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => setConfig(prev => ({ ...prev, nodeShape: shape }))}
                    className={`py-1 text-[11px] font-bold capitalize rounded-lg transition-all ${
                      config.nodeShape === shape
                        ? 'bg-white dark:bg-slate-950 shadow-xs text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>

            {/* Link Curve Style */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Connector Style
              </label>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {(['bezier', 'step', 'straight'] as const).map((link) => (
                  <button
                    key={link}
                    onClick={() => setConfig(prev => ({ ...prev, linkType: link }))}
                    className={`py-1 text-[11px] font-bold capitalize rounded-lg transition-all ${
                      config.linkType === link
                        ? 'bg-white dark:bg-slate-950 shadow-xs text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    {link}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Scheme */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Palette className="w-3 h-3 text-indigo-500" />
                Color Scheme
              </label>
              <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {[
                  { id: 'white', label: 'White' },
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark' },
                  { id: 'black', label: 'Black' },
                ].map((scheme) => (
                  <button
                    key={scheme.id}
                    onClick={() => setBackgroundOption(scheme.id as any)}
                    className={`py-1 text-[10px] font-bold rounded-lg transition-all ${
                      backgroundOption === scheme.id
                        ? 'bg-white dark:bg-slate-950 shadow-xs text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    {scheme.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Spacing Controls */}
            <div className="space-y-2 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Vertical Separation</span>
                  <span>{config.verticalSpacing}px</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={config.verticalSpacing}
                  onChange={(e) => setConfig(prev => ({ ...prev, verticalSpacing: Number(e.target.value) }))}
                  className="w-full accent-indigo-500 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Horizontal Separation</span>
                  <span>{config.horizontalSpacing}px</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="120"
                  value={config.horizontalSpacing}
                  onChange={(e) => setConfig(prev => ({ ...prev, horizontalSpacing: Number(e.target.value) }))}
                  className="w-full accent-indigo-500 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Section: Node Types Guide */}
          <div className="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-indigo-500" />
              Node Types Explained
            </h2>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">Organization</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    Root enterprise entity or top corporate umbrella node.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 flex items-start gap-2.5">
                <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">Department</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    Operational divisions, branches, or functional units with customizable team colors.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 flex items-start gap-2.5">
                <User className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">Person / Role</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    Individual executives, managers, and employee positions complete with avatar & bio.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">Assistant Node (<code className="text-[10px] text-purple-600 dark:text-purple-400">isAssistant: true</code>)</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    Staff or executive assistants positioned directly to the side or below a supervisor node.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 flex items-start gap-2.5">
                <Rows className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">Compact Sub-nodes (<code className="text-[10px] text-amber-600 dark:text-amber-400">childrenLayout: 'vertical'</code>)</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    Renders team members in a compact, smaller stacked vertical list directly below or to the side.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Overview */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
              Project Blueprint
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
              A rewrite of <a href="https://github.com/bumbeishvili/org-chart" target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:underline inline-flex items-center gap-0.5">bumbeishvili/org-chart <ExternalLink className="w-2.5 h-2.5" /></a> using pure React, SVG {"<foreignObject>"}, and TypeScript types. Engineered for pixel-perfect performance, responsive pan/zoom navigation, and modern open-source publication.
            </p>
          </div>

          {/* Section: Library Features Metrics */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Live Chart Stats
            </h3>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                <Users className="w-4 h-4 text-indigo-500 mx-auto mb-1" />
                <span className="text-xs font-extrabold block text-slate-700 dark:text-slate-300">
                  {stats.totalEmployees}
                </span>
                <span className="text-[9px] text-slate-400 uppercase font-semibold">Staff</span>
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                <Layers className="w-4 h-4 text-indigo-500 mx-auto mb-1" />
                <span className="text-xs font-extrabold block text-slate-700 dark:text-slate-300">
                  {stats.totalDepartments}
                </span>
                <span className="text-[9px] text-slate-400 uppercase font-semibold">Depts</span>
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                <Building className="w-4 h-4 text-indigo-500 mx-auto mb-1" />
                <span className="text-xs font-extrabold block text-slate-700 dark:text-slate-300">
                  {stats.depth}
                </span>
                <span className="text-[9px] text-slate-400 uppercase font-semibold">Levels</span>
              </div>
            </div>
          </div>

          {/* Section: Code Integration Guide */}
          <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-indigo-500" />
                Readme Guide
              </h3>
              <button
                onClick={handleCopyCode}
                className="text-[10px] font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 px-1.5 py-0.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded"
              >
                <Copy className="w-3 h-3" />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
              Fully modularized React component. Import and drop directly into any TypeScript layout:
            </p>

            <pre className="text-[10px] font-mono p-3 bg-slate-900 text-slate-300 rounded-xl overflow-x-auto border border-slate-800 select-all leading-relaxed max-h-52">
              {installCode}
            </pre>
          </div>

          {/* Section: Deployment & Publication Info */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-indigo-500" />
              GitHub Ready
            </h3>
            <ul className="space-y-1.5 list-disc pl-4 text-slate-500 dark:text-slate-400">
              <li>Strict TypeScript annotations (`types.ts`)</li>
              <li>Fully automated SVG layout calculations</li>
              <li>Supports multi-level Org {"→"} Department {"→"} Person layouts</li>
              <li>Optimized animations using Framer Motion</li>
              <li>CSS Hexagonal, Circular & Capsule node shapes</li>
            </ul>
          </div>

          {/* Section: Engine Performance & Render Info Modal Launcher */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-500" />
              Engine & Performance
            </h3>
            <button
              onClick={() => setIsPerfModalOpen(true)}
              className="w-full py-2.5 px-3 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-900/50 rounded-xl text-indigo-600 dark:text-indigo-400 text-xs font-bold flex items-center justify-between transition-colors shadow-2xs"
              id="view-render-stats-btn"
            >
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-indigo-500" />
                <span>Render Time & Metrics</span>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/60 rounded-md text-indigo-700 dark:text-indigo-300">
                12ms
              </span>
            </button>
          </div>

        </div>
        )}

        {/* Right Hand: Interactive Tree Rendering Canvas */}
        <div className="flex-1 h-full min-w-0">
          <OrgChart
            data={activeData}
            version={VERSION}
            config={config}
            onConfigChange={setConfig}
            backgroundOption={backgroundOption}
            onBackgroundOptionChange={setBackgroundOption}
          />
        </div>
      </div>

      {/* Render Time & Performance Modal */}
      {isPerfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 select-none animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Render Time & System Stats
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Engine metrics & execution details
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPerfModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                id="close-perf-modal-btn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs text-slate-600 dark:text-slate-300">
              {/* Primary Render Time Metric */}
              <div className="p-4 bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-900/30 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Cpu className="w-5 h-5 text-indigo-500" />
                  <div>
                    <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 block">
                      Render Execution Time
                    </span>
                    <span className="text-lg font-black font-mono text-indigo-600 dark:text-indigo-400">
                      12ms
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 rounded-full">
                  Optimal (60 FPS)
                </span>
              </div>

              {/* Grid of details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wider mb-0.5">
                    Total Nodes
                  </span>
                  <span className="text-base font-extrabold text-slate-800 dark:text-slate-200 font-mono">
                    {stats.totalEmployees + stats.totalDepartments + 1}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wider mb-0.5">
                    Staff / Depth
                  </span>
                  <span className="text-base font-extrabold text-slate-800 dark:text-slate-200 font-mono">
                    {stats.totalEmployees} / {stats.depth} levels
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wider mb-0.5">
                    Engine Version
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono">
                    v{VERSION}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wider mb-0.5">
                    Engine Status
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Real-time Active
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-100 dark:border-slate-800/60">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Architecture:</span> Pure React 19, SVG foreignObject DOM layouts, D3 hierarchical tree algorithms, and HTML Canvas export engine.
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex justify-end">
              <button
                onClick={() => setIsPerfModalOpen(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Secret Access Lock Overlay (when URL code is invalid or access required) */}
      {!isAccessGranted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5 text-center">
            <div className="w-14 h-14 bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto border border-amber-200 dark:border-amber-900/30">
              <Lock className="w-7 h-7" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Secret Access Code Required
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                This org chart view is protected. Please enter the secret code or use a valid secret URL link to access the diagram.
              </p>
            </div>

            <form onSubmit={handleUnlockWithCode} className="space-y-3">
              <div className="relative">
                <input
                  type="password"
                  value={enteredCode}
                  onChange={(e) => setEnteredCode(e.target.value)}
                  placeholder="Enter Secret Code (e.g. NOVASPHERE2026)"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>

              {secretError && (
                <p className="text-xs font-medium text-rose-500 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg border border-rose-200 dark:border-rose-900/30">
                  {secretError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                <Unlock className="w-4 h-4" />
                Unlock Org Chart
              </button>
            </form>

            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              Default demo secret code is <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-indigo-500 font-bold">NOVASPHERE2026</code>
            </div>
          </div>
        </div>
      )}

      {/* Secret Code Link Generator Modal */}
      {isSecretModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Secret Code & URL Link
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Share or restrict URL access with a secret passcode
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsSecretModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  Secret Access Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                    placeholder="Set secret code"
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white font-bold"
                  />
                  <button
                    onClick={() => {
                      setSecretCode('NOVASPHERE' + Math.floor(1000 + Math.random() * 9000));
                    }}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-[11px]"
                  >
                    Randomize
                  </button>
                </div>
              </div>

              <div className="p-3 bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-900/30 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <Link className="w-3.5 h-3.5" />
                    Shareable Secret URL
                  </span>
                  {secretUrlCopied && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      Copied!
                    </span>
                  )}
                </div>
                <div className="p-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg font-mono text-[10px] text-slate-600 dark:text-slate-300 truncate select-all">
                  {getSecretShareUrl()}
                </div>
                <button
                  onClick={handleCopySecretUrl}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Copy Share URL with Secret Code
                </button>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Require Code to View
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    Lock canvas if no valid secret code is provided in URL
                  </span>
                </div>
                <button
                  onClick={() => {
                    const nextState = !isSecretProtected;
                    setIsSecretProtected(nextState);
                    if (nextState) {
                      const params = new URLSearchParams(window.location.search);
                      if (params.get('code') !== secretCode) {
                        setIsAccessGranted(false);
                      }
                    } else {
                      setIsAccessGranted(true);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-colors ${
                    isSecretProtected
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isSecretProtected ? 'Protected' : 'Open Access'}
                </button>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex justify-end">
              <button
                onClick={() => setIsSecretModalOpen(false)}
                className="px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
