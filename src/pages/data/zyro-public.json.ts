import type { APIRoute } from 'astro';
import { site, pageContent } from '../../data/site';

export const prerender = true;

export const GET: APIRoute = () => {
  const knowledge = {
    product: {
      name: site.name,
      tagline: site.tagline,
      summary: site.description,
      architecture: 'Rust application logic with a Tauri desktop shell. The frontend is rendered through the operating system WebView; do not describe the UI as fully native widgets or claim Tauri bundles Electron-style Chromium.',
      sourceAvailability: 'The launcher source repository is private. Do not expose or invent private repository links.'
    },
    release: {
      channel: 'public test build, not stable general availability',
      tag: site.release.tag,
      appPackageVersion: site.release.appVersion,
      directory: site.release.directory,
      latestDirectory: site.release.latestDirectory,
      checksums: site.release.checksums,
      packages: site.release.packages
    },
    support: {
      packageArchitectures: ['Windows x64', 'Linux x86_64'],
      linuxPackageFormats: ['AppImage', 'Debian/Ubuntu DEB', 'Arch package'],
      packageAvailabilityIsNotACompatibilityGuarantee: true,
      stableReleaseDate: null,
      minimumHardwareRequirements: null,
      publishedBenchmarks: null,
      minecraftVersionMatrix: null,
      macOSPackage: null
    },
    urls: {
      website: 'https://zyro-client.pages.dev',
      downloads: 'https://zyro-client.pages.dev/downloads/',
      roadmap: 'https://zyro-client.pages.dev/roadmap/',
      changelog: 'https://zyro-client.pages.dev/changelog/',
      faq: 'https://zyro-client.pages.dev/faq/',
      architecture: 'https://zyro-client.pages.dev/architecture/',
      requirements: 'https://zyro-client.pages.dev/requirements/',
      platforms: 'https://zyro-client.pages.dev/platforms/',
      discord: site.discord
    },
    earlyAccess: {
      signupAvailable: true,
      programOpen: false,
      emailsSentBeforeProgramOpens: false
    },
    publicPages: pageContent
  };
  return new Response(JSON.stringify(knowledge), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
      'X-Content-Type-Options': 'nosniff'
    }
  });
};
