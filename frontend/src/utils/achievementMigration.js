export function migrateReligiousAchievements(nonAcademic, legacyRecords = []) {
  const existingIds = new Set(nonAcademic.map((item) => item.id));
  const units = { hafalan: 'juz', hadis: 'hadis', imam: 'kali', lainnya: 'kegiatan' };
  const migrated = [];
  for (const item of Array.isArray(legacyRecords) ? legacyRecords : []) {
    if (!item || typeof item.id !== 'string' || typeof item.title !== 'string' || existingIds.has(item.id)) continue;
    existingIds.add(item.id);
    const amount = Number(item.value);
    const progress = Number.isFinite(amount) && amount > 0 ? `${amount} ${units[item.category] || 'kegiatan'}` : '';
    migrated.push({
      id: item.id,
      student_id: item.student_id,
      title: item.title,
      category: 'keagamaan',
      level: item.level || 'Sekolah',
      rank: [progress, item.reward].filter(Boolean).join(' · ') || 'Tercatat',
      organizer: '',
      verifier: item.verifier || '',
      date: typeof item.date === 'string' ? item.date : '',
      certificate: item.certificate || null,
    });
  }
  return [...nonAcademic, ...migrated];
}
