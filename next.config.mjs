const staticSite = process.env.PORTFOLIO_STATIC === '1'

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  ...(staticSite ? {
    output: 'export',
    trailingSlash: true,
    images: { unoptimized: true },
  } : {
    async redirects() {
      return [
        { source: '/p/:slug', destination: '/writing/:slug', permanent: true },
        { source: '/archive', destination: '/writing', permanent: true },
      ]
    },
  }),
}

export default nextConfig
