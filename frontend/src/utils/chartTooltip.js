export function setTooltip(selection, title, lines) {
  selection.selectAll("*").remove();
  selection.append("strong").text(title);
  lines.forEach((line) => selection.append("div").text(line));
}
