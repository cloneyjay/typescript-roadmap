// Toggle topic open/close
function toggleTopic(header) {
  const body = header.nextElementSibling;
  const toggle = header.querySelector('.topic-toggle');
  body.classList.toggle('open');
  toggle.classList.toggle('open');
}

// Toggle sidebar level
function toggleSidebar(el) {
  const list = el.nextElementSibling;
  el.classList.toggle('collapsed');
  list.classList.toggle('collapsed');
}

// Expand all for a level
document.querySelectorAll('.expand-all').forEach(btn => {
  btn.addEventListener('click', () => {
    const level = btn.dataset.level;
    const section = btn.closest('.level-header');
    let el = section.nextElementSibling;
    let allOpen = true;
    const topics = [];
    while (el && el.classList.contains('topic')) {
      topics.push(el);
      if (!el.querySelector('.topic-body').classList.contains('open')) allOpen = false;
      el = el.nextElementSibling;
    }
    topics.forEach(t => {
      const body = t.querySelector('.topic-body');
      const toggle = t.querySelector('.topic-toggle');
      if (allOpen) {
        body.classList.remove('open');
        toggle.classList.remove('open');
      } else {
        body.classList.add('open');
        toggle.classList.add('open');
      }
    });
    btn.textContent = allOpen ? 'Expand All ▼' : 'Collapse All ▲';
  });
});

// Scroll spy for sidebar
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      document.querySelectorAll('.sidebar-topics a').forEach(a => a.classList.remove('active'));
      const link = document.querySelector(`.sidebar-topics a[href="#${entry.target.id}"]`);
      if (link) link.classList.add('active');
    }
  });
}, { rootMargin: '-80px 0px -70% 0px' });

document.querySelectorAll('.topic').forEach(t => observer.observe(t));

// Back to top visibility
window.addEventListener('scroll', () => {
  document.getElementById('backToTop').classList.toggle('visible', window.scrollY > 600);
});

// Close mobile sidebar on link click
document.querySelectorAll('.sidebar-topics a').forEach(a => {
  a.addEventListener('click', () => {
    if (window.innerWidth <= 900) {
      document.getElementById('sidebar').classList.remove('open');
    }
  });
});

/* ═════════════════════════════════════════════════
   SYNTAX HIGHLIGHTING ENGINE
   ═════════════════════════════════════════════════ */
(function highlightAll() {
  const KEYWORDS = new Set([
    'const','let','var','function','return','if','else','switch','case','default',
    'for','while','do','break','continue','throw','try','catch','finally',
    'import','export','from','as','of','in','new','typeof','instanceof',
    'class','extends','implements','interface','type','enum','namespace',
    'declare','module','abstract','readonly','async','await','yield',
    'static','public','private','protected','override','get','set',
    'super','this','void','delete','keyof','infer','is','asserts','satisfies',
    'with','using'
  ]);
  const TYPES = new Set([
    'string','number','boolean','void','never','unknown','any','null',
    'undefined','object','symbol','bigint','Array','Promise','Record',
    'Map','Set','Date','RegExp','Function','Error','ReadonlyArray',
    'Partial','Required','Readonly','Pick','Omit','Exclude','Extract',
    'NonNullable','ReturnType','Parameters','InstanceType','Awaited',
    'Capitalize','Uppercase','Lowercase','Uncapitalize'
  ]);

  function escSpan(cls, text) {
    return '<span class="' + cls + '">' + text + '</span>';
  }

  function highlightTS(raw) {
    // Tokenize using regex — order matters
    const tokenPattern = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:[^`\\]|\\[\s\S])*`)|('(?:[^'\\]|\\[\s\S])*'|"(?:[^"\\]|\\[\s\S])*")|(@\w+)|(\b\d+(?:\.\d+)?\b)|(\b(?:true|false)\b)|(\b[A-Z][A-Za-z0-9_]*\b)|(\b[a-zA-Z_$][a-zA-Z0-9_$]*\b(?=\s*\())|(\b[a-zA-Z_$][a-zA-Z0-9_$]*\b)|([{}()\[\];:,.])|([=!<>+\-*\/%&|^~?]+)|(\S)/g;
    let result = '';
    let lastIdx = 0;
    let m;
    while ((m = tokenPattern.exec(raw)) !== null) {
      // Preserve whitespace/newlines between tokens
      if (m.index > lastIdx) {
        result += raw.substring(lastIdx, m.index);
      }
      lastIdx = m.index + m[0].length;
      const [ , comment, tmpl, str, dec, num, bool, upper, fnCall, ident, punc, op, other] = m;
      if (comment)      result += escSpan('cmt', comment);
      else if (tmpl)    result += escSpan('str', tmpl);
      else if (str)     result += escSpan('str', str);
      else if (dec)     result += escSpan('dec', dec);
      else if (num)     result += escSpan('num', num);
      else if (bool)    result += escSpan('bool', bool);
      else if (upper) {
        if (TYPES.has(upper)) result += escSpan('type', upper);
        else                  result += escSpan('iface', upper);
      }
      else if (fnCall) {
        if (KEYWORDS.has(fnCall))     result += escSpan('kw', fnCall);
        else                          result += escSpan('fn', fnCall);
      }
      else if (ident) {
        if (KEYWORDS.has(ident))      result += escSpan('kw', ident);
        else if (TYPES.has(ident))    result += escSpan('type', ident);
        else                          result += escSpan('prop', ident);
      }
      else if (punc)   result += escSpan('punc', punc);
      else if (op)     result += escSpan('op', op);
      else if (other)  result += other;
    }
    // Preserve any trailing whitespace
    if (lastIdx < raw.length) {
      result += raw.substring(lastIdx);
    }
    return result;
  }

  document.querySelectorAll('pre.code code').forEach(block => {
    const raw = block.textContent;
    // Skip non-code blocks (like shell commands that start with # or $)
    const lines = raw.trim().split('\n');
    const firstLine = lines[0].trim();
    const isShell = /^(\$|#\s|#!|\/\/\s*@|npm |npx |pnpm |yarn |tsc |\.ts )/.test(firstLine)
                    && !lines.some(l => /\b(function|const|let|var|interface|type |class |import |export )/.test(l));
    if (isShell) return; // don't highlight shell/config blocks
    block.innerHTML = highlightTS(raw);
  });
})();

