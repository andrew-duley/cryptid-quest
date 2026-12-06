import React from 'react';
import { Link } from 'react-router-dom';


import { IMAGE_WIDTHS_HERO } from '../config/imageWidths.js';
import Picture from '../components/Picture';

export default function PostCard({ post, basePath }) {

  const plainExcerpt = post.excerpt?.replace(/<[^>]*>/g, "") ?? "";

  return(
    <article className="card post-card">
      
      {post?.hero_image_url && (
        <div className="post-card__media">
          <Picture 
            imagePath={post.hero_image_url}
            imageWidths={IMAGE_WIDTHS_HERO}
            alt={post.hero_image_alt}
            className = "post-card__hero"
            imgClassName = "post-card__hero-img"
            loading="lazy"
          />
        </div>
      )}

      <div className="post-card__body">
        <h2 className="post-card__title">
          <Link to={`/${basePath}/${post.slug}`} className="post-card__link">{post.title}</Link>
        </h2>

        <section className="post-card__meta">
          {post?.category && (
            <span className="post-card__cat pill">{post.category}</span>
          )}
          <time dateTime={post.created_at}>
            {new Date(post.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' })}
          </time>
        </section>

        <p className="post-card__excerpt">{plainExcerpt}</p>
        <span className="post-card__more">Read more</span>
      </div>
      
    </article>
  );
}