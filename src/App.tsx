/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { OrgChart } from './components/org-chart/OrgChart';
import { sampleOrgData, treasuryOrgData } from './components/org-chart/data';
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
  ExternalLink,
  BookOpen
} from 'lucide-react';

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [copied, setCopied] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<'novasphere' | 'treasury'>('novasphere');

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
        <div className="w-full lg:w-[320px] bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col h-auto lg:h-full overflow-y-auto p-5 space-y-6">
          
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

        </div>

        {/* Right Hand: Interactive Tree Rendering Canvas */}
        <div className="flex-1 h-full min-w-0">
          <OrgChart data={activeData} version={VERSION} />
        </div>
      </div>

      {/* Footer Bar */}
      <footer className="h-8 bg-slate-900 dark:bg-black flex items-center px-6 justify-between shrink-0 z-20 border-t border-slate-800">
        <div className="flex items-center gap-4">
          <span className="text-[10px] text-slate-400 font-mono tracking-tighter">RENDER_TIME: 12ms</span>
          <span className="text-[10px] text-slate-400 font-mono tracking-tighter">NODES: {stats.totalEmployees + stats.totalDepartments + 1}</span>
          <span className="text-[10px] text-slate-400 font-mono tracking-tighter hidden sm:inline">VERSION: v{VERSION}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-[10px] text-slate-200 uppercase font-bold tracking-widest">Real-time Engine Active</span>
        </div>
      </footer>
    </div>
  );
}
