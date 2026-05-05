import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  Calendar, Clock, BarChart3, FileText, Home, Plus, Trash2, Edit2, Download, 
  AlertTriangle, CheckCircle, Users, TrendingUp, Award, RefreshCw 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Types
interface ComplianceEvent {
  id: string;
  title: string;
  date: string;
  type: 'Deadline' | 'Audit' | 'Training' | 'Review' | 'Filing';
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'Completed';
  description: string;
}

interface TimesheetEntry {
  id: string;
  date: string;
  employee: string;
  project: string;
  hours: number;
  breakTaken: boolean;
  notes: string;
}

interface ComplianceAlert {
  id: string;
  message: string;
  severity: 'High' | 'Medium' | 'Low';
  relatedEntryIds: string[];
  date: string;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

// Sample Data
const sampleEmployees = ['Sarah Chen', 'Michael Rodriguez', 'Emily Watson', 'David Kim', 'Jessica Patel'];
const sampleProjects = ['Client Onboarding', 'Q4 Audit', 'Product Development', 'Regulatory Review', 'Internal Training'];

const initialEvents: ComplianceEvent[] = [
  { id: 'e1', title: 'Q4 Tax Filing Deadline', date: '2025-01-15', type: 'Filing', priority: 'High', status: 'Pending', description: 'Submit quarterly tax filings to IRS' },
  { id: 'e2', title: 'Annual Compliance Audit', date: '2025-01-22', type: 'Audit', priority: 'High', status: 'Pending', description: 'External auditors on-site review' },
  { id: 'e3', title: 'Employee Safety Training', date: '2025-01-10', type: 'Training', priority: 'Medium', status: 'Completed', description: 'Mandatory workplace safety refresher' },
  { id: 'e4', title: 'Performance Review Cycle', date: '2025-02-05', type: 'Review', priority: 'Medium', status: 'Pending', description: 'Complete Q4 performance reviews' },
];

const initialTimesheets: TimesheetEntry[] = [
  { id: 't1', date: '2025-01-06', employee: 'Sarah Chen', project: 'Client Onboarding', hours: 8.5, breakTaken: true, notes: 'Completed client onboarding docs' },
  { id: 't2', date: '2025-01-06', employee: 'Michael Rodriguez', project: 'Q4 Audit', hours: 9.5, breakTaken: false, notes: 'Overtime due to deadline' },
  { id: 't3', date: '2025-01-07', employee: 'Sarah Chen', project: 'Regulatory Review', hours: 7.5, breakTaken: true, notes: '' },
  { id: 't4', date: '2025-01-07', employee: 'Emily Watson', project: 'Product Development', hours: 8, breakTaken: true, notes: 'Sprint planning' },
  { id: 't5', date: '2025-01-08', employee: 'David Kim', project: 'Q4 Audit', hours: 10, breakTaken: false, notes: 'Finalizing compliance report' },
  { id: 't6', date: '2025-01-08', employee: 'Jessica Patel', project: 'Internal Training', hours: 6.5, breakTaken: true, notes: 'New hire orientation' },
  { id: 't7', date: '2025-01-09', employee: 'Sarah Chen', project: 'Client Onboarding', hours: 8, breakTaken: true, notes: '' },
  { id: 't8', date: '2025-01-10', employee: 'Michael Rodriguez', project: 'Q4 Audit', hours: 7, breakTaken: true, notes: 'Post-audit cleanup' },
];

const initialAlerts: ComplianceAlert[] = [];

// Utility Functions
const getWeekNumber = (dateStr: string): string => {
  const date = new Date(dateStr);
  const firstDay = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor((date.getTime() - firstDay.getTime()) / (24 * 60 * 60 * 1000));
  return `Week ${Math.ceil((days + 1) / 7)}`;
};

const calculateComplianceScore = (entries: TimesheetEntry[], alerts: ComplianceAlert[]): number => {
  if (entries.length === 0) return 100;
  
  let score = 100;
  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0);
  const avgHours = totalHours / entries.length;
  
  // Penalties
  const noBreakEntries = entries.filter(e => e.hours > 6 && !e.breakTaken).length;
  score -= noBreakEntries * 4;
  
  const overtimeEntries = entries.filter(e => e.hours > 8).length;
  score -= overtimeEntries * 2.5;
  
  score -= alerts.filter(a => a.severity === 'High').length * 8;
  score -= alerts.filter(a => a.severity === 'Medium').length * 3;
  
  return Math.max(Math.min(Math.round(score), 100), 45);
};

const getWeeklyData = (entries: TimesheetEntry[]) => {
  const weeklyMap = new Map<string, { total: number; entries: number }>();
  
  entries.forEach(entry => {
    const week = getWeekNumber(entry.date);
    if (!weeklyMap.has(week)) weeklyMap.set(week, { total: 0, entries: 0 });
    const data = weeklyMap.get(week)!;
    data.total += entry.hours;
    data.entries += 1;
  });
  
  return Array.from(weeklyMap.entries())
    .sort((a, b) => parseInt(a[0].split(' ')[1]) - parseInt(b[0].split(' ')[1]))
    .map(([week, data]) => ({
      week,
      avgHours: Math.round((data.total / data.entries) * 10) / 10,
      totalHours: Math.round(data.total * 10) / 10
    }));
};

const getProjectDistribution = (entries: TimesheetEntry[]) => {
  const projMap = new Map<string, number>();
  entries.forEach(e => {
    projMap.set(e.project, (projMap.get(e.project) || 0) + e.hours);
  });
  const total = Array.from(projMap.values()).reduce((a, b) => a + b, 0);
  return Array.from(projMap.entries()).map(([project, hours]) => ({
    project,
    hours: Math.round(hours * 10) / 10,
    percentage: Math.round((hours / total) * 100)
  })).sort((a, b) => b.hours - a.hours);
};

// Main App Component
function App() {
  return (
    <Router>
      <MainLayout />
    </Router>
  );
}

