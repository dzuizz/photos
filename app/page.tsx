import PhotoCarousels from "@/components/carousels/PhotoCarousels";
import { getCarousels } from "@/lib/carousels";

export default async function Home() {
  const { carousels, background, haptics } = await getCarousels();
  return (
    <PhotoCarousels
      key={JSON.stringify(carousels)}
      carousels={carousels}
      background={background}
      haptics={haptics}
    />
  );
}
