"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import type { CarouselPhoto, PhotoCarousel } from "@/lib/carousel-types";
import "./carousels.css";

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === "left" ? "m14 6-6 6 6 6" : "m10 6 6 6-6 6"} />
    </svg>
  );
}

function useFeedback(enabled: boolean) {
  return useCallback(() => {
    if (
      !enabled ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    try {
      navigator.vibrate?.(6);
    } catch {
      /* Visual feedback remains available on every device. */
    }
  }, [enabled]);
}

function PhotoRow({
  carousel,
  first,
  haptics,
  onOpen,
}: {
  carousel: PhotoCarousel;
  first: boolean;
  haptics: boolean;
  onOpen: (index: number, source: HTMLButtonElement) => void;
}) {
  const { photos, id, style, startAt } = carousel;
  const [active, setActive] = useState(startAt);
  const [hasOverflow, setHasOverflow] = useState(true);
  const viewport = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  const activeRef = useRef(startAt);
  const programmatic = useRef(false);
  const interacted = useRef(false);
  const committed = useRef(startAt);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>();
  const scrollFrame = useRef(0);
  const dragged = useRef(false);
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    scroll: number;
  } | null>(null);
  const feedback = useFeedback(haptics);

  const scrollToPhoto = useCallback((index: number, animate: boolean) => {
    const track = viewport.current;
    const slide = slides.current[index];
    if (!track || !slide) return;
    const left = slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    track.scrollTo({
      left,
      behavior: animate && !reduced ? "smooth" : "instant",
    });
  }, []);

  const goTo = useCallback(
    (index: number, vibrate = true, focus = false) => {
      const next = Math.max(0, Math.min(index, photos.length - 1));
      if (next === activeRef.current && !dragged.current) return;
      programmatic.current = true;
      interacted.current = false;
      activeRef.current = next;
      setActive(next);
      if (vibrate) feedback();
      scrollToPhoto(next, true);
      if (focus)
        slides.current[next]
          ?.querySelector("button")
          ?.focus({ preventScroll: true });
    },
    [photos.length, feedback, scrollToPhoto],
  );

  const nearestPhoto = useCallback(() => {
    const track = viewport.current;
    if (!track) return 0;
    const position = track.scrollLeft + track.clientWidth / 2;
    let distance = Infinity;
    let nearest = 0;
    slides.current.forEach((slide, index) => {
      if (!slide) return;
      const candidate = Math.abs(
        slide.offsetLeft + slide.clientWidth / 2 - position,
      );
      if (candidate < distance) {
        distance = candidate;
        nearest = index;
      }
    });
    return nearest;
  }, []);

  function handleScroll() {
    cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = requestAnimationFrame(() => {
      if (!programmatic.current) {
        const next = nearestPhoto();
        activeRef.current = next;
        setActive(next);
      }
    });
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const next = programmatic.current ? activeRef.current : nearestPhoto();
      if (interacted.current && next !== committed.current) feedback();
      committed.current = next;
      activeRef.current = next;
      programmatic.current = false;
      interacted.current = false;
      setActive(next);
    }, 160);
  }

  useEffect(() => {
    const track = viewport.current;
    if (!track) return;
    let previousWidth = -1;
    const realign = () => {
      setHasOverflow(track.scrollWidth > track.clientWidth + 2);
      programmatic.current = true;
      scrollToPhoto(activeRef.current, false);
    };
    const resize = new ResizeObserver(() => {
      if (previousWidth === track.clientWidth) return;
      previousWidth = track.clientWidth;
      realign();
    });
    resize.observe(track);
    window.addEventListener("resize", realign);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", realign);
      clearTimeout(settleTimer.current);
      cancelAnimationFrame(scrollFrame.current);
    };
  }, [scrollToPhoto]);

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    interacted.current = true;
    programmatic.current = false;
    dragged.current = false;
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scroll: event.currentTarget.scrollLeft,
    };
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (
      !dragged.current &&
      Math.abs(dx) > 6 &&
      Math.abs(dx) > Math.abs(event.clientY - start.y)
    ) {
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "true";
    }
    if (!dragged.current) return;
    event.preventDefault();
    event.currentTarget.scrollLeft = start.scroll - dx;
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const wasDragging = dragged.current;
    pointer.current = null;
    delete event.currentTarget.dataset.dragging;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (wasDragging) scrollToPhoto(nearestPhoto(), true);
  }

  return (
    <section
      className={`photo-carousel carousel-${style}`}
      aria-label={`${id.replace(/[-_]/g, " ")} photographs`}
      aria-roledescription="carousel"
      data-carousel={id}
      data-overflow={hasOverflow}
      style={
        {
          "--active-ratio": photos[active].width / photos[active].height,
          "--first-ratio": photos[0].width / photos[0].height,
          "--last-ratio":
            photos[photos.length - 1].width / photos[photos.length - 1].height,
        } as CSSProperties
      }
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const next =
          event.key === "ArrowRight"
            ? activeRef.current + 1
            : event.key === "ArrowLeft"
              ? activeRef.current - 1
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? photos.length - 1
                  : null;
        if (next !== null) {
          event.preventDefault();
          goTo(next, true, true);
        }
      }}
    >
      <div
        className="carousel-viewport"
        ref={viewport}
        onScroll={handleScroll}
        onWheel={() => {
          interacted.current = true;
          programmatic.current = false;
        }}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={(event) => {
          pointer.current = null;
          delete event.currentTarget.dataset.dragging;
        }}
        onClickCapture={(event) => {
          if (dragged.current) {
            event.preventDefault();
            event.stopPropagation();
            dragged.current = false;
          }
        }}
      >
        {photos.map((photo, index) => (
          <div
            key={`${photo.src}-${index}`}
            ref={(element) => {
              slides.current[index] = element;
            }}
            className={`photo-slide ${active === index ? "is-active" : ""}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${photos.length}`}
            style={{ "--ratio": photo.width / photo.height } as CSSProperties}
          >
            <button
              className="photo-open"
              type="button"
              aria-label={`Open photograph: ${photo.alt}`}
              onClick={(event) => {
                feedback();
                onOpen(index, event.currentTarget);
              }}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                priority={first && index < 2}
                sizes={
                  style === "wide"
                    ? "(max-width: 700px) 92vw, 86vw"
                    : style === "filmstrip"
                      ? "(max-width: 700px) 78vw, 650px"
                      : "(max-width: 700px) 78vw, 60vw"
                }
                draggable={false}
              />
            </button>
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button
            className="carousel-arrow carousel-arrow-left"
            type="button"
            aria-label="Previous photograph"
            disabled={active === 0}
            onClick={() => goTo(activeRef.current - 1)}
          >
            <Arrow direction="left" />
          </button>
          <button
            className="carousel-arrow carousel-arrow-right"
            type="button"
            aria-label="Next photograph"
            disabled={active === photos.length - 1}
            onClick={() => goTo(activeRef.current + 1)}
          >
            <Arrow direction="right" />
          </button>
          <div className="carousel-pagination" aria-label="Choose a photograph">
            {photos.map((photo, index) => (
              <button
                key={`${photo.src}-${index}`}
                className="carousel-dot"
                type="button"
                aria-label={`Go to photograph ${index + 1}`}
                aria-current={active === index ? "true" : undefined}
                onClick={() => goTo(index)}
              >
                <span />
              </button>
            ))}
          </div>
        </>
      )}
      <span className="srOnly" aria-live="polite" aria-atomic="true">
        Photograph {active + 1} of {photos.length}
      </span>
    </section>
  );
}

