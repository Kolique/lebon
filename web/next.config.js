/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'img6.leboncoin.fr' },
      { protocol: 'https', hostname: 'img.leboncoin.fr' },
      { protocol: 'https', hostname: 'photos.lacentrale.fr' },
    ],
  },
};
