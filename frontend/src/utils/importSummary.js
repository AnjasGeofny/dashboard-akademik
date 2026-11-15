export function getImportRowCount(summary) {
  return ['new','updated','unchanged','error'].reduce((total,key)=>total+(summary?.[key]||0),0);
}
