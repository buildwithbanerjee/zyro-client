import type { APIRoute } from 'astro';
import { site, pageContent } from '../../data/site';

export const GET: APIRoute = () => {
  const knowledge = {
    product: {
      name: site.name,
      tagline: site.tagline,
      summary: site.description,
      architecture: 'Rust core with a Tauri desktop application interface. Do not describe the interface as a fully native OS widget toolkit.',
      sourceAvailability: 'The launcher source repository is private. Do not expose or invent private repository links.',
    },
    release: {
      channel: 'public test build, not stable general availability',
      tag: site.release.tag,
      appPackageVersion: site.release.appVersion,
      directory: site.release.directory,
      checksums: site.release.checksums,
      packages: site.release.packages,
    },
    support: {
      testingTargets: ['Windows 10', 'Windows 11', 'Kali Linux', 'Arch Linux'],
      packageArchitectures: ['Windows x64', 'Linux x86_64'],
      packageAvailabilityIsNotACompatibilityGuarantee: true,
      stableReleaseDate: null,
      minimumHardwareRequirements: null,
      publishedBenchmarks: null,
      minecraftVersionMatrix: null,
    },
    urls: {
      website: 'https://zyro-client.pages.dev',
      downloads: 'https://zyro-client.pages.dev/downloads/',
      roadmap: 'https://zyro-client.pages.dev/roadmap/',
      changelog: 'https://zyro-client.pages.dev/changelog/',
      faq: 'https://zyro-client.pages.dev/faq/',
      discord: site.discord,
    },
    earlyAccess: {
      signupAvailable: true,
      programOpen: false,
      emailsSentBeforeProgramOpens: false,
    },
    publicPages: pageContent,
  };
  return new Response(JSON.stringify(knowledge), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
