import DOMPurify from 'dompurify';

// The agent's answers can carry Markdown. A small renderer for what a chat answer uses (headings, lists,
// bold, italics, code, links), on escaped text, and DOMPurify over the result: no HTML from the model
// gets through.

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (s) =>
    s
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/__([^_]+)__/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

export const renderMarkdown = (text) => {
    const lines = escape(String(text || '')).split('\n');
    const out = [];
    let list = null; // 'ul' | 'ol'
    let para = [];
    let code = null;

    const flushPara = () => {
        if (para.length) out.push(`<p>${inline(para.join('<br>'))}</p>`);
        para = [];
    };
    const closeList = () => {
        if (list) out.push(`</${list}>`);
        list = null;
    };

    lines.forEach((raw) => {
        if (code !== null) {
            if (/^```/.test(raw.trim())) {
                out.push(`<pre><code>${code.join('\n')}</code></pre>`);
                code = null;
            } else code.push(raw);
            return;
        }
        const line = raw.trimEnd();
        if (/^```/.test(line.trim())) {
            flushPara();
            closeList();
            code = [];
            return;
        }
        const heading = line.match(/^(#{1,6})\s+(.*)$/);
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
        if (!line.trim()) {
            flushPara();
            closeList();
        } else if (heading) {
            flushPara();
            closeList();
            const level = Math.min(heading[1].length + 2, 6);
            out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
        } else if (bullet || numbered) {
            flushPara();
            const kind = bullet ? 'ul' : 'ol';
            if (list !== kind) {
                closeList();
                out.push(`<${kind}>`);
                list = kind;
            }
            out.push(`<li>${inline((bullet || numbered)[1])}</li>`);
        } else {
            closeList();
            para.push(line);
        }
    });
    if (code !== null) out.push(`<pre><code>${code.join('\n')}</code></pre>`);
    flushPara();
    closeList();

    const html = out.join('');
    if (typeof window === 'undefined') return html;
    return DOMPurify.sanitize(html, { ADD_ATTR: ['target', 'rel'] });
};
