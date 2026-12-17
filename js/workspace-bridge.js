(function () {
  'use strict';
  const SEL = ['rich-textarea .ql-editor', 'div[contenteditable="true"]', 'textarea'];
  function editor() { for (const s of SEL) { const candidates=[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length && !e.closest('[aria-hidden="true"]')); if(candidates.length)return candidates[candidates.length-1]; } return null; }
  function insert(text) {
    const e = editor(); if (!e) return {ok:false,error:'表示中の Gemini 入力欄が見つかりません'};
    e.focus();
    if (e instanceof HTMLTextAreaElement) {
      const start = e.selectionStart, end = e.selectionEnd;
      e.setRangeText(text, start, end, 'end');
      e.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    } else {
      const selection=window.getSelection();
      const range=document.createRange(); range.selectNodeContents(e); range.collapse(false);
      selection.removeAllRanges(); selection.addRange(range);
      const before=e.innerText;
      document.execCommand('insertText', false, text);
      if(e.innerText===before) return {ok:false,error:'入力欄への挿入に失敗しました'};
      e.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }
    return {ok:true};
  }
  function canvases() {
    const roots = [...document.querySelectorAll('inline-preview')]
      .filter(e => e.getClientRects().length && !e.closest('[aria-hidden="true"]'));
    return [...new Set(roots)].map((root, index) => {
      const monaco = root.querySelector('xap-code-editor .monaco-editor .view-lines');
      const editor = root.querySelector('[aria-label="Canvas エディタ"], .immersive-editor [contenteditable="true"], textarea, pre, code');
      const text = (monaco
        ? [...monaco.querySelectorAll('.view-line')].map(line => line.innerText.replace(/\u00a0/g, ' ')).join('\n')
        : editor?.innerText ?? editor?.value ?? '').trim();
      if (!text || /"privacy"\s*:\s*\{[\s\S]*"usageStatisticsEnabled"/.test(text)) return null;
      return { id: String(index), title: root.querySelector('.title-container .title')?.innerText?.trim() || root.querySelector('h1,h2,[role="heading"]')?.innerText?.trim() || `Canvas ${index + 1}`, text };
    }).filter(Boolean);
  }
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (m.type === 'workspace-insert') { try { reply(insert(m.text)); } catch(e) { reply({ok:false,error:e.message}); } }
    if (m.type === 'workspace-list-canvases') reply({ version: 2, canvases: canvases() });
    if (m.type === 'workspace-get-canvas') {
      const canvas = canvases().find(x => x.id === m.id);
      reply(canvas ? { canvas } : { error: 'Canvas が見つかりません。一覧を更新してください。' });
    }
  });
})();
