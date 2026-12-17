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
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (m.type === 'workspace-insert') { try { reply(insert(m.text)); } catch(e) { reply({ok:false,error:e.message}); } }
    if (m.type === 'workspace-get-output') {
      const canvas = document.querySelector('canvas-artifact, [data-test-id*="canvas"], .artifact-container');
      const code = [...document.querySelectorAll('code-block pre, code-block code')].pop();
      reply({ text: (canvas || code)?.innerText || '' });
    }
  });
})();
