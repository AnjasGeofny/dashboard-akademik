import { students } from './students.js';
import { subjects } from './subjects.js';

// Helper to generate a realistic score with some variance
function genScore(base, variance = 12) {
  const score = base + (Math.random() - 0.5) * variance * 2;
  return Math.round(Math.min(100, Math.max(35, score)));
}

// Student base performance profiles (determines general academic ability)
const studentProfiles = {
  's-001': 78, 's-002': 85, 's-003': 62, 's-004': 90, 's-005': 55,
  's-006': 82, 's-007': 74, 's-008': 88, 's-009': 70, 's-010': 79,
  's-011': 65, 's-012': 86, 's-013': 73, 's-014': 80, 's-015': 77,
  's-016': 92, 's-017': 68, 's-018': 84, 's-019': 60, 's-020': 87,
  's-021': 75, 's-022': 83, 's-023': 71, 's-024': 89, 's-025': 66,
  's-026': 81, 's-027': 76, 's-028': 91, 's-029': 72, 's-030': 85,
  's-031': 58, 's-032': 88, 's-033': 79, 's-034': 94, 's-035': 69,
  's-036': 82, 's-037': 63, 's-038': 86, 's-039': 74, 's-040': 90,
  's-041': 67, 's-042': 83,
};

// Subject difficulty modifiers
const subjectMods = {
  'sub-mat': -5, 'sub-fis': -4, 'sub-kim': -3, 'sub-bio': -1,
  'sub-bind': 2, 'sub-bing': -2, 'sub-sej': 3, 'sub-eko': 1,
  'sub-ppkn': 4, 'sub-pai': 5, 'sub-penjas': 6, 'sub-sbd': 4,
};

// Semester trend modifiers (students generally improve slightly over time)
const semesterTrend = {
  'sem-2024-1': -2,
  'sem-2024-2': 0,
  'sem-2025-1': 2,
};

const semesterIds = ['sem-2024-1', 'sem-2024-2', 'sem-2025-1'];

// Seed random for consistency
let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

function genSeededScore(base, variance = 10) {
  const score = base + (seededRandom() - 0.5) * variance * 2;
  return Math.round(Math.min(100, Math.max(35, score)));
}

const gradesData = [];
let gradeId = 1;

students.forEach((student) => {
  const baseScore = studentProfiles[student.id] || 75;

  semesterIds.forEach((semId) => {
    const trend = semesterTrend[semId] || 0;

    subjects.forEach((subject) => {
      const subMod = subjectMods[subject.id] || 0;
      const finalBase = baseScore + subMod + trend;
      const score = genSeededScore(finalBase, 8);

      gradesData.push({
        id: `g-${String(gradeId).padStart(4, '0')}`,
        student_id: student.id,
        subject_id: subject.id,
        semester_id: semId,
        score: score,
      });
      gradeId++;
    });
  });
});

export const grades = gradesData;
