import type { MetadataRoute } from 'next'
import { posts } from '@/lib/posts'
import { site } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/projects/postcard-studio', '/writing', ...posts.map(post => post.href)]
    .map(path => ({ url: site + path }))
}
