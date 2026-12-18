'use client';

import { useId, useRef, useState } from 'react';

const labels = {
  fr: { gallery: 'Photos du bien', open: 'Agrandir la photo', close: 'Fermer', previous: 'Photo précédente', next: 'Photo suivante', photo: 'Photo' },
  en: { gallery: 'Property photos', open: 'Enlarge photo', close: 'Close', previous: 'Previous photo', next: 'Next photo', photo: 'Photo' },
};

function ExpandIcon() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-black/75 text-white sm:h-9 sm:w-9">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 4H4v4m12-4h4v4m0 8v4h-4M4 16v4h4" />
      </svg>
    </span>
  );
}

export default function PropertyPhotos({ pictures, title, lang, catalogue = false }) {
  const copy = labels[lang] || labels.fr;
  const dialog = useRef(null);
  const trigger = useRef(null);
  const closeButton = useRef(null);
  const dialogId = useId();
  const headingId = useId();
  const [active, setActive] = useState(null);
  const count = pictures.length;
  const hasNavigation = count > 1;

  function open(event, index) {
    trigger.current = event.currentTarget;
    setActive(index);
    dialog.current.showModal();
    closeButton.current.focus();
  }

  function move(delta) {
    setActive(index => index === null ? null : (index + delta + count) % count);
  }

  function onKeyDown(event) {
    if (!hasNavigation || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  }

  function onClose() {
    setActive(null);
    trigger.current?.focus({ preventScroll: true });
    trigger.current = null;
  }

  function triggerLabel(index) {
    const number = count > 1 ? ` ${index + 1}/${count}` : '';
    return `${copy.open}${number} : ${title}`;
  }

  if (!count) {
    return catalogue ? null : <div aria-hidden="true" className="aspect-[16/10] rounded-[28px] bg-zinc-100" />;
  }

  const thumb = (url, index, primary) => (
    <button
      key={`${url}-${index}`}
      type="button"
      aria-label={triggerLabel(index)}
      aria-haspopup="dialog"
      aria-controls={dialogId}
      onClick={event => open(event, index)}
      className={`relative block w-full cursor-zoom-in overflow-hidden bg-zinc-100 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${primary ? 'aspect-[16/10] rounded-[28px]' : 'aspect-[4/3] rounded-[24px]'}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={index === 0 ? title : `${title} — ${copy.photo} ${index + 1}`} loading={primary ? undefined : 'lazy'} className="h-full w-full object-cover" />
      <ExpandIcon />
    </button>
  );

  const control = 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/10 px-4 text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

  return (
    <>
      {catalogue ? (
        <button
          type="button"
          aria-label={triggerLabel(0)}
          aria-haspopup="dialog"
          aria-controls={dialogId}
          onClick={event => open(event, 0)}
          className="absolute inset-x-0 top-0 z-10 aspect-[4/3] w-full cursor-zoom-in rounded-t-[18px] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white md:aspect-auto md:h-[clamp(132px,18vh,220px)]"
        >
          <ExpandIcon />
        </button>
      ) : (
        <div className="min-w-0 space-y-6">
          {thumb(pictures[0], 0, true)}
          {hasNavigation ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {pictures.slice(1).map((picture, index) => thumb(picture, index + 1, false))}
            </div>
          ) : null}
        </div>
      )}
      <dialog
        id={dialogId}
        ref={dialog}
        aria-labelledby={headingId}
        onClose={onClose}
        onKeyDown={onKeyDown}
        onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}
        className="property-photo-viewer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-black/90 p-3 text-white backdrop:bg-black/50 sm:p-5"
      >
        <div className="pointer-events-none mx-auto grid h-full max-w-[90rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-3">
          <div className="pointer-events-auto flex min-w-0 items-center justify-between gap-3">
            <h2 id={headingId} className="truncate text-sm font-medium sm:text-base">{copy.gallery} · {title}</h2>
            <button type="button" ref={closeButton} className={`${control} shrink-0 gap-2`} onClick={() => dialog.current.close()}>
              <span aria-hidden="true">×</span>{copy.close}
            </button>
          </div>
          <div className="flex min-h-0 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {active !== null ? <img src={pictures[active]} alt={`${title} — ${copy.photo} ${active + 1}`} className="pointer-events-auto h-full min-h-0 w-full object-contain" onClick={event => event.stopPropagation()} /> : null}
          </div>
          <div className="pointer-events-auto mx-auto flex items-center justify-center gap-3">
            {hasNavigation ? <button type="button" aria-label={copy.previous} className={control} onClick={() => move(-1)}>‹</button> : null}
            <p aria-live="polite" aria-atomic="true" className="min-w-14 text-center text-sm tabular-nums">
              {active !== null ? `${active + 1} / ${count}` : ''}
            </p>
            {hasNavigation ? <button type="button" aria-label={copy.next} className={control} onClick={() => move(1)}>›</button> : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
