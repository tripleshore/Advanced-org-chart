/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type NodeType = 'org' | 'department' | 'person';

export interface OrgChartNodeData {
  id: string;
  name: string;
  role?: string;
  type: NodeType;
  avatar?: string;
  departmentColor?: string; // custom color themes for departments
  isAssistant?: boolean; // directly supports another node, displayed to the side
  childrenLayout?: 'horizontal' | 'vertical'; // compact layout style for children
  notes?: string; // user added notes and annotations
  details?: {
    email?: string;
    phone?: string;
    location?: string;
    skills?: string[];
    bio?: string;
    employeeCount?: number; // for org or dept
    budget?: string; // for dept
  };
  children?: OrgChartNodeData[];
}

export type NodeShape = 'card' | 'capsule' | 'circle' | 'minimal';
export type ChartLayout = 'vertical' | 'horizontal';
export type LinkType = 'bezier' | 'step' | 'straight';

export interface OrgChartConfig {
  layout: ChartLayout;
  nodeShape: NodeShape;
  linkType: LinkType;
  showAvatars: boolean;
  nodeWidth: number;
  nodeHeight: number;
  verticalSpacing: number;
  horizontalSpacing: number;
}
