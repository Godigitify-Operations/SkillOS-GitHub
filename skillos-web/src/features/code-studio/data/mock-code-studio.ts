import type {
  Assignment,
  CurrentCourse,
  RecentActivity,
  PerformanceStats,
} from "../types/code-studio";

/**
 * Mock data exactly matching Figma frame #452:1252 ("code flow university student"):
 */

export const MOCK_ASSIGNMENTS: Assignment[] = [
  {
    id: "assign-1",
    title: "DSA – Array and String Problems",
    subject: "Data Structures & Algorithms",
    instructor: "Prof. Neha Verma",
    category: "Assignment",
    status: "graded",
    score: {
      earned: 92,
      total: 100,
    },
  },
  {
    id: "assign-2",
    title: "Build a REST API with Python",
    subject: "Web Development",
    instructor: "Prof. Rohit Mehra",
    category: "Project",
    status: "submitted",
    reviewStatus: "Under Review",
  },
  {
    id: "assign-3",
    title: "Database Design & SQL Queries",
    subject: "Database Management System",
    instructor: "Prof. Anjali Rao",
    category: "Assignment",
    status: "pending",
    dueDate: "Due in 2 days",
  },
  {
    id: "assign-4",
    title: "OOPs – Class and Object Implementation",
    subject: "Object Oriented Programming",
    instructor: "Prof. Karan Sethi",
    category: "Assignment",
    status: "pending",
    dueDate: "Due in 5 days",
  },
];

export const MOCK_COURSES: CurrentCourse[] = [
  {
    id: "course-1",
    title: "Data Structures & Algorithms",
    assignmentsCount: 4,
    averageGrade: 82,
    progressPercent: 82,
  },
  {
    id: "course-2",
    title: "Web Development",
    assignmentsCount: 3,
    averageGrade: 76,
    progressPercent: 76,
  },
  {
    id: "course-3",
    title: "Database Management Systems",
    assignmentsCount: 2,
    averageGrade: 81,
    progressPercent: 81,
  },
  {
    id: "course-4",
    title: "Object Oriented Programming",
    assignmentsCount: 3,
    averageGrade: 73,
    progressPercent: 73,
  },
];

export const MOCK_RECENT_ACTIVITY: RecentActivity[] = [
  {
    id: "act-1",
    type: "graded",
    title: "Assignment Graded",
    subtitle: "DSA – Array and String Problems",
    timestamp: "2h ago",
  },
  {
    id: "act-2",
    type: "submitted",
    title: "Assignment Submitted",
    subtitle: "Build a REST API with Python",
    timestamp: "1d ago",
  },
  {
    id: "act-3",
    type: "assigned",
    title: "New Assignment Assigned",
    subtitle: "Database Design & SQL Queries",
    timestamp: "2d ago",
  },
  {
    id: "act-4",
    type: "team",
    title: "You were added to a Team Project",
    subtitle: "E-Commerce Web App",
    timestamp: "3d ago",
  },
];

export const MOCK_PERFORMANCE: PerformanceStats = {
  overallScore: 78,
  completedCount: 8,
  pendingCount: 2,
  gradedCount: 2,
  trend: [
    { label: "A1", score: 58 },
    { label: "A2", score: 70 },
    { label: "A3", score: 65 },
    { label: "A4", score: 78 },
    { label: "A5", score: 76 },
    { label: "A6", score: 88 },
  ],
};

