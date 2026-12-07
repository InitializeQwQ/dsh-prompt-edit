window.__ModuleLoader__.load({
  id: 'dsh-prompt-edit',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    // The shipped action strip gets its hover bubble from the shared primitives.
    // That package is part of the page's module table; when a deployment does not
    // expose it, the local themed bubble below takes over.
    let Tooltip = null;
    let writeClipboard = null;
    let IconCopyHost = null;
    let IconCheckHost = null;
    try {
      const primitives = require('@deepseek-ai/dsh-client-ui-primitives');
      if (primitives !== null && typeof primitives === 'object') {
        if (typeof primitives.Tooltip === 'function') Tooltip = primitives.Tooltip;
        if (typeof primitives.writeClipboard === 'function') writeClipboard = primitives.writeClipboard;
        if (typeof primitives.IconCopyOutlineRegular === 'function') IconCopyHost = primitives.IconCopyOutlineRegular;
        if (typeof primitives.IconCheckOutlineRegular === 'function') IconCheckHost = primitives.IconCheckOutlineRegular;
      }
    } catch {
      Tooltip = null;
      writeClipboard = null;
      IconCopyHost = null;
      IconCheckHost = null;
    }

    /** Wrap one control in the host tooltip, or in the themed bubble when it is absent. */
    function withTooltip(label, button) {
      if (Tooltip !== null) return h(Tooltip, { label, side: 'bottom' }, button);
      return h('span', { className: 'dsh-pe__tip', 'data-tip': label }, button);
    }
    const NS = 'prompt-edit';
    const USER_SLOT = 'conversation.chat.node';

    const zh = {
      'action.edit': '编辑消息',
      'action.tooltip': '编辑消息',
      'action.copy': '复制',
      'action.copied': '已复制',
      'clock.md': '{m}月{d}日',
      'clock.ymd': '{y}年{m}月{d}日',
      'editor.description': '发送后将从这条消息重新生成，原对话会移至「已归档」。',
      'editor.attachments': '同时带上原消息的 {count} 个附件。',
      'editor.placeholder': '输入修改后的消息…',
      'editor.cancel': '取消',
      'editor.submit': '发送',
      'editor.submitting': '正在发送…',
      'editor.resolving': '正在加载上一轮…',
      'error.fork': '创建分支失败：{message}',
      'error.prompt': '发送修改后的消息失败：{message}',
      'error.boundary': '暂时找不到这条消息之前的位置，请重试或先向上滚动加载更早的对话。',
      'error.unknown': '未知错误',
    };

    const en = {
      'action.edit': 'Edit message',
      'action.tooltip': 'Edit message',
      'action.copy': 'Copy',
      'action.copied': 'Copied',
      'clock.md': '{m}/{d}',
      'clock.ymd': '{y}-{m}-{d}',
      'editor.description': 'Sending regenerates from this message and moves the original conversation to Archived.',
      'editor.attachments': 'Attachments carried over from the original message: {count}.',
      'editor.placeholder': 'Type the revised message…',
      'editor.cancel': 'Cancel',
      'editor.submit': 'Send',
      'editor.submitting': 'Sending…',
      'editor.resolving': 'Loading the previous turn…',
      'error.fork': 'Could not branch the conversation: {message}',
      'error.prompt': 'Could not send the revised message: {message}',
      'error.boundary':
        'The point before this message is not loaded yet. Try again, or scroll up to load earlier turns.',
      'error.unknown': 'Unknown error',
    };

    /*
     * The tail entry reuses the host's own reveal contract: `data-actions-reveal`
     * is "always" on the latest response-ending turn and "hover" elsewhere.
     */
    const STYLE = `
.dsh-pe__userRow{display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:100%}
.dsh-pe__userRow:focus,.dsh-pe__userRow:focus-visible{outline:none}
.dsh-pe__userActions{display:flex;align-items:center;gap:8px;height:calc(28px + var(--dsh-content-font-delta,0px))}
.dsh-pe__fallback{max-width:100%;padding:10px 16px;border-radius:var(--dsw-radius-xl);background:var(--dsw-specific-bubble);color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word}
.dsh-pe__userTime{font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-tertiary);white-space:nowrap;padding-right:12px}
.dsh-pe__tip{position:relative;display:inline-flex}
.dsh-pe__tip::after{content:attr(data-tip);position:absolute;top:calc(100% + 6px);right:0;z-index:20;padding:4px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-size:12px;line-height:16px;white-space:nowrap;box-shadow:0 8px 24px color-mix(in srgb,var(--dsw-alias-label-primary) 16%,transparent);opacity:0;pointer-events:none;transition:opacity .12s ease}
.dsh-pe__tip:hover::after,.dsh-pe__tip:focus-within::after{opacity:1}
.dsh-pe__iconBtn{width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px));display:inline-flex;align-items:center;justify-content:center;padding:6px;border:0;border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 80ms ease,color 80ms ease}
.dsh-pe__iconBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.dsh-pe__iconBtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.dsh-pe__iconBtn svg{width:calc(15px + var(--dsh-content-font-delta,0px));height:calc(15px + var(--dsh-content-font-delta,0px))}
.dsh-pe__editor {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-specific-bubble, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
}
.dsh-pe__editor:focus-within { border-color: var(--dsw-alias-border-l3); }
.dsh-pe__textarea {
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-height: min(45vh, calc(2lh + 4px));
  max-height: 45vh;
  field-sizing: content;
  resize: none;
  padding: 2px 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: var(--dsh-content-font-size, 14px);
  line-height: 1.55;
}
.dsh-pe__textarea:focus { outline: none; }
.dsh-pe__footer { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; }
.dsh-pe__note, .dsh-pe__error { margin: 0; font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
.dsh-pe__note { flex: 1 1 16em; color: var(--dsw-alias-label-secondary); }
.dsh-pe__error { color: var(--dsw-alias-state-error-primary); white-space: pre-wrap; }
.dsh-pe__editorActions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-inline-start: auto; }
.dsh-pe__button{display:inline-flex;align-items:center;justify-content:center;min-height:32px;padding:0 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xl, 16px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer}
.dsh-pe__button:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}
.dsh-pe__button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-pe__button:disabled{opacity:.55;cursor:default}
.dsh-pe__button--primary{border-color:transparent;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground)}
.dsh-pe__button--primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);filter:brightness(1.08)}
.dsh-pe__spinner{display:inline-block;width:12px;height:12px;margin-right:6px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:dsh-pe-spin .8s linear infinite}
@keyframes dsh-pe-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.dsh-pe__iconBtn{transition:none}.dsh-pe__spinner{animation:none}}
`;

    /** Read a localized template's `{name}` placeholders. */
    function format(template, values) {
      return String(template).replace(/\{(\w+)\}/g, (match, key) =>
        Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
      );
    }

    /** Concatenate the text blocks of one user prompt. */
    function promptText(content) {
      if (!Array.isArray(content)) return '';
      const parts = [];
      for (const block of content) {
        if (block !== null && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string') {
          parts.push(block.text);
        }
      }
      return parts.join('\n');
    }

    /** Attachment references of one prompt, in their original order. */
    function promptAttachments(content) {
      const images = [];
      const files = [];
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block === null || typeof block !== 'object') continue;
          if (block.type === 'image' && block.attachment !== undefined) images.push(block.attachment);
          else if (block.type === 'file' && block.attachment !== undefined) files.push(block.attachment);
        }
      }
      return { images, files };
    }

    /** Total attachment count of one prompt content list. */
    function attachmentCount(content) {
      const { images, files } = promptAttachments(content);
      return images.length + files.length;
    }

    /**
     * Model selection one Session is currently using, as the composer's model
     * seat shows it. A fork copies history but not the Session-local selection,
     * so the child would fall back to the default route and effort.
     * @param ctx - client plugin context.
     * @param sessionId - Session whose selection is read.
     * @returns the recorded provider/model/effort, or null when unavailable.
     */
    function currentModelSelection(ctx, sessionId) {
      const usable = (candidate) => (
        candidate !== null
        && typeof candidate === 'object'
        && typeof candidate.provider === 'string'
        && typeof candidate.model === 'string'
      );
      // Preferred: the shared per-session directory the model seat renders from.
      try {
        const directory = ctx.get('modelDirectories')?.directoryFor?.(sessionId);
        const current = directory?.store?.getSnapshot?.()?.current;
        if (usable(current)) return current;
      } catch {
        /* a session without a retained scope falls back to the projection */
      }
      // Fallback: the durable selection projection itself.
      try {
        const value = ctx.sessions.binding(sessionId)?.session?.projections?.faceOf?.('modelSelection')?.getSnapshot?.();
        const recorded = value?.next ?? value?.pending ?? value?.lastUsed;
        if (usable(recorded)) return recorded;
      } catch {
        /* no projection face: leave the child on its default */
      }
      return null;
    }

    /** Authenticated host route the bundle's Host half registers for file adoption. */
    const ADOPT_PATH = '/api/prompt-edit';

    /**
     * Re-attach the original prompt's images and files to the rewritten prompt.
     *
     * Images are durable references in the session log, so the Session attachment
     * route returns their bytes and the prompt carries them inline again; the same
     * stored object is referenced, not a copy. Generic files are stored verbatim on
     * the Host and cannot be read from the page, so the Host half turns each stored
     * object into a fresh upload receipt for the child Session and the prompt cites
     * those receipts, exactly like a file attached in the composer.
     * @param ctx - client plugin context.
     * @param sourceSessionId - Session whose log holds the references.
     * @param childId - Session that will receive the rewritten prompt.
     * @param attachments - image and file references of the original prompt.
     * @returns the leading content parts plus how many references were dropped.
     */
    async function carryAttachments(ctx, sourceSessionId, childId, { images, files }) {
      const parts = [];
      let dropped = 0;

      for (const attachment of images) {
        try {
          const result = await ctx.remote.session.attachment({ sessionId: sourceSessionId, attachment });
          if (result === null || result === undefined || result.ok !== true) {
            dropped += 1;
            continue;
          }
          const mediaType = result.value?.attachment?.mediaType ?? attachment.mediaType;
          const data = result.value?.data;
          if (typeof mediaType !== 'string' || typeof data !== 'string' || data === '') {
            dropped += 1;
            continue;
          }
          parts.push({
            type: 'image',
            mediaType,
            data,
            ...(typeof attachment.name === 'string' && attachment.name !== '' ? { name: attachment.name } : {}),
          });
        } catch {
          dropped += 1;
        }
      }

      if (files.length > 0) {
        const receipts = new Map();
        try {
          const response = await fetch(ADOPT_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId: childId, files }),
          });
          const payload = response.ok ? await response.json() : null;
          if (payload !== null && payload.ok === true && Array.isArray(payload.receipts)) {
            for (const entry of payload.receipts) {
              if (typeof entry?.attachmentId === 'string' && typeof entry?.receiptId === 'string') {
                receipts.set(entry.attachmentId, entry.receiptId);
              }
            }
          } else {
            console.warn('[prompt-edit] the file adoption route refused the request', response.status, payload);
          }
        } catch (cause) {
          /* a disabled Host half leaves the text intact; files are counted as dropped */
          console.warn('[prompt-edit] the file adoption route is unreachable', cause);
        }
        for (const attachment of files) {
          const receiptId = receipts.get(String(attachment.attachmentId));
          if (receiptId === undefined) {
            dropped += 1;
            continue;
          }
          parts.push({ type: 'file', receiptId });
        }
      }

      return { parts, dropped };
    }

    /** Read a human-facing message out of an unknown failure. */
    function describeError(error) {
      if (error !== null && typeof error === 'object' && typeof error.message === 'string' && error.message !== '') {
        return error.message;
      }
      if (typeof error === 'string' && error !== '') return error;
      return '';
    }

    function newRequestId() {
      try {
        return window.crypto.randomUUID();
      } catch {
        return `prompt-edit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      }
    }

    function clientTimeZone() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      } catch {
        return 'UTC';
      }
    }

    /** First durable user prompt of one Turn, or null for other trigger kinds. */
    function firstUserNode(snapshot, turn) {
      if (typeof turn !== 'number' || !Number.isFinite(turn)) return null;
      const locations = snapshot?.locations;
      const nodes = snapshot?.nodes;
      if (locations === undefined || nodes === undefined) return null;
      for (const key of locations.getTurn(turn)) {
        const node = nodes.get(key);
        if (node === undefined || node.kind !== 'user' || !Array.isArray(node.data?.content)) continue;
        // Runtime context, skill catalogs, and time snapshots also arrive as
        // user-role messages; only a real human prompt may be edited.
        const source = node.data?.source;
        if (source !== null && typeof source === 'object' && typeof source.kind === 'string' && source.kind !== 'user') {
          continue;
        }
        return node;
      }
      return null;
    }

    /** Read the inclusive fork boundary that ends the Turn before `turn`. */
    function readPreviousEnd(target, turn) {
      const snapshot = target.getSnapshot();
      const previous = snapshot?.timeline?.turns?.get(turn - 1);
      const seq = previous?.end?.seq;
      return typeof seq === 'number' && seq >= 0 ? seq : null;
    }

    /** Resolve once the previous Turn's end lands in the loaded window, or on timeout. */
    function waitForPreviousEnd(target, turn, timeoutMs) {
      return new Promise((resolve) => {
        let settled = false;
        let unsubscribe = () => {};
        let timer = null;
        const read = () => readPreviousEnd(target, turn);
        const finish = (value) => {
          if (settled) return;
          settled = true;
          if (timer !== null) clearTimeout(timer);
          try {
            unsubscribe();
          } catch {
            /* subscription already gone */
          }
          resolve(value);
        };
        timer = setTimeout(() => finish(read()), timeoutMs);
        const check = () => {
          const value = read();
          if (value !== null) finish(value);
        };
        try {
          unsubscribe = target.subscribe(check);
        } catch {
          finish(read());
          return;
        }
        check();
      });
    }

    /**
     * Make the Turn before `turn` part of the loaded history window.
     *
     * The fork has to stop before the edited prompt was enqueued, so the child
     * never inherits the original message. The only safe client-visible point is
     * the previous Turn's `turn/end`; while history paging has not loaded it,
     * jump-load through this Turn's start and wait for the Chat timeline to
     * publish that Turn.
     */
    async function revealPreviousTurn(ctx, sessionId, turn, turnStartSeq) {
      try {
        const binding = ctx.sessions.binding(sessionId);
        if (binding === undefined) return null;
        const target = ctx.uiConversation.binding(binding).target('chat');
        const immediate = readPreviousEnd(target, turn);
        if (immediate !== null) return immediate;
        const session = binding.session;
        if (
          session !== undefined &&
          typeof session.loadThrough === 'function' &&
          typeof turnStartSeq === 'number' &&
          turnStartSeq > 0 &&
          session.hasMore === true
        ) {
          // One page before this Turn's start; prepends are Turn-aligned, so the
          // previous Turn arrives whole.
          await session.loadThrough(turnStartSeq - 1);
        }
        return await waitForPreviousEnd(target, turn, 8000);
      } catch {
        return null;
      }
    }

    /** Keep the active draft and submission alive when the chat virtualizes its row. */
    function createEditorStore(ctx) {
      let request = null;
      const listeners = new Set();
      const set = (next) => {
        request = next;
        for (const listener of [...listeners]) listener();
        return next;
      };
      return {
        subscribe(listener) {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        get() {
          return request;
        },
        set,
        discard() {
          if (request === null) return true;
          if (request.status === 'sending') return false;
          const childId = request.childId;
          set(null);
          if (childId !== undefined) {
            // An attempt may have forked before sending failed.
            try {
              void Promise.resolve(ctx.uiWorkspace.archiveSession(childId, { stopActivity: true })).catch(() => {});
            } catch {
              /* best-effort cleanup */
            }
          }
          return true;
        },
      };
    }

    // Keep the pencil in step with the host's regular copy glyph and the local fallback.
    const HOST_COPY_STROKE_WIDTH = 1;
    const FALLBACK_COPY_STROKE_WIDTH = 1.5;

    /** Pencil with a short underline, adapted from deepseek-ai/chat-demo's IconEditOutline16. */
    function PencilIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: IconCopyHost === null ? FALLBACK_COPY_STROKE_WIDTH : HOST_COPY_STROKE_WIDTH,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', {
          d: 'M1.2 14.25 1.99 11.2Q2.31 9.87 2.89 9.28L9.55 2.63C10.72 1.46 11.64 1.46 12.81 2.63S13.98 4.73 12.81 5.9L6.16 12.55Q5.57 13.13 4.24 13.67Z',
        }),
        h('path', { d: 'm8.96 4.22 2.27 2.27M8.55 14.13h6.24' }),
      );
    }

    /** Split one durable prompt into the bubble text, its attachments, and extra blocks. */
    function contentParts(content) {
      const texts = [];
      const attachments = [];
      const rest = [];
      for (const block of Array.isArray(content) ? content : []) {
        if (block !== null && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string') {
          texts.push(block.text);
        } else if (block !== null && typeof block === 'object' && block.type === 'image' && block.attachment !== undefined) {
          attachments.push({ type: 'image', image: { attachment: block.attachment } });
        } else if (block !== null && typeof block === 'object' && block.type === 'file' && block.attachment !== undefined) {
          attachments.push({ type: 'file', file: block.attachment });
        } else {
          rest.push(block);
        }
      }
      return { text: texts.join(''), attachments, rest };
    }

    /** Turn whose durable range covers one event sequence. */
    function turnOfSeq(snapshot, seq) {
      if (typeof seq !== 'number') return null;
      const turns = snapshot?.timeline?.turns;
      if (!(turns instanceof Map)) return null;
      for (const [turn, state] of turns) {
        const start = state?.start?.seq;
        if (typeof start !== 'number' || seq < start) continue;
        const end = state?.end?.seq;
        if (typeof end === 'number' && seq > end) continue;
        return turn;
      }
      return null;
    }

    /** Zero-padded two digits, as the host transcript clock writes them. */
    function pad2(value) {
      return String(value).padStart(2, '0');
    }

    /** Local midnight of one instant, used to re-render the clock across days. */
    function startOfLocalDay(ms) {
      const date = new Date(ms);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    }

    /** Milliseconds until the next local midnight. */
    function msUntilNextLocalMidnight(ms) {
      const next = new Date(ms);
      next.setHours(24, 0, 0, 0);
      return Math.max(next.getTime() - ms, 1);
    }

    /**
     * Clock label of one durable message time, identical to the host transcript:
     * today shows HH:mm, an earlier day of this year shows the localized month and
     * day, and an earlier year shows the localized full date.
     * @param time - durable message time in epoch milliseconds.
     * @param t - dictionary bound to this plugin's namespace.
     * @param today - local midnight of the day the label is rendered for.
     */
    function formatClock(time, t, today) {
      if (typeof time !== 'number' || !Number.isFinite(time)) return '';
      const date = new Date(time);
      const now = new Date(typeof today === 'number' && Number.isFinite(today) ? today : Date.now());
      const clock = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
      if (
        date.getFullYear() === now.getFullYear()
        && date.getMonth() === now.getMonth()
        && date.getDate() === now.getDate()
      ) {
        return clock;
      }
      const params = { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
      const stamp = format(
        date.getFullYear() === now.getFullYear() ? t('clock.md') : t('clock.ymd'),
        params,
      );
      return `${stamp} ${clock}`;
    }

    /** Two overlapping sheets, matching the host's copy glyph weight. */
    function CopyIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: FALLBACK_COPY_STROKE_WIDTH,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 5.6, y: 5.6, width: 8, height: 8, rx: 1.6 }),
        h('path', { d: 'M10.4 5.6V4a1.6 1.6 0 0 0-1.6-1.6H4A1.6 1.6 0 0 0 2.4 4v4.8A1.6 1.6 0 0 0 4 10.4h1.6' }),
      );
    }

    /** Check mark the host swaps in for one second after a successful copy. */
    function CheckIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'm3 8.4 3.2 3.2L13 4.6' }),
      );
    }

    /**
     * Durable user row carrying the edit affordance beside copy.
     *
     * The shipped row renders its action strip inline and exposes no seat inside
     * it, so this entry owns the `user` key and uses the host's content factory
     * for the bubble when the row is not being edited.
     */
    function createUserRow(ctx, store) {
      const InlineEditor = createInlineEditor(ctx, store);
      return function PromptEditUserRow({ node, renderFactorySlot, loadImage, t, useChat, useAccess, sessionId }) {
        const data = node.data;
        const seq = data?.seq;
        const rowRef = React.useRef(null);
        const getRequest = React.useCallback(() => {
          const request = store.get();
          return request !== null && request.sessionId === sessionId && request.seq === seq ? request : null;
        }, [sessionId, seq]);
        const request = React.useSyncExternalStore(store.subscribe, getRequest, getRequest);
        const turnNo = useChat(React.useCallback((snapshot) => turnOfSeq(snapshot, seq), [seq]));
        const editable = useChat(
          React.useCallback(
            (snapshot) => {
              if (turnNo === null) return false;
              const state = snapshot.timeline.turns.get(turnNo);
              if (state === undefined || state.status !== 'closed') return false;
              const first = firstUserNode(snapshot, turnNo);
              return first !== null && first !== undefined && first.data?.seq === seq;
            },
            [seq, turnNo],
          ),
        );
        const startSeq = useChat(
          React.useCallback(
            (snapshot) => {
              if (turnNo === null) return -1;
              const start = snapshot.timeline.turns.get(turnNo)?.start;
              return typeof start?.seq === 'number' ? start.seq : -1;
            },
            [turnNo],
          ),
        );
        const boundary = useChat(
          React.useCallback(
            (snapshot) => {
              if (turnNo === null || turnNo <= 1) return 0;
              const previous = snapshot.timeline.turns.get(turnNo - 1);
              const seqBefore = previous?.end?.seq;
              return typeof seqBefore === 'number' ? seqBefore : -1;
            },
            [turnNo],
          ),
        );
        const forkAllowed = useAccess('session/fork');
        const [copied, setCopied] = React.useState(false);
        const timerRef = React.useRef(null);
        const [today, setToday] = React.useState(() => startOfLocalDay(Date.now()));

        // Re-render at local midnight so an old message switches to the date form.
        React.useEffect(() => {
          let timer = null;
          const arm = () => {
            const now = Date.now();
            setToday(startOfLocalDay(now));
            timer = window.setTimeout(arm, msUntilNextLocalMidnight(now));
          };
          timer = window.setTimeout(arm, msUntilNextLocalMidnight(Date.now()));
          return () => {
            if (timer !== null) window.clearTimeout(timer);
          };
        }, []);

        const parts = React.useMemo(() => contentParts(data?.content), [data]);
        const prepared = React.useMemo(
          () => ({
            text: parts.text,
            attachments: parts.attachments,
            extraBlocks: parts.rest,
            ...(data?.referenceLabels === undefined ? {} : { referenceLabels: data.referenceLabels }),
          }),
          [data?.referenceLabels, parts],
        );
        const facts = React.useMemo(
          () => ({
            ...(data?.referenceLabels === undefined ? {} : { sessionLabels: data.referenceLabels }),
            ...(data?.skillNames === undefined ? {} : { skillNames: data.skillNames }),
          }),
          [data?.referenceLabels, data?.skillNames],
        );

        React.useEffect(
          () => () => {
            if (timerRef.current !== null) window.clearTimeout(timerRef.current);
          },
          [],
        );

        const copy = () => {
          let write;
          if (writeClipboard !== null) {
            write = writeClipboard(parts.text);
          } else if (typeof navigator === 'object' && navigator.clipboard !== undefined) {
            write = navigator.clipboard.writeText(parts.text);
          } else {
            return;
          }
          Promise.resolve(write).then(
            (ok) => {
              // writeClipboard reports false when the clipboard refused the write.
              if (ok === false) return;
              if (timerRef.current !== null) window.clearTimeout(timerRef.current);
              setCopied(true);
              timerRef.current = window.setTimeout(() => {
                timerRef.current = null;
                setCopied(false);
              }, 1000);
            },
            () => {},
          );
        };

        const open = () => {
          if (turnNo === null || !store.discard()) return;
          const turnStartSeq = startSeq >= 0 ? startSeq : null;
          store.set({
            sessionId,
            seq,
            value: promptText(data?.content),
            content: data?.content,
            attachments: attachmentCount(data?.content),
            boundary,
            resolveBoundary: () => revealPreviousTurn(ctx, sessionId, turnNo, turnStartSeq),
            status: 'editing',
            error: null,
          });
        };

        const rowProps = { ref: rowRef, className: 'dsh-pe__userRow', 'data-prompt-edit': 'user-row', tabIndex: -1 };
        if (request !== null) {
          return h('div', rowProps, h(InlineEditor, {
            request,
            t,
            onCancel: () => {
              if (store.discard()) rowRef.current?.focus({ preventScroll: true });
            },
          }));
        }

        let bubble;
        try {
          bubble =
            typeof renderFactorySlot === 'function'
              ? renderFactorySlot('conversation.chat.user.content', { content: prepared, loadImage, facts, interactive: true })
              : h('div', { className: 'dsh-pe__fallback' }, parts.text);
        } catch (error) {
          bubble = h('div', { className: 'dsh-pe__fallback' }, parts.text);
        }

        return h(
          'div',
          rowProps,
          bubble,
          h(
            'div',
            { className: 'dsh-pe__userActions' },
            h('span', { className: 'dsh-pe__userTime' }, formatClock(data?.time, t, today)),
            withTooltip(
              copied ? t('action.copied') : t('action.copy'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-pe__iconBtn',
                  'aria-label': copied ? t('action.copied') : t('action.copy'),
                  onClick: copy,
                },
                copied
                  ? IconCheckHost !== null
                    ? h(IconCheckHost)
                    : h(CheckIcon)
                  : IconCopyHost !== null
                    ? h(IconCopyHost)
                    : h(CopyIcon),
              ),
            ),
            editable && forkAllowed
              ? withTooltip(
                  t('action.tooltip'),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-pe__iconBtn',
                      'aria-label': t('action.edit'),
                      'data-prompt-edit': 'trigger',
                      onClick: open,
                    },
                    h(PencilIcon),
                  ),
                )
              : null,
          ),
        );
      };
    }

    async function submitEdit(ctx, store, request, t) {
      const nextText = request.value.trim();
      if (store.get() !== request || request.status !== 'editing' || nextText === '') return;

      if (request.boundary < 0) {
        request = store.set({ ...request, status: 'resolving', error: null });
        const boundary = await request.resolveBoundary();
        if (store.get() !== request) return;
        if (boundary === null) {
          store.set({ ...request, status: 'editing', error: t('error.boundary') });
          return;
        }
        request = { ...request, boundary };
      }

      request = store.set({ ...request, status: 'sending', error: null });
      const fail = (key, cause) => store.set({
        ...request,
        status: 'editing',
        error: format(t(key), { message: describeError(cause) || t('error.unknown') }),
      });

      let childId = request.childId;
      if (childId === undefined) {
        try {
          childId = await ctx.sessions.fork({
            sessionId: request.sessionId,
            atSeq: request.boundary,
            increaseTitle: false,
          });
          request = store.set({ ...request, childId });
        } catch (cause) {
          fail('error.fork', cause);
          return;
        }
      }

      // A fork copies events, not the Session-local model selection: carry the
      // provider, model, and reasoning effort so the rewrite runs the same route.
      const selection = currentModelSelection(ctx, request.sessionId);
      if (selection !== null) {
        try {
          await ctx.remote.session.selectModel({
            sessionId: childId,
            provider: selection.provider,
            model: selection.model,
            ...(typeof selection.reasoningEffort === 'string' && selection.reasoningEffort !== ''
              ? { reasoningEffort: selection.reasoningEffort }
              : {}),
          });
        } catch (cause) {
          console.warn('[prompt-edit] could not copy the model selection to the branch', cause);
        }
      }

      let content = [{ type: 'text', text: nextText }];
      const carried = promptAttachments(request.content);
      if (carried.images.length > 0 || carried.files.length > 0) {
        const transferred = await carryAttachments(ctx, request.sessionId, childId, carried);
        content = [...transferred.parts, ...content];
        if (transferred.dropped > 0) {
          console.warn(`[prompt-edit] ${transferred.dropped} attachment(s) could not be carried over`);
        }
      }

      try {
        const result = await ctx.remote.session.prompt({
          requestId: newRequestId(),
          sessionId: childId,
          mode: 'queue',
          content,
          clientTimeZone: clientTimeZone(),
        });
        if (result?.ok !== true) {
          fail('error.prompt', result?.error);
          return;
        }
      } catch (cause) {
        fail('error.prompt', cause);
        return;
      }

      // The session log is append-only. Archive the source once the revised
      // prompt is accepted so its original turns can still be recovered.
      try {
        await ctx.uiWorkspace.archiveSession(request.sessionId, { stopActivity: true });
      } catch {
        /* an archive refusal must not hide the branch that already answered */
      }
      store.set(null);
      ctx.uiWorkspace.openSession(childId);
    }

    function createInlineEditor(ctx, store) {
      return function PromptEditInlineEditor({ request, t, onCancel }) {
        const inputRef = React.useRef(null);
        const noteId = React.useId();
        const sending = request.status === 'sending';
        const resolving = request.status === 'resolving';
        const blocked = sending || resolving;

        React.useLayoutEffect(() => {
          const input = inputRef.current;
          input.focus({ preventScroll: true });
          const end = input.value.length;
          input.setSelectionRange(end, end);
        }, []);

        const submit = (event) => {
          event.preventDefault();
          event.stopPropagation();
          void submitEdit(ctx, store, request, t);
        };
        const onKeyDown = (event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onCancel();
          } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            submit(event);
          }
        };

        return h(
          'form',
          { className: 'dsh-pe__editor', 'data-prompt-edit': 'editor', onSubmit: submit, onKeyDown },
          h('textarea', {
            ref: inputRef,
            className: 'dsh-pe__textarea',
            'aria-label': t('action.edit'),
            'aria-describedby': noteId,
            value: request.value,
            readOnly: blocked,
            rows: 2,
            placeholder: t('editor.placeholder'),
            onChange: (event) => {
              store.set({ ...request, value: event.target.value, error: null });
            },
          }),
          request.error !== null
            ? h('p', { className: 'dsh-pe__error', role: 'alert' }, request.error)
            : null,
          h(
            'div',
            { className: 'dsh-pe__footer' },
            h(
              'p',
              { id: noteId, className: 'dsh-pe__note' },
              t('editor.description'),
              request.attachments > 0
                ? ' ' + format(t('editor.attachments'), { count: request.attachments })
                : null,
            ),
            h(
              'div',
              { className: 'dsh-pe__editorActions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-pe__button',
                  disabled: sending,
                  'aria-keyshortcuts': 'Escape',
                  onClick: onCancel,
                },
                t('editor.cancel'),
              ),
              h(
                'button',
                {
                  type: 'submit',
                  className: 'dsh-pe__button dsh-pe__button--primary',
                  disabled: blocked || request.value.trim() === '',
                  'aria-keyshortcuts': 'Meta+Enter Control+Enter',
                },
                sending || resolving
                  ? h('span', { className: 'dsh-pe__spinner', 'aria-hidden': true })
                  : null,
                t(sending ? 'editor.submitting' : resolving ? 'editor.resolving' : 'editor.submit'),
              ),
            ),
          ),
        );
      };
    }

    return {
      inject: ['slots', 'sessions', 'uiConversation', 'uiWorkspace', 'locale', 'remote', 'remote.session'],
      apply(ctx) {
        const store = createEditorStore(ctx);
        ctx.effect(() => {
          const tag = document.createElement('style');
          tag.dataset.plugin = 'dsh-prompt-edit';
          tag.textContent = STYLE;
          document.head.appendChild(tag);
          return () => {
            tag.remove();
          };
        }, 'dsh-prompt-edit: styles');
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-prompt-edit: dictionaries');
        ctx.slots.inject(USER_SLOT, () => {
          try {
            const dispose = ctx.slots.register(
              {
                name: USER_SLOT,
                key: 'user',
                locale: NS,
                priority: -1,
              },
              createUserRow(ctx, store),
            );
            return dispose;
          } catch {
            return () => {};
          }
        });
      },
    };
  },
});
