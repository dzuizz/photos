export type CarouselStyle = "wide" | "filmstrip" | "focus";

export type CarouselPhoto = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type PhotoCarousel = {
  id: string;
  style: CarouselStyle;
  startAt: number;
  photos: CarouselPhoto[];
};
