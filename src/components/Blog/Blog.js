// @flow
import React from 'react'
import BlogCard from './BlogCard'
import { usePosts } from './blogPosts'

const Blog = ({ language }: { language: number }) => {
  document.title = 'RoBorregos | Blog'
  const { posts, loading } = usePosts()

  return (
    <section className="px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <h1 className="section-title mb-10">Blog</h1>
        {loading ? (
          <p className="text-gray-400">{language === 0 ? 'Cargando…' : 'Loading…'}</p>
        ) : null}
        {!loading && posts.length === 0 ? (
          <p className="text-gray-400">{language === 0 ? 'Próximamente.' : 'Coming soon.'}</p>
        ) : null}
        {posts.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-3">
            {posts.map((post) => (
              <BlogCard key={post.slug} post={post} language={language} />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

export default Blog
