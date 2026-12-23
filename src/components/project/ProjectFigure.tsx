import Image from "next/image";
import ParallaxImage from "@/components/ParallaxImage";
import type { ProjectImage } from "@/data/projects";

export default function ProjectFigure({
  image,
  priority = false,
}: {
  image: ProjectImage;
  priority?: boolean;
}) {
  return (
    <ParallaxImage>
      <figure>
        <Image
          src={image.src}
          alt={image.caption}
          width={image.width}
          height={image.height}
          priority={priority}
          className="h-auto w-full rounded-2xl border border-hairline bg-paper-raised"
          sizes="(min-width: 1024px) 896px, 100vw"
        />
        <figcaption className="mt-3 text-sm text-muted">
          {image.caption}
        </figcaption>
      </figure>
    </ParallaxImage>
  );
}
