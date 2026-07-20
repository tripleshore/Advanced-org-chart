/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrgChartNodeData } from './types';

export const sampleOrgData: OrgChartNodeData = {
  id: 'org-root',
  name: 'Novasphere Industries',
  type: 'org',
  departmentColor: '#6366f1', // Indigo
  details: {
    location: 'San Francisco, CA (HQ)',
    employeeCount: 240,
    bio: 'Pioneering sustainable digital ecosystems and next-generation interactive experiences.',
  },
  children: [
    {
      id: 'dept-engineering',
      name: 'Engineering & Product',
      type: 'department',
      departmentColor: '#3b82f6', // Blue
      details: {
        budget: '$4.2M Annually',
        employeeCount: 85,
        bio: 'Core development, architecture design, and direct product management.',
      },
      children: [
        {
          id: 'person-vp-eng',
          name: 'Alex Rivera',
          role: 'VP of Engineering',
          type: 'person',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          details: {
            email: 'alex.rivera@novasphere.com',
            phone: '+1 (555) 019-2834',
            location: 'San Francisco, CA',
            skills: ['Distributed Systems', 'Agile Leadership', 'Cloud Arch', 'Strategy'],
            bio: 'Leading high-performing technology teams and pushing engineering boundaries for over 12 years.',
          },
          children: [
            {
              id: 'person-mgr-frontend',
              name: 'Sofia Chen',
              role: 'Frontend Dev Manager',
              type: 'person',
              avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
              details: {
                email: 'sofia.chen@novasphere.com',
                phone: '+1 (555) 014-9821',
                location: 'Seattle, WA',
                skills: ['React', 'TypeScript', 'TailwindCSS', 'WebGL', 'UI/UX'],
                bio: 'Passionate about frontend performance, animation, and building intuitive user journeys.',
              },
              children: [
                {
                  id: 'person-marcus',
                  name: 'Marcus Miller',
                  role: 'Senior UI Developer',
                  type: 'person',
                  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
                  details: {
                    email: 'marcus.m@novasphere.com',
                    location: 'Remote (Austin, TX)',
                    skills: ['React', 'D3.js', 'SVG Animation', 'CSS Grid'],
                    bio: 'SVG and interactive design wizard. Loves data visualization and generative art.',
                  }
                },
                {
                  id: 'person-elena',
                  name: 'Elena Rostova',
                  role: 'UI Developer',
                  type: 'person',
                  avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
                  details: {
                    email: 'elena.r@novasphere.com',
                    location: 'San Francisco, CA',
                    skills: ['Vue', 'React', 'Framer Motion', 'Tailwind'],
                    bio: 'Creating smooth interactive components with pixel-perfect attention to detail.',
                  }
                }
              ]
            },
            {
              id: 'person-mgr-backend',
              name: 'David Kim',
              role: 'Backend Architect',
              type: 'person',
              avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
              details: {
                email: 'david.kim@novasphere.com',
                phone: '+1 (555) 012-7345',
                location: 'San Francisco, CA',
                skills: ['Go', 'Rust', 'Kubernetes', 'gRPC', 'PostgreSQL'],
                bio: 'Specialist in low-latency APIs, microservice design, and high-performance computation structures.',
              },
              children: [
                {
                  id: 'person-clara',
                  name: 'Clara Oswald',
                  role: 'Senior Backend Dev',
                  type: 'person',
                  avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
                  details: {
                    email: 'clara.o@novasphere.com',
                    location: 'San Francisco, CA',
                    skills: ['Go', 'PostgreSQL', 'Redis', 'Docker'],
                    bio: 'Optimizing query planners and maintaining database performance metrics is my passion.',
                  }
                }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'dept-marketing',
      name: 'Marketing & Growth',
      type: 'department',
      departmentColor: '#ec4899', // Pink
      details: {
        budget: '$1.8M Annually',
        employeeCount: 30,
        bio: 'Driving brand awareness, global acquisitions, and organic growth flywheels.',
      },
      children: [
        {
          id: 'person-dir-marketing',
          name: 'Sarah Jenkins',
          role: 'Marketing Director',
          type: 'person',
          avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
          details: {
            email: 'sarah.jenkins@novasphere.com',
            phone: '+1 (555) 011-3829',
            location: 'New York, NY',
            skills: ['Growth Strategy', 'SEO', 'Brand Positioning', 'Public Relations'],
            bio: 'Creative storyteller focused on metrics-driven community building and brand scalability.',
          },
          children: [
            {
              id: 'person-liam',
              name: 'Liam O\'Connor',
              role: 'Growth Specialist',
              type: 'person',
              avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
              details: {
                email: 'liam.oc@novasphere.com',
                location: 'New York, NY',
                skills: ['Google Ads', 'SEO', 'Data Analytics', 'Copywriting'],
                bio: 'A/B testing champion. Analyzes user funnels to identify drop-off points and double traffic.',
              }
            },
            {
              id: 'person-aisha',
              name: 'Aisha Diallo',
              role: 'Creative Designer',
              type: 'person',
              avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=150&auto=format&fit=crop&q=80',
              details: {
                email: 'aisha.d@novasphere.com',
                location: 'Remote (London, UK)',
                skills: ['Figma', 'Illustrator', 'Motion Design', 'Brand Identity'],
                bio: 'Ensuring design consistency across all digital mediums and social experiences.',
              }
            }
          ]
        }
      ]
    },
    {
      id: 'dept-ops',
      name: 'Operations & People',
      type: 'department',
      departmentColor: '#10b981', // Emerald green
      details: {
        budget: '$1.5M Annually',
        employeeCount: 15,
        bio: 'Optimizing remote infrastructure, scaling hiring, and supporting organizational health.',
      },
      children: [
        {
          id: 'person-coo',
          name: 'Chloe Fontaine',
          role: 'Chief Operations Officer',
          type: 'person',
          avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
          details: {
            email: 'chloe.fontaine@novasphere.com',
            phone: '+1 (555) 018-4720',
            location: 'Paris, FR',
            skills: ['Global Scale', 'Hiring Frameworks', 'Vendor Relations', 'Compliance'],
            bio: 'Directing global operational strategy and building inclusive, remote-first workspaces.',
          },
          children: [
            {
              id: 'person-jordan',
              name: 'Jordan Wu',
              role: 'Talent Acquisition Lead',
              type: 'person',
              avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
              details: {
                email: 'jordan.wu@novasphere.com',
                location: 'San Francisco, CA',
                skills: ['Sourcing', 'Technical Interviewing', 'Employer Branding'],
                bio: 'Connecting amazing minds to core product groups. Passionate about diversity in tech.',
              }
            },
            {
              id: 'person-maria',
              name: 'Maria Lopez',
              role: 'HR Operations Manager',
              type: 'person',
              avatar: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150&auto=format&fit=crop&q=80',
              details: {
                email: 'maria.lopez@novasphere.com',
                location: 'San Francisco, CA',
                skills: ['Onboarding', 'Payroll Systems', 'Employee Wellness', 'Conflict Resolution'],
                bio: 'Creating an active, safe, and happy environment for our virtual offices.',
              }
            }
          ]
        }
      ]
    },
    {
      id: 'dept-finance',
      name: 'Finance & Strategy',
      type: 'department',
      departmentColor: '#f59e0b', // Amber
      details: {
        budget: '$800K Annually',
        employeeCount: 8,
        bio: 'Allocating resources, managing strategic investments, and keeping runway secure.',
      },
      children: [
        {
          id: 'person-cfo',
          name: 'Rajesh Patel',
          role: 'Chief Financial Officer',
          type: 'person',
          avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
          details: {
            email: 'rajesh.patel@novasphere.com',
            phone: '+1 (555) 013-1945',
            location: 'Chicago, IL',
            skills: ['Financial Modeling', 'Risk Assessment', 'M&A Strategy', 'Tax Planning'],
            bio: 'Ex-wallstreet analyst turned startup strategist. Scaling corporate finance models gracefully.',
          },
          children: [
            {
              id: 'person-emma',
              name: 'Emma Vance',
              role: 'Senior Financial Analyst',
              type: 'person',
              avatar: 'https://images.unsplash.com/photo-1554784790-33c00f1bb450?w=150&auto=format&fit=crop&q=80',
              details: {
                email: 'emma.vance@novasphere.com',
                location: 'Chicago, IL',
                skills: ['Forecasting', 'Excel Mastery', 'SaaS Metrics', 'PowerBI'],
                bio: 'Analyzing metrics, tracking unit economics, and maximizing capital efficiency.',
              }
            }
          ]
        }
      ]
    }
  ]
};
