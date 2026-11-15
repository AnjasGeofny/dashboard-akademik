export function getClassGroups(classes) {
  const levels = [
    [10, "X"],
    [11, "XI"],
    [12, "XII"],
  ];
  const groups = levels.map(([level, label]) => ({
    level,
    label,
    classes: classes
      .filter((item) => Number(item.grade_level) === level)
      .sort((a, b) => a.label.localeCompare(b.label, "id", { numeric: true })),
  }));
  const other = classes.filter(
    (item) => !levels.some(([level]) => Number(item.grade_level) === level),
  );
  if (other.length) groups.push({ level: "other", label: "—", classes: other });
  return groups;
}