/* ═════════════════════════════════════════════════
   COPY BUTTON ON ALL CODE BLOCKS + FILE HEADER
   ═════════════════════════════════════════════════ */
(function addCodeHeaders() {
  let fileCounter = 0;
  document.querySelectorAll('pre.code').forEach(pre => {
    const codeEl = pre.querySelector('code');
    const raw = codeEl ? codeEl.textContent.trim() : pre.textContent.trim();
    const firstLine = raw.split('\n')[0].trim();

    // Detect if it's a shell/config block
    const isShell = /^(\$|#\s|#!|npm |npx |pnpm |yarn |tsc |node |\.ts )/.test(firstLine)
                    && !raw.split('\n').some(l => /\b(function|const|let|var|interface|type |class |import |export )/.test(l));

    // Determine language and filename
    let lang, filename;
    if (isShell) {
      lang = 'SHELL';
      filename = 'terminal';
    } else if (/^\{/.test(firstLine) && raw.includes('"compilerOptions"')) {
      lang = 'JSON';
      filename = 'tsconfig.json';
    } else {
      lang = 'TS';
      fileCounter++;
      filename = 'example-' + fileCounter + '.ts';
    }

    // Count lines for line numbers
    const lineCount = raw.split('\n').length;
    let lnHTML = '';
    for (let i = 1; i <= lineCount; i++) lnHTML += '<span>' + i + '</span>';

    // Wrap existing code content
    const codeContent = document.createElement('div');
    codeContent.className = 'code-content';
    while (pre.firstChild) codeContent.appendChild(pre.firstChild);

    const lineNums = document.createElement('div');
    lineNums.className = 'line-numbers';
    lineNums.innerHTML = lnHTML;

    const codeBody = document.createElement('div');
    codeBody.className = 'code-body';
    codeBody.appendChild(lineNums);
    codeBody.appendChild(codeContent);
    
    // Build header with window dots
    const header = document.createElement('div');
    header.className = 'code-header';
    header.innerHTML = '<span class="code-dots"><span></span><span></span><span></span></span>' +
      '<span class="code-filename">' + filename + '</span>' +
      '<span class="code-header-actions">' +
        '<span class="code-lang-badge">' + lang + '</span>' +
        '<button class="copy-btn">copy</button>' +
      '</span>';

    pre.appendChild(header);
    pre.appendChild(codeBody);

    // Copy button logic
    const btn = header.querySelector('.copy-btn');
    btn.addEventListener('click', () => {
      const code = codeContent.querySelector('code');
      const text = code ? code.textContent : codeContent.textContent;
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = 'copied!';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = 'copy';
          btn.classList.remove('copied');
        }, 2000);
      });
    });
  });
})();

/* ═════════════════════════════════════════════════
   PROJECT CHECKLISTS — Interactive + localStorage
   ═════════════════════════════════════════════════ */
(function initChecklists() {
  const STORAGE_KEY = 'ts-roadmap-projects';

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function updateProgress(card) {
    const items = card.querySelectorAll('.project-checklist li');
    const done  = card.querySelectorAll('.project-checklist li.done').length;
    const total = items.length;
    const progText = card.querySelector('.prog-text');
    const progFill = card.querySelector('.project-progress-fill');
    if (progText) progText.textContent = done + ' / ' + total;
    if (progFill) progFill.style.width = (total ? (done / total * 100) : 0) + '%';
  }

  const state = loadState();

  document.querySelectorAll('.project-card').forEach(card => {
    const projectId = card.dataset.project;
    if (!projectId) return;
    const projectState = state[projectId] || {};

    card.querySelectorAll('.project-checklist li').forEach(li => {
      const taskId = li.dataset.task;
      if (projectState[taskId]) li.classList.add('done');

      li.addEventListener('click', () => {
        li.classList.toggle('done');
        const st = loadState();
        if (!st[projectId]) st[projectId] = {};
        st[projectId][taskId] = li.classList.contains('done');
        saveState(st);
        updateProgress(card);
      });
    });

    updateProgress(card);
  });
})();
