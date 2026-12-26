import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** tailwind-merge must know our type scale is font sizes, not colours, or it drops one of them. */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "title-lg",
            "title",
            "subtitle",
            "body",
            "body-sm",
            "caption",
          ],
        },
      ],
      shadow: [{ shadow: ["float", "overlay"] }],
      rounded: [{ rounded: ["control", "card"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
