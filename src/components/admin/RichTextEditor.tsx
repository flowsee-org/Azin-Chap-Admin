'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, Link2, List, ListOrdered, LoaderCircle, Quote, Redo2, Undo2 } from 'lucide-react';
import { BASE_PATH } from '@/lib/assets';
import { sanitizeArticleHtml } from '@/lib/article-html';

interface RichTextEditorProps {
  label: string;
  value: string;
  onChange: (html: string) => void;
  dir?: 'rtl' | 'ltr';
  placeholder?: string;
  required?: boolean;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\w-]*(\s[^>]*)?>/i.test(value);
}

/** Plain-text legacy articles are turned into paragraphs so their line breaks survive editing. */
function toEditorHtml(value: string) {
  if (!value.trim()) return '';
  if (looksLikeHtml(value)) return sanitizeArticleHtml(value);
  return sanitizeArticleHtml(
    value
      .split(/\n{2,}/)
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
      .join(''),
  );
}

const TOOLBAR_BUTTON =
  'inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-slate-900 px-2 text-xs font-bold text-gray-700 dark:text-slate-200 transition hover:border-gray-400 dark:border-gray-500 hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50';

export function RichTextEditor({
  label,
  value,
  onChange,
  dir = 'rtl',
  placeholder,
  required,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const lastEmitted = useRef<string | null>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [textColor, setTextColor] = useState('#e11d48');

  useEffect(() => {
    if (value === lastEmitted.current) return;
    lastEmitted.current = value;
    if (editorRef.current) editorRef.current.innerHTML = toEditorHtml(value);
  }, [value, sourceMode]);

  const emit = useCallback(() => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML
      .replace(/<br\s*\/?>/gi, '<br>')
      .replace(/&nbsp;/g, ' ');
    lastEmitted.current = html;
    onChange(html);
  }, [onChange]);

  const rememberSelection = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return;
    const range = selection.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRange.current = range.cloneRange();
    }
  }, []);

  const restoreSelection = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const range = savedRange.current;
    if (!range) return;
    const selection = window.getSelection();
    if (!selection) return;
    selection.removeAllRanges();
    selection.addRange(range);
  }, []);

  const exec = useCallback(
    (command: string, argument?: string) => {
      restoreSelection();
      document.execCommand(command, false, argument);
      rememberSelection();
      emit();
    },
    [emit, rememberSelection, restoreSelection]
  );

  const toggleSourceMode = () => {
    setUploadError('');
    setSourceMode((mode) => {
      const next = !mode;
      if (!next) {
        lastEmitted.current = null;
      } else if (editorRef.current) {
        const html = editorRef.current.innerHTML
          .replace(/<br\s*\/?>/gi, '<br>')
          .replace(/&nbsp;/g, ' ');
        lastEmitted.current = html;
        onChange(html);
      }
      return next;
    });
  };

  const applyTextColor = (color: string) => {
    setTextColor(color);
    restoreSelection();
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('foreColor', false, color);
    document.execCommand('styleWithCSS', false, 'false');
    rememberSelection();
    emit();
  };

  const insertLink = () => {
    const raw = window.prompt('نشانی لینک (https://...):', 'https://');
    if (!raw) return;
    const href = raw.trim();
    if (!/^(https?:\/\/|mailto:|tel:|\/)/i.test(href)) {
      setUploadError('نشانی لینک باید با http(s)://، mailto:، tel: یا / شروع شود.');
      return;
    }
    setUploadError('');
    restoreSelection();
    if (savedRange.current && !savedRange.current.collapsed) {
      document.execCommand('createLink', false, href);
    } else {
      document.execCommand('insertHTML', false, `<a href="${href.replace(/"/g, '&quot;')}">${href}</a>`);
    }
    rememberSelection();
    emit();
  };

  const pickImage = () => {
    rememberSelection();
    fileInputRef.current?.click();
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${BASE_PATH}/api/admin/upload`, {
        method: 'POST',
        body: formData,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'بارگذاری تصویر انجام نشد.');
      const url = payload?.media?.publicUrl;
      if (!url) throw new Error('نشانی تصویر دریافت نشد.');
      const alt = window.prompt('متن جایگزین تصویر (alt):', file.name) ?? '';
      const safeAttr = (raw: string) =>
        raw.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const imageHtml = `<img src="${safeAttr(String(url))}" alt="${safeAttr(alt)}">`;
      restoreSelection();
      if (savedRange.current) {
        document.execCommand('insertHTML', false, `<p>${imageHtml}</p>`);
      } else if (editorRef.current) {
        editorRef.current.insertAdjacentHTML('beforeend', `<p>${imageHtml}</p>`);
      }
      emit();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'بارگذاری تصویر انجام نشد.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-sm font-medium text-gray-600 dark:text-slate-300">
          {label}
          {required ? <span className="text-red-600 dark:text-red-400"> *</span> : null}
        </label>
        <button
          type="button"
          onClick={toggleSourceMode}
          className="text-xs font-bold text-gray-500 dark:text-slate-400 underline-offset-4 hover:text-gray-900 dark:hover:text-white/90 hover:underline"
          aria-pressed={sourceMode}
        >
          {sourceMode ? 'نمایش ویرایشگر' : 'نمایش کد HTML'}
        </button>
      </div>

      {sourceMode ? (
        <textarea
          dir="ltr"
          rows={10}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 font-mono text-xs leading-6 text-gray-700 dark:text-slate-200 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none"
          aria-label={`${label} — کد HTML`}
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 focus-within:border-brand-300 dark:focus-within:border-brand-500/40">
            <div
              role="toolbar"
              aria-label={`ابزار قالب‌بندی ${label}`}
              className="flex flex-wrap items-center gap-1.5 border-b border-gray-200 dark:border-gray-800 bg-slate-950/60 p-2"
            >
              <button type="button" className={TOOLBAR_BUTTON} title="پررنگ" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('bold')}>
                <strong>B</strong>
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="مورب" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('italic')}>
                <em>I</em>
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="زیرخط" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('underline')}>
                <u>U</u>
              </button>
              <label className={`${TOOLBAR_BUTTON} relative cursor-pointer`} title="رنگ متن">
                <span style={{ color: textColor }} aria-hidden="true">A</span>
                <input
                  type="color"
                  value={textColor}
                  aria-label="رنگ متن"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  onMouseDown={rememberSelection}
                  onChange={(event) => applyTextColor(event.target.value)}
                />
              </label>
              <span className="mx-1 h-5 w-px bg-gray-300 dark:bg-slate-700" aria-hidden="true" />
              <button type="button" className={TOOLBAR_BUTTON} title="پاراگراف" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('formatBlock', '<p>')}>
                متن
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="عنوان ۲" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('formatBlock', '<h2>')}>
                H2
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="عنوان ۳" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('formatBlock', '<h3>')}>
                H3
              </button>
              <span className="mx-1 h-5 w-px bg-gray-300 dark:bg-slate-700" aria-hidden="true" />
              <button type="button" className={TOOLBAR_BUTTON} title="راست‌چین" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyRight')}>
                راست‌چین
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="وسط‌چین" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyCenter')}>
                وسط‌چین
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="چپ‌چین" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyLeft')}>
                چپ‌چین
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="هم‌تراز" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyFull')}>
                تراز
              </button>
              <span className="mx-1 h-5 w-px bg-gray-300 dark:bg-slate-700" aria-hidden="true" />
              <button type="button" className={TOOLBAR_BUTTON} title="فهرست نشانه‌دار" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertUnorderedList')}>
                <List size={15} />
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="فهرست شماره‌دار" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertOrderedList')}>
                <ListOrdered size={15} />
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="نقل‌قول" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('formatBlock', '<blockquote>')}>
                <Quote size={15} />
              </button>
              <span className="mx-1 h-5 w-px bg-gray-300 dark:bg-slate-700" aria-hidden="true" />
              <button type="button" className={TOOLBAR_BUTTON} title="درج لینک" onMouseDown={(e) => e.preventDefault()} onClick={insertLink}>
                <Link2 size={15} />
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="درج تصویر" onMouseDown={(e) => e.preventDefault()} onClick={pickImage} disabled={uploading}>
                {uploading ? <LoaderCircle size={15} className="animate-spin" /> : <ImagePlus size={15} />}
                تصویر
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="واگرد" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('undo')}>
                <Undo2 size={15} />
              </button>
              <button type="button" className={TOOLBAR_BUTTON} title="ازنو" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('redo')}>
                <Redo2 size={15} />
              </button>
            </div>
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label={label}
              aria-required={required}
              dir={dir}
              data-placeholder={placeholder || 'متن مقاله را اینجا بنویسید…'}
              onInput={emit}
              onKeyUp={rememberSelection}
              onMouseUp={rememberSelection}
              onBlur={rememberSelection}
              className="rich-editor min-h-[220px] w-full px-3 py-3 text-sm leading-8 text-gray-700 dark:text-slate-200 outline-none empty:before:text-gray-500 dark:text-slate-600 empty:before:content-[attr(data-placeholder)] [&_a]:text-sky-400 [&_a]:underline [&_blockquote]:border-r-2 [&_blockquote]:border-brand-500 [&_blockquote]:pr-3 [&_h2]:my-3 [&_h2]:text-lg [&_h2]:font-black [&_h2]:text-gray-800 dark:[&_h2]:text-white/90 [&_h3]:my-2 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-gray-800 dark:[&_h3]:text-white/90 [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:pr-5 [&_ul]:list-disc [&_ul]:pr-5"
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadImage(file);
            }}
          />
        </>
      )}

      {uploadError ? <p role="alert" className="text-xs text-red-600 dark:text-red-400">{uploadError}</p> : null}
    </div>
  );
}
