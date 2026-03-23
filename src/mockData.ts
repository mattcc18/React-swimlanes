import type { IssueData } from './types';

const FIX_STATUS_COLORS: Record<string, string> = {
  'In development': '#0EA5E9',
  'In testing':     '#F59E0B',
  'Released':       '#10B981',
  'Rolled back':    '#EF4444',
};

export const MOCK_DATA: IssueData = {
  meta: {
    key: 'ENG-4821',
    title: 'Authentication timeout on mobile',
    status: 'Done',
    statusColor: '#10B981',
    project: 'Engineering',
    sprint: 'Sprint 14',
    openedDate: '6 Jan 2025',
    stats: [
      { value: '+47d', label: 'total slip',    color: 'red' },
      { value: '130d', label: 'open duration', color: 'default' },
      { value: 'v2.3', label: 'fix version',   color: 'green' },
    ],
  },

  xStart: '2025-01-01',
  xEnd:   '2025-07-01',

  subplots: [
    {
      type: 'timeline',
      id: 'ticket-status',
      label: 'Ticket status',
      colorMap: {
        Backlog:        '#9CA3AF',
        'To Do':        '#6B7280',
        'In Progress':  '#0EA5E9',
        'In Review':    '#8B5CF6',
        Blocked:        '#EF4444',
        Done:           '#10B981',
      },
      entries: [
        { value: 'Backlog',     start: '2025-01-06', end: '2025-01-27' },
        { value: 'To Do',       start: '2025-01-27', end: '2025-02-10' },
        { value: 'In Progress', start: '2025-02-10', end: '2025-03-03' },
        { value: 'In Review',   start: '2025-03-03', end: '2025-03-14' },
        { value: 'In Progress', start: '2025-03-14', end: '2025-03-28' },
        { value: 'Blocked',     start: '2025-03-28', end: '2025-04-11' },
        { value: 'In Progress', start: '2025-04-11', end: '2025-04-28' },
        { value: 'In Review',   start: '2025-04-28', end: '2025-05-09' },
        { value: 'Blocked',     start: '2025-05-09', end: '2025-05-21' },
        { value: 'In Progress', start: '2025-05-21', end: '2025-06-02' },
        { value: 'In Review',   start: '2025-06-02', end: '2025-06-11' },
        { value: 'Done',        start: '2025-06-11', end: '2025-06-13' },
      ],
    },

    {
      type: 'swimlane',
      id: 'assignee',
      label: 'Assignee',
      defaultColor: '#6366F1',
      colorMap: {
        alice: '#6366F1',
        bob:   '#F59E0B',
        carol: '#10B981',
        dave:  '#EC4899',
      },
      entries: [
        { rowId: 'alice', label: 'Alice', start: '2025-01-06', end: '2025-03-28' },
        { rowId: 'bob',   label: 'Bob',   start: '2025-02-10', end: '2025-03-14' },
        { rowId: 'alice', label: 'Alice', start: '2025-04-11', end: '2025-05-09' },
        { rowId: 'carol', label: 'Carol', start: '2025-04-11', end: '2025-06-13' },
        { rowId: 'dave',  label: 'Dave',  start: '2025-05-21', end: '2025-06-13' },
        { rowId: 'bob',   label: 'Bob',   start: '2025-05-21', end: '2025-06-02' },
      ],
    },

    {
      type: 'swimlane',
      id: 'fix-version',
      label: 'Fix version',
      colorMap: {
        'v2.2': '#7C3AED',
        'v2.3': '#0369A1',
        'v2.4': '#059669',
      },
      entries: [
        // v2.2 — assigned early, slipped twice, then cleared when blocked
        {
          rowId: 'v2.2',
          label: 'v2.2',
          start: '2025-03-03',
          end: '2025-03-28',
          subColorMap: FIX_STATUS_COLORS,
          subEntries: [
            { value: 'In development', start: '2025-03-03', end: '2025-03-14' },
            { value: 'In testing',     start: '2025-03-14', end: '2025-03-28' },
          ],
        },
        // v2.3 — reassigned after unblock, slipped three times, rolled back briefly
        {
          rowId: 'v2.3',
          label: 'v2.3',
          start: '2025-04-11',
          end: '2025-05-21',
          subColorMap: FIX_STATUS_COLORS,
          subEntries: [
            { value: 'In development', start: '2025-04-11', end: '2025-04-28' },
            { value: 'In testing',     start: '2025-04-28', end: '2025-05-09' },
            { value: 'Rolled back',    start: '2025-05-09', end: '2025-05-21' },
          ],
        },
        // Note: v2.3 cleared on 2025-05-21 when version unassigned (rolled back)
        // null revision is explicit in the stepline revisions below
        // v2.4 — final version, shipped after second block resolved
        {
          rowId: 'v2.4',
          label: 'v2.4',
          start: '2025-05-21',
          end: '2025-06-13',
          subColorMap: FIX_STATUS_COLORS,
          subEntries: [
            { value: 'In development', start: '2025-05-21', end: '2025-06-02' },
            { value: 'In testing',     start: '2025-06-02', end: '2025-06-11' },
            { value: 'Released',       start: '2025-06-11', end: '2025-06-13' },
          ],
        },
      ],
    },

    // v2.2 slippage: original Mar 21, slipped to Apr 4, then cleared
    {
      type: 'stepline',
      id: 'release-date-v2-2',
      label: 'Target date — v2.2',
      linkedTo: { subplotId: 'fix-version', rowId: 'v2.2' },
      revisions: [
        { changed: '2025-03-03', target: '2025-03-21' },
        { changed: '2025-03-10', target: '2025-03-28' },  // +7d
        { changed: '2025-03-18', target: '2025-04-04' },  // +7d
        { changed: '2025-03-28', target: null },           // cleared when blocked
      ],
    },

    // v2.3 slippage: lots of back and forth, cleared when version unassigned on 2025-05-21
    {
      type: 'stepline',
      id: 'release-date-v2-3',
      label: 'Target date — v2.3',
      linkedTo: { subplotId: 'fix-version', rowId: 'v2.3' },
      revisions: [
        { changed: '2025-04-11', target: '2025-04-30' },
        { changed: '2025-04-18', target: '2025-05-07' },  // +7d
        { changed: '2025-04-25', target: '2025-05-14' },  // +7d
        { changed: '2025-05-02', target: '2025-05-09' },  // -5d brought forward
        { changed: '2025-05-21', target: null },           // cleared when v2.3 unassigned
      ],
    },

    // v2.4 slippage: minor, recovered once, cleared when version released (issue done)
    {
      type: 'stepline',
      id: 'release-date-v2-4',
      label: 'Target date — v2.4',
      linkedTo: { subplotId: 'fix-version', rowId: 'v2.4' },
      revisions: [
        { changed: '2025-05-21', target: '2025-06-18' },
        { changed: '2025-05-28', target: '2025-06-25' },  // +7d
        { changed: '2025-06-04', target: '2025-06-11' },  // -14d brought forward
        { changed: '2025-06-11', target: '2025-06-13' },  // +2d minor slip
        { changed: '2025-06-13', target: null },           // cleared when version released & issue done
      ],
    },
  ],
};