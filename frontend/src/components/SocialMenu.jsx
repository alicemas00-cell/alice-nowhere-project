import { ChevronDown, Instagram, Youtube } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const TikTok = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.37-2.48V9.66a5.73 5.73 0 0 0-.77-.05 5.69 5.69 0 0 0-5.69 5.69A5.69 5.69 0 0 0 9.86 21a5.69 5.69 0 0 0 5.68-5.69V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48Z" />
  </svg>
);

const SOCIALS = [
  { id: "instagram", label: "Instagram", handle: "@alicenowhereproject", url: "https://www.instagram.com/alicenowhereproject", Icon: Instagram },
  { id: "tiktok", label: "TikTok", handle: "@alicenowhereproject", url: "https://www.tiktok.com/@alicenowhereproject", Icon: TikTok },
  { id: "youtube", label: "YouTube", handle: "@AliceNowHereProject", url: "https://www.youtube.com/@AliceNowHereProject", Icon: Youtube },
];

export const SocialMenu = () => (
  <DropdownMenu modal={false}>
    <DropdownMenuTrigger className="inline-flex items-center gap-1 text-sm font-semibold outline-none transition-colors hover:text-brand-pink data-[state=open]:text-brand-pink" data-testid="nav-social-trigger">
      Social <ChevronDown className="size-3.5" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-2xl border-brand-blue-deep/10 bg-paper p-2" data-testid="nav-social-menu">
      {SOCIALS.map(({ id, label, handle, url, Icon }) => (
        <DropdownMenuItem key={id} asChild className="cursor-pointer rounded-xl p-0 focus:bg-brand-pink-soft">
          <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-2.5" data-testid={`social-link-${id}`}>
            <span className="grid size-9 place-items-center rounded-full bg-brand-pink text-white"><Icon className="size-4" /></span>
            <span className="leading-tight">
              <span className="block font-semibold text-brand-blue-deep">{label}</span>
              <span className="block text-xs text-brand-blue-deep/70">{handle}</span>
            </span>
          </a>
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);
