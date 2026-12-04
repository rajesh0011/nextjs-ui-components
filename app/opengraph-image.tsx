import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  createHubOgImage,
} from "@/lib/ogImage";

export const alt = "UI Modules Lab — Interactive Next.js UI Component Suite";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default function Image() {
  return createHubOgImage();
}