export default function PhotoCarousels({
  carousels,
  background,
  haptics,
}: {
  carousels: PhotoCarousel[];
  background: string;
  haptics: boolean;
}) {
  const [selection, setSelection] = useState<{
    carousel: number;
    photo: number;
    preview?: string;
  } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const viewerImage = useRef<HTMLDivElement>(null);
  const opening = useRef<{ image: HTMLImageElement; bounds: DOMRect } | null>(
    null,
  );
  const opener = useRef<HTMLElement | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const feedback = useFeedback(haptics);
  const isOpen = selection !== null;
  const photos = selection ? carousels[selection.carousel].photos : [];
  const photo: CarouselPhoto | undefined = selection
    ? photos[selection.photo]
    : undefined;

  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = background;
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, [background]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    const source = opening.current;
    const frame = viewerImage.current;
    const thumbnail = source?.image.parentElement;
    let animation: Animation | undefined;
    const visibility = thumbnail?.style.visibility ?? "";
    if (source && frame) {
      const target = frame.getBoundingClientRect();
      const ratio = source.bounds.width / source.bounds.height;
      const fittedWidth = Math.min(target.width, target.height * ratio);
      const scale = source.bounds.width / fittedWidth;
      const x =
        source.bounds.left +
        source.bounds.width / 2 -
        (target.left + target.width / 2);
      const y =
        source.bounds.top +
        source.bounds.height / 2 -
        (target.top + target.height / 2);
      if (thumbnail) thumbnail.style.visibility = "hidden";
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        animation = frame.animate(
          [
            { transform: `translate(${x}px, ${y}px) scale(${scale})` },
            { transform: "translate(0, 0) scale(1)" },
          ],
          {
            duration: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "backwards",
          },
        );
      }
    }
    return () => {
      animation?.cancel();
      if (thumbnail) thumbnail.style.visibility = visibility;
      opening.current = null;
      document.body.style.overflow = overflow;
      opener.current?.focus({ preventScroll: true });
    };
  }, [isOpen]);
  function close() {
    dialog.current?.close();
    setSelection(null);
    feedback();
  }
  function step(direction: number) {
    if (!selection) return;
    const next = selection.photo + direction;
    if (next < 0 || next >= photos.length) return;
    feedback();
    setSelection({ carousel: selection.carousel, photo: next });
  }

  return (
    <main
      className="photo-only-site"
      id="works"
      aria-label="Photography collections"
      style={
        {
          "--gallery-background": background,
          backgroundColor: background,
        } as CSSProperties
      }
    >
      {carousels.map((carousel, index) => (
        <PhotoRow
          key={carousel.id}
          carousel={carousel}
          first={index === 0}
          haptics={haptics}
          onOpen={(photoIndex, source) => {
            opener.current = source;
            const image = source.querySelector("img");
            opening.current = image
              ? { image, bounds: image.getBoundingClientRect() }
              : null;
            setSelection({
              carousel: index,
              photo: photoIndex,
              preview: image?.currentSrc || image?.src,
            });
          }}
        />
      ))}
      <dialog
        className="photo-lightbox"
        ref={dialog}
        aria-label="Photograph viewer"
        onCancel={close}
        onClose={() => setSelection(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            step(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
        style={{ "--lightbox-background": background } as CSSProperties}
      >
        {photo && selection && (
          <>
            <div
              className="lightbox-image"
              ref={viewerImage}
              style={{
                backgroundImage: selection.preview
                  ? `url(${JSON.stringify(selection.preview)})`
                  : undefined,
              }}
              onPointerDown={(event) => {
                swipe.current = { x: event.clientX, y: event.clientY };
              }}
              onPointerUp={(event) => {
                if (!swipe.current) return;
                const dx = event.clientX - swipe.current.x;
                const dy = event.clientY - swipe.current.y;
                swipe.current = null;
                if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3)
                  step(dx < 0 ? 1 : -1);
              }}
              onPointerCancel={() => {
                swipe.current = null;
              }}
            >
              <Image
                key={photo.src}
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="100vw"
                priority
                draggable={false}
              />
            </div>
            <button
              className="lightbox-close"
              type="button"
              autoFocus
              aria-label="Close photograph"
              onClick={close}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            {photos.length > 1 && (
              <>
                <button
                  className="lightbox-previous"
                  type="button"
                  aria-label="Previous photograph"
                  disabled={selection.photo === 0}
                  onClick={() => step(-1)}
                >
                  <Arrow direction="left" />
                </button>
                <button
                  className="lightbox-next"
                  type="button"
                  aria-label="Next photograph"
                  disabled={selection.photo === photos.length - 1}
                  onClick={() => step(1)}
                >
                  <Arrow direction="right" />
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </main>
  );
}
