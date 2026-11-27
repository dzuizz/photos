import "server-only";
import path from "node:path";
import sharp from "sharp";
import configuration from "@/content/carousels.json";
import { photographs } from "./photographs";
import type {
  CarouselPhoto,
  CarouselStyle,
  PhotoCarousel,
} from "./carousel-types";

const styles = ["wide", "filmstrip", "focus"] as const;
const knownAltText = new Map(
  photographs.map((photo) => [
    photo.image.src.split("/").pop()?.split(".")[0],
    photo.alt,
  ]),
);

export async function getCarousels() {
  const seen = new Set<string>();
  const cache = new Map<string, Promise<CarouselPhoto>>();
  const configured = configuration as {
    background?: string;
    haptics?: boolean;
    carousels: {
      id: string;
      style?: string;
      startAt?: number;
      photos: (string | { file: string; alt?: string })[];
    }[];
  };
  const carousels = await Promise.all(
    configured.carousels.map(async (entry) => {
      if (!entry.id || seen.has(entry.id))
        throw new Error(
          `Each carousel needs a unique id. Check content/carousels.json (${entry.id}).`,
        );
      seen.add(entry.id);
      const style = entry.style ?? "wide";
      if (!styles.includes(style as CarouselStyle))
        throw new Error(
          `Carousel "${entry.id}": style must be wide, filmstrip, or focus.`,
        );
      if (!Array.isArray(entry.photos))
        throw new Error(
          `Carousel "${entry.id}": photos must be an array of filenames.`,
        );
      const photos = await Promise.all(
        entry.photos.map(async (item) => {
          const file = typeof item === "string" ? item : item.file;
          if (
            typeof file !== "string" ||
            !/^[^/\\\0]+\.(jpe?g|png|webp|avif)$/i.test(file)
          ) {
            throw new Error(
              `Carousel "${entry.id}": use a photo filename from public/photos/, without a directory path.`,
            );
          }
          if (!cache.has(file))
            cache.set(
              file,
              (async () => {
                try {
                  const metadata = await sharp(
                    path.join(process.cwd(), "public", "photos", file),
                  ).metadata();
                  if (!metadata.width || !metadata.height)
                    throw new Error("Missing image dimensions");
                  const rotated = [5, 6, 7, 8].includes(
                    metadata.orientation ?? 1,
                  );
                  return {
                    src: `/photos/${encodeURIComponent(file)}`,
                    alt:
                      knownAltText.get(path.parse(file).name) ??
                      path.parse(file).name.replace(/[-_]/g, " "),
                    width: rotated ? metadata.height : metadata.width,
                    height: rotated ? metadata.width : metadata.height,
                  };
                } catch {
                  throw new Error(
                    `Cannot read "${file}" for carousel "${entry.id}". Add the image to public/photos/ and check its filename in content/carousels.json.`,
                  );
                }
              })(),
            );
          const photo = await cache.get(file)!;
          return typeof item !== "string" && item.alt
            ? { ...photo, alt: item.alt }
            : photo;
        }),
      );
      return {
        id: entry.id,
        style: style as CarouselStyle,
        startAt: Math.max(
          0,
          Math.min(Math.trunc(entry.startAt ?? 0) || 0, photos.length - 1),
        ),
        photos,
      } satisfies PhotoCarousel;
    }),
  );
  return {
    background: configured.background ?? "#f7f7f5",
    haptics: configured.haptics !== false,
    carousels: carousels.filter((carousel) => carousel.photos.length > 0),
  };
}
