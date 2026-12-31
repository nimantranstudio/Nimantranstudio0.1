import type { MetadataRoute } from 'next';
import { BLOG_POSTS } from './blogs/blogData';
import { prisma } from '@/lib/prisma';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.nimantranstudio.in';

  let dbBlogRoutes: MetadataRoute.Sitemap = [];

  // 1. Fetch dynamic database published blogs
  try {
    const dbBlogs = await prisma.blog.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true, createdAt: true },
    });

    dbBlogRoutes = dbBlogs.map((blog) => ({
      url: `${baseUrl}/blogs/${blog.slug}`,
      lastModified: blog.updatedAt || blog.createdAt || new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    }));
  } catch (error) {
    console.error('Failed to fetch db blogs for sitemap:', error);
  }

  // 2. Fallback static blog posts
  const staticBlogRoutes: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blogs/${post.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  // Deduplicate blog routes by URL
  const seenBlogUrls = new Set<string>();
  const uniqueBlogRoutes: MetadataRoute.Sitemap = [];
  for (const route of [...dbBlogRoutes, ...staticBlogRoutes]) {
    if (!seenBlogUrls.has(route.url)) {
      seenBlogUrls.add(route.url);
      uniqueBlogRoutes.push(route);
    }
  }

  // 3. Core static pages
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/websites`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/pricing`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/other-products`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/blogs`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${baseUrl}/refund-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
  ];

  return [...staticRoutes, ...uniqueBlogRoutes];
}