function MainLayout() {
  const location = useLocation();
  const [events, setEvents] = useState<ComplianceEvent[]>(initialEvents);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>(initialTimesheets);
  const [alerts, setAlerts] = useState<ComplianceAlert[]>(initialAlerts);
  const [toasts, setToasts] = useState<Toast[]>([]);
  
  // Modals
  const [showEventModal, setShowEventModal] = useState(false);
  const [showTimesheetModal, setShowTimesheetModal] = useState(false);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [editingEvent, setEditingEvent] = useState<ComplianceEvent | null>(null);
  const [selectedEventDate, setSelectedEventDate] = useState<string | null>(null);

  // Timesheet form state
  const [tsForm, setTsForm] = useState({
    date: new Date().toISOString().split('T')[0],
    employee: sampleEmployees[0],
    project: sampleProjects[0],
    hours: 8,
    breakTaken: true,
    notes: ''
  });

  // Event form state
  const [eventForm, setEventForm] = useState({
    title: '', date: '', type: 'Deadline' as ComplianceEvent['type'], 
    priority: 'Medium' as ComplianceEvent['priority'], description: ''
  });

  // Filters & UI State
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [timesheetSearch, setTimesheetSearch] = useState('');
  const [timesheetFilter, setTimesheetFilter] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof TimesheetEntry; direction: 'asc' | 'desc' }>({ key: 'date', direction: 'desc' });
  const [activeTab, setActiveTab] = useState<'overview' | 'alerts'>('overview');

  // Load from localStorage
  useEffect(() => {
    const savedEvents = localStorage.getItem('complianceEvents');
    const savedTimesheets = localStorage.getItem('timesheetEntries');
    const savedAlerts = localStorage.getItem('complianceAlerts');
    
    if (savedEvents) setEvents(JSON.parse(savedEvents));
    if (savedTimesheets) setTimesheets(JSON.parse(savedTimesheets));
    if (savedAlerts) setAlerts(JSON.parse(savedAlerts));
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('complianceEvents', JSON.stringify(events));
  }, [events]);
  
  useEffect(() => {
    localStorage.setItem('timesheetEntries', JSON.stringify(timesheets));
  }, [timesheets]);
  
  useEffect(() => {
    localStorage.setItem('complianceAlerts', JSON.stringify(alerts));
  }, [alerts]);

  // Toast helper
  const showToast = (message: string, type: Toast['type'] = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3200);
  };

  // Calendar Helpers
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  
  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };
  
  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay();
  };

  const getEventsForDate = (dateStr: string) => {
    return events.filter(e => e.date === dateStr);
  };

  const isToday = (dateStr: string) => {
    return dateStr === new Date().toISOString().split('T')[0];
  };

  // Calendar Navigation
  const goToPrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear(calendarYear - 1);
    } else {
      setCalendarMonth(calendarMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear(calendarYear + 1);
    } else {
      setCalendarMonth(calendarMonth + 1);
    }
  };

  const openAddEventModal = (date?: string) => {
    const targetDate = date || new Date().toISOString().split('T')[0];
    setSelectedDate(targetDate);
    setEditingEvent(null);
    setEventForm({
      title: '', date: targetDate, type: 'Deadline', priority: 'Medium', description: ''
    });
    setShowEventModal(true);
  };

  const openEditEvent = (event: ComplianceEvent) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      date: event.date,
      type: event.type,
      priority: event.priority,
      description: event.description
    });
    setShowEventModal(true);
  };

  const saveEvent = () => {
    if (!eventForm.title.trim()) {
      showToast('Please enter an event title', 'error');
      return;
    }

    const newEvent: ComplianceEvent = {
      id: editingEvent ? editingEvent.id : `e${Date.now()}`,
      title: eventForm.title.trim(),
      date: eventForm.date,
      type: eventForm.type,
      priority: eventForm.priority,
      status: editingEvent ? editingEvent.status : 'Pending',
      description: eventForm.description.trim()
    };

    if (editingEvent) {
      setEvents(prev => prev.map(e => e.id === editingEvent.id ? newEvent : e));
      showToast('Event updated successfully');
    } else {
      setEvents(prev => [...prev, newEvent]);
      showToast('Compliance event added to calendar');
    }

    setShowEventModal(false);
    setEditingEvent(null);
    setEventForm({ title: '', date: '', type: 'Deadline', priority: 'Medium', description: '' });
  };

  const deleteEvent = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
    showToast('Event removed from calendar');
  };

  const toggleEventStatus = (id: string) => {
    setEvents(prev => prev.map(e => 
      e.id === id ? { ...e, status: e.status === 'Pending' ? 'Completed' : 'Pending' } : e
    ));
    showToast('Event status updated');
  };

  // Timesheet Functions
  const openAddTimesheet = () => {
    setTsForm({
      date: new Date().toISOString().split('T')[0],
      employee: sampleEmployees[0],
      project: sampleProjects[0],
      hours: 8,
      breakTaken: true,
      notes: ''
    });
    setShowTimesheetModal(true);
  };

  const saveTimesheet = () => {
    if (tsForm.hours <= 0) {
      showToast('Hours must be greater than 0', 'error');
      return;
    }

    const newEntry: TimesheetEntry = {
      id: `t${Date.now()}`,
      date: tsForm.date,
      employee: tsForm.employee,
      project: tsForm.project,
      hours: tsForm.hours,
      breakTaken: tsForm.breakTaken,
      notes: tsForm.notes.trim()
    };

    setTimesheets(prev => [...prev, newEntry]);
    setShowTimesheetModal(false);
    showToast('Timesheet entry added successfully');

    // Auto-run analysis after adding
    setTimeout(() => runAutomatedScan([newEntry]), 400);
  };

  const deleteTimesheet = (id: string) => {
    setTimesheets(prev => prev.filter(t => t.id !== id));
    setAlerts(prev => prev.filter(a => !a.relatedEntryIds.includes(id)));
    showToast('Timesheet entry deleted');
  };

  // Sortable Timesheet Table
  const sortedTimesheets = React.useMemo(() => {
    let filtered = [...timesheets];

    // Apply filters
    if (timesheetSearch) {
      const search = timesheetSearch.toLowerCase();
      filtered = filtered.filter(t => 
        t.employee.toLowerCase().includes(search) || 
        t.project.toLowerCase().includes(search) ||
        t.notes.toLowerCase().includes(search)
      );
    }
    if (timesheetFilter) {
      filtered = filtered.filter(t => t.employee === timesheetFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      
      if (sortConfig.key === 'date') {
        return sortConfig.direction === 'asc' 
          ? String(aVal).localeCompare(String(bVal)) 
          : String(bVal).localeCompare(String(aVal));
      }
      if (sortConfig.key === 'hours') {
        return sortConfig.direction === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
      }
      return sortConfig.direction === 'asc' 
        ? String(aVal).localeCompare(String(bVal)) 
        : String(bVal).localeCompare(String(aVal));
    });

    return filtered;
  }, [timesheets, timesheetSearch, timesheetFilter, sortConfig]);

  const handleSort = (key: keyof TimesheetEntry) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Analysis Calculations
  const complianceScore = calculateComplianceScore(timesheets, alerts);
  const totalHours = timesheets.reduce((sum, e) => sum + e.hours, 0);
  const avgDailyHours = timesheets.length > 0 ? (totalHours / timesheets.length).toFixed(1) : '0';
  const overtimeHours = timesheets.filter(e => e.hours > 8).reduce((sum, e) => sum + (e.hours - 8), 0);
  const weeklyData = getWeeklyData(timesheets);
  const projectData = getProjectDistribution(timesheets);
  const noBreakViolations = timesheets.filter(e => e.hours > 6 && !e.breakTaken).length;

  // Automated Compliance Scan - The Key Automated Feature
  const runAutomatedScan = (newEntries?: TimesheetEntry[]) => {
    const currentTimesheets = newEntries ? [...timesheets, ...newEntries] : timesheets;
    const newAlerts: ComplianceAlert[] = [];
    
    // Group by employee and week to detect violations
    const employeeWeekMap = new Map<string, { total: number; entries: TimesheetEntry[] }>();
    
    currentTimesheets.forEach(entry => {
      const weekKey = `${entry.employee}-${getWeekNumber(entry.date)}`;
      if (!employeeWeekMap.has(weekKey)) {
        employeeWeekMap.set(weekKey, { total: 0, entries: [] });
      }
      const data = employeeWeekMap.get(weekKey)!;
      data.total += entry.hours;
      data.entries.push(entry);
    });

    // Detect Violations
    employeeWeekMap.forEach((data, key) => {
      const [employee, week] = key.split('-');
      
      // Overtime Violation (>40 hrs/week)
      if (data.total > 40) {
        newAlerts.push({
          id: `a${Date.now()}-${Math.random()}`,
          message: `${employee} exceeded 40-hour weekly limit by ${(data.total - 40).toFixed(1)} hrs in ${week}`,
          severity: 'High',
          relatedEntryIds: data.entries.map(e => e.id),
          date: data.entries[0].date
        });
      }
      
      // Daily overtime without break
      data.entries.forEach(entry => {
        if (entry.hours > 8 && !entry.breakTaken) {
          newAlerts.push({
            id: `a${Date.now()}-${Math.random()}`,
            message: `${employee} worked ${entry.hours} hrs without break on ${entry.date}`,
            severity: 'Medium',
            relatedEntryIds: [entry.id],
            date: entry.date
          });
        }
      });
    });

    // Merge unique alerts
    const existingIds = new Set(alerts.map(a => a.message));
    const uniqueNewAlerts = newAlerts.filter(a => !existingIds.has(a.message));
    
    if (uniqueNewAlerts.length > 0) {
      setAlerts(prev => [...prev, ...uniqueNewAlerts]);
      
      // Auto-create calendar events for high severity alerts
      uniqueNewAlerts.forEach(alert => {
        if (alert.severity === 'High') {
          const autoEvent: ComplianceEvent = {
            id: `ae${Date.now()}`,
            title: `Compliance Review: ${alert.message.substring(0, 38)}...`,
            date: alert.date,
            type: 'Review',
            priority: 'High',
            status: 'Pending',
            description: `Automated alert from timesheet analysis: ${alert.message}. Immediate review required.`
          };
          setEvents(prev => [...prev.filter(e => e.title !== autoEvent.title), autoEvent]);
        }
      });
      
      showToast(`${uniqueNewAlerts.length} compliance issues detected & added to calendar`, 'info');
    } else {
      showToast('Timesheet analysis complete - No new violations found', 'success');
    }
    
    setActiveTab('alerts');
    setShowAlertModal(true);
  };

  // Auto Generate Standard Compliance Calendar Events
  const generateAutomatedCalendarEvents = () => {
    const currentYear = new Date().getFullYear();
    const autoEvents: ComplianceEvent[] = [
      { id: `ae1-${currentYear}`, title: 'Q1 Tax Filing Deadline', date: `${currentYear}-04-15`, type: 'Filing', priority: 'High', status: 'Pending', description: 'IRS quarterly filing for Q1' },
      { id: `ae2-${currentYear}`, title: 'Annual Regulatory Compliance Audit', date: `${currentYear}-03-20`, type: 'Audit', priority: 'High', status: 'Pending', description: 'Full internal compliance review' },
      { id: `ae3-${currentYear}`, title: 'Mid-Year Employee Training', date: `${currentYear}-06-12`, type: 'Training', priority: 'Medium', status: 'Pending', description: 'Mandatory ethics and compliance training' },
      { id: `ae4-${currentYear}`, title: 'Q2 Performance & Compliance Review', date: `${currentYear}-07-10`, type: 'Review', priority: 'Medium', status: 'Pending', description: 'Manager-led compliance evaluations' },
      { id: `ae5-${currentYear}`, title: 'Annual Benefits & Payroll Reconciliation', date: `${currentYear}-12-20`, type: 'Filing', priority: 'High', status: 'Pending', description: 'Year-end payroll compliance submission' },
    ];

    const existingTitles = new Set(events.map(e => e.title));
    const newAutoEvents = autoEvents.filter(e => !existingTitles.has(e.title));
    
    if (newAutoEvents.length > 0) {
      setEvents(prev => [...prev, ...newAutoEvents]);
      showToast(`Added ${newAutoEvents.length} automated compliance calendar events`);
    } else {
      showToast('Automated compliance events already generated for this year');
    }
  };

  // Clear Alerts
  const dismissAlert = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const clearAllAlerts = () => {
    setAlerts([]);
    showToast('All compliance alerts cleared');
  };

  // CSV Export for Reports
  const exportToCSV = () => {
    if (timesheets.length === 0) {
      showToast('No timesheet data to export', 'error');
      return;
    }

    const headers = ['Date', 'Employee', 'Project', 'Hours', 'Break Taken', 'Notes'];
    const csvRows = [
      headers.join(','),
      ...timesheets.map(t => [
        t.date, 
        `"${t.employee}"`, 
        `"${t.project}"`, 
        t.hours, 
        t.breakTaken ? 'Yes' : 'No', 
        `"${t.notes.replace(/"/g, '""')}"`
      ].join(','))
    ];
    
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `complytrack_timesheet_report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    showToast('Timesheet report exported successfully');
  };

  // Print Report
  const printReport = () => {
    window.print();
  };

  // Calendar Grid Rendering
  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(calendarMonth, calendarYear);
    const firstDay = getFirstDayOfMonth(calendarMonth, calendarYear);
    const days: React.ReactNode[] = [];

    // Empty cells
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-20 border border-slate-200 bg-slate-50" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = getEventsForDate(dateStr);
      const hasEvents = dayEvents.length > 0;
      const isCurrentDay = isToday(dateStr);

      days.push(
        <div 
          key={day}
          onClick={() => {
            setSelectedEventDate(dateStr);
            if (dayEvents.length > 0) {
              // Show events list
            } else {
              openAddEventModal(dateStr);
            }
          }}
          className={`calendar-day h-20 border border-slate-200 p-1.5 cursor-pointer flex flex-col text-sm relative
            ${isCurrentDay ? 'today' : ''} 
            ${hasEvents ? 'has-events bg-blue-50/60' : 'hover:bg-slate-50'}`}
        >
          <div className="flex justify-between items-start">
            <span className={`font-medium ${isCurrentDay ? 'text-blue-700' : 'text-slate-700'}`}>{day}</span>
            {hasEvents && (
              <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded-full font-medium">
                {dayEvents.length}
              </span>
            )}
          </div>
          {dayEvents.length > 0 && (
            <div className="mt-auto text-[10px] text-blue-700 font-medium truncate pr-1">
              {dayEvents[0].title.length > 14 ? dayEvents[0].title.substring(0, 13) + '...' : dayEvents[0].title}
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const upcomingEvents = [...events]
    .filter(e => e.status === 'Pending')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const selectedDayEvents = selectedEventDate ? getEventsForDate(selectedEventDate) : [];

  // Sidebar Navigation
  const navItems = [
    { path: '/', label: 'Dashboard', icon: Home },
    { path: '/calendar', label: 'Compliance Calendar', icon: Calendar },
    { path: '/timesheets', label: 'Timesheets', icon: Clock },
    { path: '/analysis', label: 'Analysis & Alerts', icon: BarChart3 },
    { path: '/reports', label: 'Reports', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-700 rounded-xl flex items-center justify-center">
              <Award className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-xl tracking-tight">ComplyTrack</div>
              <div className="text-[10px] text-slate-500 -mt-1">Automated Compliance System</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="px-4 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> {complianceScore}% Compliant
            </div>
            <button 
              onClick={() => runAutomatedScan()} 
              className="flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-xl hover:bg-blue-800 transition font-medium text-sm"
            >
              <RefreshCw className="w-4 h-4" /> Run Automated Scan
            </button>
            <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-xs font-medium">JD</div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto flex">
        {/* Sidebar */}
        <div className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] p-4 pt-8">
          <div className="px-3 mb-6">
            <div className="text-xs font-semibold text-slate-500 tracking-[1px] mb-3">NAVIGATION</div>
          </div>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 mb-1 rounded-2xl text-sm font-medium transition-all ${isActive ? 'bg-blue-700 text-white shadow-sm' : 'hover:bg-slate-100 text-slate-700'}`}
              >
                <Icon className="w-4 h-4" /> {item.label}
              </Link>
            );
          })}

          <div className="mt-10 px-4">
            <button 
              onClick={generateAutomatedCalendarEvents}
              className="w-full flex items-center justify-center gap-2 text-sm py-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition"
            >
              <Calendar className="w-4 h-4" /> Generate Auto Calendar
            </button>
          </div>

          <div className="mt-8 px-4 text-[10px] text-slate-400 leading-snug">
            Data persists automatically in your browser. All analysis is performed client-side.
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-8 pb-16">
          <Routes>
            {/* DASHBOARD */}
            <Route path="/" element={
              <div>
                <div className="flex items-end justify-between mb-8">
                  <div>
                    <h1 className="text-4xl font-semibold tracking-tight">Compliance Dashboard</h1>
                    <p className="text-slate-500 mt-1">Real-time overview of your compliance status and timesheet health</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">LAST UPDATED</div>
                    <div className="font-mono text-sm text-slate-600">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</div>
                  </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200">
                    <div className="text-emerald-600 mb-2"><Award className="w-5 h-5" /></div>
                    <div className="text-4xl font-semibold tracking-tighter">{complianceScore}</div>
                    <div className="text-sm text-slate-500 mt-1">Overall Compliance Score</div>
                    <div className="mt-3 h-1.5 bg-slate-100 rounded"><div className="h-1.5 bg-emerald-500 rounded" style={{width: `${complianceScore}%`}} /></div>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border border-slate-200">
                    <div className="text-blue-600 mb-2"><Clock className="w-5 h-5" /></div>
                    <div className="text-4xl font-semibold tracking-tighter">{totalHours.toFixed(1)}</div>
                    <div className="text-sm text-slate-500 mt-1">Total Hours Logged</div>
                    <div className="text-xs text-blue-600 mt-4">Avg {avgDailyHours} hrs/day</div>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border border-slate-200">
                    <div className="text-amber-600 mb-2"><AlertTriangle className="w-5 h-5" /></div>
                    <div className="text-4xl font-semibold tracking-tighter">{alerts.length}</div>
                    <div className="text-sm text-slate-500 mt-1">Active Compliance Alerts</div>
                    <div className="text-xs mt-4 text-amber-600">{overtimeHours.toFixed(1)} overtime hours flagged</div>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border border-slate-200">
                    <div className="text-indigo-600 mb-2"><Calendar className="w-5 h-5" /></div>
                    <div className="text-4xl font-semibold tracking-tighter">{events.filter(e => e.status === 'Pending').length}</div>
                    <div className="text-sm text-slate-500 mt-1">Upcoming Deadlines</div>
                    <div className="text-xs mt-4 text-indigo-600">{upcomingEvents.length} due this month</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  {/* Upcoming Events */}
                  <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-7">
                    <div className="flex justify-between mb-6">
                      <div>
                        <div className="font-semibold text-xl">Upcoming Compliance Events</div>
                        <div className="text-sm text-slate-500">Next 5 scheduled deadlines</div>
                      </div>
                      <Link to="/calendar" className="text-sm text-blue-700 hover:underline flex items-center gap-1">View Full Calendar →</Link>
                    </div>
                    <div className="space-y-3">
                      {upcomingEvents.length > 0 ? upcomingEvents.map(event => (
                        <div key={event.id} className="flex items-center gap-4 p-4 border border-slate-100 rounded-2xl hover:bg-slate-50">
                          <div className={`px-3 py-1 rounded-xl text-xs font-medium ${event.priority === 'High' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                            {event.priority}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-sm">{event.title}</div>
                            <div className="text-xs text-slate-500">{event.date} • {event.type}</div>
                          </div>
                          <button onClick={() => toggleEventStatus(event.id)} className="text-xs px-3 py-1 border rounded-full hover:bg-white">Mark Complete</button>
                        </div>
                      )) : <div className="text-center py-8 text-slate-400">No upcoming events. Generate automated events.</div>}
                    </div>
                  </div>

                  {/* Quick Actions & Image */}
                  <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 overflow-hidden">
                    <img src="/images/hero-banner.jpg" alt="Team reviewing compliance" className="w-full h-48 object-cover" />
                    <div className="p-6">
                      <div className="font-semibold mb-4">Quick Actions</div>
                      <div className="grid grid-cols-2 gap-3">
                        <button onClick={openAddTimesheet} className="flex items-center justify-center gap-2 py-3 rounded-2xl border hover:bg-slate-50 text-sm"><Plus className="w-4 h-4" /> Log Time Entry</button>
                        <button onClick={() => openAddEventModal()} className="flex items-center justify-center gap-2 py-3 rounded-2xl border hover:bg-slate-50 text-sm"><Calendar className="w-4 h-4" /> Add Deadline</button>
                        <button onClick={() => runAutomatedScan()} className="flex items-center justify-center gap-2 py-3 rounded-2xl border hover:bg-slate-50 text-sm col-span-2"><RefreshCw className="w-4 h-4" /> Run Full Automated Analysis</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            } />

            {/* COMPLIANCE CALENDAR */}
            <Route path="/calendar" element={
              <div>
                <div className="flex justify-between mb-8 items-end">
                  <div>
                    <h1 className="text-4xl font-semibold tracking-tight">Compliance Calendar</h1>
                    <p className="text-slate-500">Automated deadlines, audits, training & reviews</p>
                  </div>
                  <button onClick={() => openAddEventModal()} className="flex items-center gap-2 px-6 py-3 bg-blue-700 text-white text-sm font-medium rounded-2xl hover:bg-blue-800">
                    <Plus className="w-4 h-4" /> Add Compliance Event
                  </button>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 p-8">
                  {/* Calendar Header */}
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                      <button onClick={goToPrevMonth} className="p-2 hover:bg-slate-100 rounded-xl"><span className="text-xl">←</span></button>
                      <div className="text-3xl font-semibold tracking-tight">{monthNames[calendarMonth]} {calendarYear}</div>
                      <button onClick={goToNextMonth} className="p-2 hover:bg-slate-100 rounded-xl"><span className="text-xl">→</span></button>
                    </div>
                    <button onClick={() => { setCalendarMonth(new Date().getMonth()); setCalendarYear(new Date().getFullYear()); }} className="text-sm px-4 py-2 border rounded-xl hover:bg-slate-50">Today</button>
                  </div>

                  {/* Day Headers */}
                  <div className="grid grid-cols-7 text-xs text-slate-500 font-medium mb-2 px-1">
                    {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => <div key={d} className="text-center py-2">{d}</div>)}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 border border-slate-200 rounded-3xl overflow-hidden bg-white">
                    {renderCalendar()}
                  </div>

                  {/* Legend + Upcoming */}
                  <div className="flex flex-wrap gap-x-8 mt-8 text-sm">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-600 rounded-full" /> Events</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-100 rounded" /> Today</div>
                  </div>
                </div>

                {/* Selected Day Events Modal Trigger */}
                {selectedEventDate && selectedDayEvents.length > 0 && (
                  <div className="mt-6 bg-white p-7 border border-slate-200 rounded-3xl">
                    <div className="flex justify-between mb-5">
                      <div className="font-semibold">Events for {selectedEventDate}</div>
                      <button onClick={() => openAddEventModal(selectedEventDate)} className="text-sm text-blue-700">+ Add Event to this day</button>
                    </div>
                    <div className="space-y-2">
                      {selectedDayEvents.map(ev => (
                        <div key={ev.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl">
                          <div>
                            <span className="font-medium">{ev.title}</span>
                            <span className="ml-3 text-xs px-2.5 py-px rounded bg-white text-slate-500">{ev.type}</span>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => toggleEventStatus(ev.id)} className="text-xs px-3 py-1 border rounded-lg">{ev.status}</button>
                            <button onClick={() => openEditEvent(ev)}><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => deleteEvent(ev.id)}><Trash2 className="w-4 h-4 text-red-500" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            } />

            {/* TIMESHEETS */}
            <Route path="/timesheets" element={
              <div>
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <h1 className="text-4xl font-semibold tracking-tight">Timesheet Management</h1>
                    <p className="text-slate-500 mt-1">Log hours and let automation detect compliance violations</p>
                  </div>
                  <button onClick={openAddTimesheet} className="px-6 py-3 bg-blue-700 text-white rounded-2xl flex items-center gap-2 font-medium"><Plus /> New Time Entry</button>
                </div>

                {/* Filters */}
                <div className="flex gap-3 mb-5">
                  <input 
                    type="text" 
                    placeholder="Search employees, projects, notes..." 
                    value={timesheetSearch} 
                    onChange={(e) => setTimesheetSearch(e.target.value)}
                    className="flex-1 px-5 py-3 bg-white border border-slate-200 rounded-2xl text-sm placeholder:text-slate-400 focus:outline-none" 
                  />
                  <select value={timesheetFilter} onChange={e => setTimesheetFilter(e.target.value)} className="px-5 py-3 bg-white border border-slate-200 rounded-2xl text-sm">
                    <option value="">All Employees</option>
                    {sampleEmployees.map(emp => <option key={emp} value={emp}>{emp}</option>)}
                  </select>
                </div>

                {/* Timesheet Table */}
                <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
                  <table className="timesheet-table w-full text-sm">
                    <thead>
                      <tr className="border-b text-left bg-slate-50 text-slate-600">
                        {(['date', 'employee', 'project', 'hours', 'breakTaken'] as const).map(key => (
                          <th key={key} onClick={() => handleSort(key)} className="px-6 py-4 font-medium text-xs uppercase tracking-widest">
                            {key === 'breakTaken' ? 'BREAK' : key.toUpperCase()} {sortConfig.key === key && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                          </th>
                        ))}
                        <th className="px-6 py-4 text-xs uppercase tracking-widest">NOTES</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedTimesheets.length > 0 ? sortedTimesheets.map(entry => (
                        <tr key={entry.id} className="border-b hover:bg-slate-50/60 transition">
                          <td className="px-6 py-4 font-mono text-xs text-slate-500">{entry.date}</td>
                          <td className="px-6 py-4 font-medium">{entry.employee}</td>
                          <td className="px-6 py-4 text-slate-600">{entry.project}</td>
                          <td className="px-6 py-4">
                            <span className={`font-semibold ${entry.hours > 8 ? 'text-amber-600' : ''}`}>{entry.hours}</span>
                          </td>
                          <td className="px-6 py-4">{entry.breakTaken ? <span className="text-emerald-600 text-xs font-medium">✓ TAKEN</span> : <span className="text-amber-600 text-xs font-medium">MISSING</span>}</td>
                          <td className="px-6 py-4 text-xs text-slate-400 max-w-[220px] truncate">{entry.notes || '—'}</td>
                          <td className="px-6 py-4 text-right"><button onClick={() => deleteTimesheet(entry.id)} className="text-red-500 hover:text-red-600"><Trash2 className="w-4 h-4" /></button></td>
                        </tr>
                      )) : <tr><td colSpan={7} className="text-center py-16 text-slate-400">No timesheets found matching filters.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 text-xs text-slate-500 px-2">Showing {sortedTimesheets.length} of {timesheets.length} entries. Data is saved automatically.</div>
              </div>
            } />

            {/* ANALYSIS & ALERTS */}
            <Route path="/analysis" element={
              <div>
                <div className="mb-8 flex justify-between items-end">
                  <div>
                    <h1 className="text-4xl font-semibold tracking-tight">Timesheet Analysis &amp; Alerts</h1>
                    <p className="text-slate-500">Automated detection of overtime, break violations &amp; compliance gaps</p>
                  </div>
                  <button onClick={() => runAutomatedScan()} className="px-5 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-medium rounded-2xl flex gap-2 items-center">
                    <RefreshCw className="w-4 h-4" /> Run Full Automated Analysis
                  </button>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                  {/* Stats + Charts */}
                  <div className="xl:col-span-7 bg-white rounded-3xl p-8 border">
                    <div className="font-semibold text-xl mb-6">Weekly Hours Analysis</div>
                    
                    {/* Animated Bar Chart */}
                    <div className="h-64 flex items-end justify-between gap-3 px-2 pb-2">
                      {weeklyData.length > 0 ? weeklyData.map((weekData, idx) => (
                        <div key={idx} className="flex-1 flex flex-col items-center">
                          <motion.div 
                            className="bar w-full bg-blue-700 rounded-t-xl" 
                            style={{ height: `${Math.min(Math.max(weekData.avgHours * 9, 22), 220)}px` }}
                            initial={{ height: 0 }} animate={{ height: `${Math.min(Math.max(weekData.avgHours * 9, 22), 220)}px` }}
                            transition={{ delay: idx * 0.05 }}
                          />
                          <div className="mt-3 text-center">
                            <div className="font-mono text-xs text-slate-500 tracking-tight">{weekData.avgHours}</div>
                            <div className="text-[10px] text-slate-400 mt-px">{weekData.week}</div>
                          </div>
                        </div>
                      )) : <div className="text-slate-400 w-full text-center pt-12">Add timesheet entries to generate weekly analysis</div>}
                    </div>
                  </div>

                  {/* Compliance Score Circle */}
                  <div className="xl:col-span-5 bg-white rounded-3xl p-8 border flex flex-col">
                    <div className="font-semibold text-xl mb-4">Current Compliance Health</div>
                    <div className="flex-1 flex items-center justify-center relative">
                      <svg width="210" height="210" className="transform -rotate-90">
                        <circle cx="105" cy="105" r="92" fill="none" stroke="#e2e8f0" strokeWidth="18" />
                        <circle 
                          cx="105" cy="105" r="92" fill="none" stroke="#10b981" strokeWidth="18" 
                          strokeDasharray={580} strokeDashoffset={580 - (580 * complianceScore / 100)} 
                          strokeLinecap="round" className="score-ring" 
                        />
                      </svg>
                      <div className="absolute text-center">
                        <div className="text-6xl font-semibold tracking-[-3.2px] text-emerald-600">{complianceScore}</div>
                        <div className="text-emerald-700 tracking-[2px] text-xs mt-1">COMPLIANCE SCORE</div>
                      </div>
                    </div>
                    <div className="text-center text-xs text-slate-500">Target: 90%+ • {noBreakViolations} missing break violations</div>
                  </div>

                  {/* Project Breakdown */}
                  <div className="xl:col-span-5 bg-white rounded-3xl border p-7">
                    <div className="font-semibold mb-5">Hours by Project</div>
                    {projectData.length > 0 ? projectData.map((p, idx) => (
                      <div key={idx} className="mb-3.5">
                        <div className="flex justify-between text-sm mb-1.5">
                          <span>{p.project}</span><span className="font-mono text-slate-500">{p.hours}h • {p.percentage}%</span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-2.5 bg-blue-600 rounded-full" style={{width: `${p.percentage}%`}} />
                        </div>
                      </div>
                    )) : <div className="py-9 text-center text-sm text-slate-400">No project data yet</div>}
                  </div>

                  {/* Active Alerts Panel */}
                  <div className="xl:col-span-7 bg-white rounded-3xl border p-8">
                    <div className="flex justify-between mb-5 items-center">
                      <div><span className="font-semibold text-xl">Compliance Alerts</span> <span className="ml-2 text-xs bg-red-100 px-3 py-px rounded text-red-600 font-medium">{alerts.length}</span></div>
                      {alerts.length > 0 && <button onClick={clearAllAlerts} className="text-xs text-red-600">Clear All</button>}
                    </div>
                    <div className="max-h-[260px] overflow-auto space-y-2 pr-1">
                      {alerts.length > 0 ? alerts.map(alert => (
                        <div key={alert.id} className={`flex gap-4 items-start p-4 border-l-4 rounded-2xl text-sm ${alert.severity === 'High' ? 'border-red-500 bg-red-50' : 'border-amber-500 bg-amber-50'}`}>
                          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">{alert.message}</div>
                          <button onClick={() => dismissAlert(alert.id)} className="text-xs px-2 py-px hover:bg-white rounded">DISMISS</button>
                        </div>
                      )) : <div className="py-12 text-center text-emerald-600 font-medium">All timesheets are compliant. Great work!</div>}
                    </div>
                  </div>
                </div>
              </div>
            } />

            {/* REPORTS */}
            <Route path="/reports" element={
              <div>
                <div className="flex justify-between mb-8">
                  <div>
                    <h1 className="text-4xl font-semibold tracking-tight">Automated Compliance Reports</h1>
                    <p className="text-slate-500">Exportable detailed analysis ready for stakeholders</p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={exportToCSV} className="flex items-center gap-2 px-6 py-3 border text-sm rounded-2xl hover:bg-white"><Download className="w-4 h-4" /> Export CSV</button>
                    <button onClick={printReport} className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white text-sm rounded-2xl"><FileText className="w-4 h-4" /> Print Report</button>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border p-9">
                  <img src="/images/reports-dashboard.jpg" alt="Reports" className="w-full h-[240px] object-cover rounded-2xl mb-10" />
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-y-8 text-sm">
                    <div>
                      <div className="text-xs uppercase tracking-[1px] text-slate-500 mb-2">SUMMARY</div>
                      <div className="text-6xl tracking-[-2.6px] font-semibold mb-px text-blue-800">{complianceScore}<span className="text-3xl align-super text-blue-400">%</span></div>
                      <div>Overall Compliance Score</div>
                    </div>
                    <div>
                      <div className="font-medium mb-3 text-slate-600">Timesheet Metrics</div>
                      <div className="space-y-2">
                        <div className="flex justify-between"><span>Total Entries</span><span className="font-mono">{timesheets.length}</span></div>
                        <div className="flex justify-between"><span>Total Hours Analyzed</span><span className="font-mono">{totalHours.toFixed(1)}</span></div>
                        <div className="flex justify-between"><span>Overtime Hours</span><span className="font-mono text-amber-600">{overtimeHours.toFixed(1)}</span></div>
                      </div>
                    </div>
                    <div>
                      <div className="font-medium mb-3 text-slate-600">Active Violations</div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between"><span>Missing Breaks</span><span className="font-mono text-red-600">{noBreakViolations}</span></div>
                        <div className="flex justify-between"><span>High Severity Alerts</span><span className="font-mono">{alerts.filter(a => a.severity === 'High').length}</span></div>
                        <div className="flex justify-between"><span>Pending Calendar Events</span><span className="font-mono">{events.filter(e => e.status === 'Pending').length}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-9 pt-9 border-t">
                    <div className="font-semibold mb-4 text-xl">Detailed Compliance Events</div>
                    {events.length > 0 && (
                      <table className="w-full text-sm">
                        <thead><tr className="text-left text-slate-500 text-xs border-b"><th className="py-2">EVENT</th><th>DATE</th><th>TYPE</th><th>PRIORITY</th><th>STATUS</th></tr></thead>
                        <tbody>
                          {events.map(ev => <tr key={ev.id} className="border-b"><td className="py-3 pr-4 font-medium">{ev.title}</td><td className="font-mono text-xs">{ev.date}</td><td>{ev.type}</td><td><span className={`px-2 py-px text-xs rounded ${ev.priority === 'High' ? 'bg-red-100 text-red-700' : 'bg-slate-200'}`}>{ev.priority}</span></td><td><span className={`${ev.status === 'Completed' ? 'text-emerald-600' : ''}`}>{ev.status}</span></td></tr>)}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            } />
          </Routes>
        </div>
      </div>

      {/* EVENT MODAL */}
      <AnimatePresence>
        {showEventModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[70] p-6" onClick={() => setShowEventModal(false)}>
            <motion.div 
              initial={{ scale: 0.96, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }} transition={{ ease: [0.22, 1, 0.36, 1] }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-3xl w-full max-w-md p-8 modal"
            >
              <div className="text-2xl font-semibold tracking-tight mb-1">{editingEvent ? 'Edit Event' : 'Add Compliance Event'}</div>
              <div className="text-slate-500 text-sm mb-8">Schedule deadlines, audits and training sessions</div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">EVENT TITLE</label>
                  <input type="text" value={eventForm.title} onChange={e => setEventForm({...eventForm, title: e.target.value})} className="w-full border rounded-2xl px-5 py-3 text-sm" placeholder="e.g. Annual Compliance Review" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-500 block mb-1.5">DATE</label>
                    <input type="date" value={eventForm.date} onChange={e => setEventForm({...eventForm, date: e.target.value})} className="w-full border rounded-2xl px-5 py-3 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 block mb-1.5">TYPE</label>
                    <select value={eventForm.type} onChange={e => setEventForm({...eventForm, type: e.target.value as any})} className="w-full border rounded-2xl px-5 py-3 text-sm">
                      <option>Deadline</option><option>Audit</option><option>Training</option><option>Review</option><option>Filing</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">PRIORITY</label>
                  <div className="flex gap-2">
                    {(['High', 'Medium', 'Low'] as const).map(p => (
                      <button key={p} onClick={() => setEventForm({...eventForm, priority: p})} className={`flex-1 py-2 text-sm rounded-xl border ${eventForm.priority === p ? 'bg-blue-700 text-white border-blue-700' : 'hover:bg-slate-50'}`}>{p}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">DESCRIPTION</label>
                  <textarea value={eventForm.description} onChange={e => setEventForm({...eventForm, description: e.target.value})} className="w-full border rounded-2xl px-5 py-3 h-20 text-sm resize-y" placeholder="Details and notes..." />
                </div>
              </div>

              <div className="flex gap-3 mt-8">
                <button onClick={() => setShowEventModal(false)} className="flex-1 py-3.5 rounded-2xl border text-sm font-medium">Cancel</button>
                <button onClick={saveEvent} className="flex-1 py-3.5 bg-blue-700 text-white rounded-2xl text-sm font-medium">{editingEvent ? 'Update Event' : 'Add to Calendar'}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TIMESHEET MODAL */}
      <AnimatePresence>
        {showTimesheetModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[70] p-6" onClick={() => setShowTimesheetModal(false)}>
            <motion.div initial={{scale:0.96,opacity:0,y:15}} animate={{scale:1,opacity:1,y:0}} exit={{scale:0.96,opacity:0}} onClick={e => e.stopPropagation()} className="bg-white w-full max-w-lg p-8 rounded-3xl modal">
              <div className="font-semibold text-2xl tracking-tight">Log New Time Entry</div>
              <div className="text-sm text-slate-500 mt-1 mb-8">Data is automatically scanned for compliance issues</div>

              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-xs text-slate-500">DATE</label><input type="date" value={tsForm.date} onChange={e => setTsForm({...tsForm, date: e.target.value})} className="mt-1.5 border w-full px-5 py-3 rounded-2xl text-sm" /></div>
                  <div><label className="text-xs text-slate-500">HOURS WORKED</label><input type="number" step="0.5" min="0.5" value={tsForm.hours} onChange={e => setTsForm({...tsForm, hours: parseFloat(e.target.value)})} className="mt-1.5 border w-full px-5 py-3 rounded-2xl text-sm" /></div>
                </div>

                <div><label className="text-xs text-slate-500">EMPLOYEE</label>
                  <select value={tsForm.employee} onChange={e => setTsForm({...tsForm, employee: e.target.value})} className="mt-1.5 w-full px-5 py-3 rounded-2xl border text-sm">{sampleEmployees.map(e => <option key={e}>{e}</option>)}</select>
                </div>
                <div><label className="text-xs text-slate-500">PROJECT</label>
                  <select value={tsForm.project} onChange={e => setTsForm({...tsForm, project: e.target.value})} className="mt-1.5 w-full px-5 py-3 rounded-2xl border text-sm">{sampleProjects.map(p => <option key={p}>{p}</option>)}</select>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <input type="checkbox" id="break" checked={tsForm.breakTaken} onChange={e => setTsForm({...tsForm, breakTaken: e.target.checked})} className="w-4 h-4 accent-blue-700" />
                  <label htmlFor="break" className="text-sm cursor-pointer">Mandatory 30-min break taken</label>
                </div>
                <div>
                  <label className="text-xs text-slate-500">NOTES (OPTIONAL)</label>
                  <textarea value={tsForm.notes} onChange={e => setTsForm({...tsForm, notes: e.target.value})} className="mt-1.5 w-full px-5 py-3 text-sm rounded-2xl border h-20" placeholder="Task details..." />
                </div>
              </div>

              <div className="flex mt-8 gap-3">
                <button onClick={() => setShowTimesheetModal(false)} className="flex-1 py-3.5 text-sm border rounded-2xl">Cancel</button>
                <button onClick={saveTimesheet} className="flex-1 py-3.5 text-sm text-white bg-blue-700 rounded-2xl">Save Entry &amp; Analyze</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Alerts Modal */}
      <AnimatePresence>
        {showAlertModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-[80] p-6" onClick={() => setShowAlertModal(false)}>
            <div className="bg-white p-9 rounded-3xl w-full max-w-md modal" onClick={e => e.stopPropagation()}>
              <div className="font-semibold text-2xl">Analysis Complete</div>
              <div className="mt-2 mb-8 text-sm text-slate-600">The automated compliance scan has completed. {alerts.length} alerts detected.</div>
              <button onClick={() => setShowAlertModal(false)} className="w-full py-3 bg-emerald-700 text-white rounded-2xl">View Detailed Alerts</button>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Toasts */}
      <div className="fixed bottom-6 right-6 z-[90] space-y-2">
        <AnimatePresence>
          {toasts.map(toast => (
            <div key={toast.id} className={`toast px-5 py-3.5 rounded-2xl text-sm flex items-center gap-3 shadow-xl border ${toast.type === 'success' ? 'bg-emerald-600 text-white border-emerald-700' : toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-slate-800 text-white'}`}>
              {toast.type === 'success' && <CheckCircle className="w-4 h-4" />}
              {toast.type === 'error' && <AlertTriangle className="w-4 h-4" />}
              {toast.message}
            </div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;

