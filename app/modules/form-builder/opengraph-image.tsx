import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  createModuleOgImage,
} from "@/lib/ogImage";

export const alt = "Form Builder & Wizard — UI Modules Lab";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default function Image() {
  return createModuleOgImage("form-builder");
}
