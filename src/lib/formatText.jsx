/**
 * Helper nhẹ render dấu gạch chân `__text__` -> <u>text</u> và in đậm `**text**` -> <strong>text</strong>.
 * Bỏ qua hoàn toàn các dãy gạch dưới điền khuyết (`________`) và không ảnh hưởng tới văn bản thường.
 */
const TOKEN_RE = /(__[^_\n]+?__|\*\*[^*\n]+?\*\*)/g;

export function renderFormattedText(text) {
  if (typeof text !== 'string' || (!text.includes('__') && !text.includes('**'))) {
    return text;
  }
  const parts = text.split(TOKEN_RE);
  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    if (part.startsWith('__') && part.endsWith('__') && part.length > 4) {
      return (
        <u key={idx} style={{ textUnderlineOffset: '3px', fontWeight: 700 }}>
          {part.slice(2, -2)}
        </u>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}
