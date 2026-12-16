export const site = {
  name: 'Zyro Client',
  tagline: 'Built for speed. Made to play.',
  description: 'Zyro Client is an independent Minecraft launcher in development, built with Rust and Tauri.',
  discord: 'https://discord.gg/C6Zd6HZ4ma',
  release: {
    tag: 'v0.0.1-test',
    appVersion: '0.3.0-alpha.4',
    directory: 'https://zyro-downloads.pages.dev/releases/v0.0.1-test/',
    latestDirectory: 'https://zyro-downloads.pages.dev/latest/',
    checksums: 'https://zyro-downloads.pages.dev/latest/checksums.txt',
    versionFile: 'https://zyro-downloads.pages.dev/latest/VERSION',
    packages: [
      { name: 'Windows installer', detail: '64-bit Windows installer', file: 'ZyroClient-Windows-x64-Setup.exe', extension: 'EXE', platform: 'Windows x64' },
      { name: 'Linux AppImage', detail: 'Portable Linux application', file: 'ZyroClient.AppImage', extension: 'APPIMAGE', platform: 'Linux x86_64' },
      { name: 'Debian / Ubuntu', detail: 'Debian package for APT-based systems', file: 'zyro-client_amd64.deb', extension: 'DEB', platform: 'Linux x86_64' },
      { name: 'Arch Linux', detail: 'Package for Arch-based systems', file: 'zyro-client-x86_64.pkg.tar.zst', extension: 'PKG', platform: 'Linux x86_64' }
    ]
  }
};

export const navigation = [
  { label: 'Overview', href: '/' },
  { label: 'Features', href: '/features/' },
  { label: 'Roadmap', href: '/roadmap/' },
  { label: 'Changelog', href: '/changelog/' },
  { label: 'Downloads', href: '/downloads/' },
  { label: 'FAQ', href: '/faq/' }
];

export const pageContent = {
  features: {
    title: 'Designed around the session.',
    intro: 'Zyro is being built around a focused launcher experience. These are product priorities, not a claim that every capability is already shipped.',
    sections: [
      ['A shorter route to play', 'Keep the journey from opening the launcher to starting Minecraft direct and understandable.'],
      ['A deliberate interface', 'Use clear hierarchy, useful status, and actionable feedback instead of decorative complexity.'],
      ['A Rust and Tauri foundation', 'Rust handles application logic. Tauri provides the desktop shell and renders the frontend through the platform WebView.'],
      ['Player-focused tools', 'Richer world, profile, and instance workflows are development priorities. They are not advertised as released until verified.']
    ]
  },
  roadmap: {
    title: 'The work, in the right order.',
    intro: 'A directional roadmap. Status labels describe the current development focus, not guaranteed delivery dates.',
    sections: [
      ['Foundation and reliability', 'Core launcher flows, installation behaviour, error handling, and repeatable builds.', 'In progress'],
      ['Test distribution', 'Validate installation and runtime behaviour across the published Windows and Linux package formats.', 'Testing'],
      ['Feature depth', 'Improve instance management and player workflows based on testing and feedback.', 'Planned'],
      ['Stable release', 'Publish a support policy, verified requirements, and release notes after validation.', 'Planned']
    ]
  },
  changelog: {
    title: 'Changes that actually shipped.',
    intro: 'The public distribution channel currently contains a test release. This page avoids inventing unverified feature notes.',
    sections: [
      ['v0.0.1-test', 'Public test distribution established with Windows x64 and Linux x86_64 package formats. The installed app package reports version 0.3.0-alpha.4.', 'Test channel']
    ]
  },
  faq: {
    title: 'Questions, without the fog.',
    intro: 'Straight answers about the current Zyro Client project and its public test distribution.',
    sections: [
      ['What is Zyro Client?', 'An independent Minecraft launcher in development, built with Rust and Tauri.'],
      ['Can I download it?', 'Yes. A public test build is available. It is not a stable general-availability release. Visit Downloads and read the test-build notes before installing.'],
      ['Which platforms have packages?', 'The current test distribution includes a Windows x64 installer, Linux AppImage, Debian/Ubuntu DEB, and Arch Linux package. All Linux packages are x86_64.'],
      ['Does package availability mean my system is supported?', 'No. Package availability is not a compatibility guarantee. Final supported operating systems and hardware requirements have not been published.'],
      ['Is Zyro open source?', 'The launcher source repository is private. No public open-source release has been announced.'],
      ['Is there a stable release date?', 'No stable release date is publicly committed.'],
      ['Where can I get help?', 'Join the community Discord for announcements, feedback, and support.']
    ]
  },
  architecture: {
    title: 'Rust logic. Tauri desktop shell.',
    intro: 'A high-level description of the launcher architecture. The interface is WebView-based, not a fully native widget toolkit.',
    sections: [
      ['Application logic', 'Rust is used for the launcher application logic and core implementation.'],
      ['Desktop interface', 'Tauri provides the desktop application shell. The frontend is rendered through the operating system WebView, rather than a fully native widget interface.'],
      ['Distribution', 'Public test packages are published through a separate Cloudflare Pages download distribution.'],
      ['Validation', 'Build success and package installation are useful checks, but they do not replace platform-specific runtime testing.']
    ]
  },
  requirements: {
    title: 'Requirements and compatibility.',
    intro: 'A final minimum-requirements and compatibility matrix has not been published. The information below describes available package formats only.',
    sections: [
      ['Windows', 'A Windows x64 installer is available in the public test channel. This is not a blanket compatibility guarantee for every Windows version or device.'],
      ['Linux', 'AppImage, Debian/Ubuntu DEB, and Arch package formats are available for x86_64 systems. Distribution-specific behaviour still needs validation.'],
      ['Hardware', 'No official minimum RAM, CPU, GPU, or disk requirement is published yet.'],
      ['Minecraft versions', 'A complete Minecraft version compatibility matrix has not been published.']
    ]
  },
  platforms: {
    title: 'Packages available. Support claims earned.',
    intro: 'The public test release includes Windows and Linux packages. Availability is not a promise of universal compatibility.',
    sections: [
      ['Windows x64', 'A 64-bit Windows installer is available in the public test channel.'],
      ['Linux x86_64', 'AppImage, Debian/Ubuntu DEB, and Arch package formats are available.'],
      ['macOS', 'No public macOS package or support commitment is currently listed.'],
      ['Other architectures', 'No ARM or 32-bit desktop package is currently listed in the public test distribution.']
    ]
  }
};
