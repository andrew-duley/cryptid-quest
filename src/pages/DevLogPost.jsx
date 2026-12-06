import { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom'
import DOMPurify from 'dompurify';

import NotFound from './NotFound.jsx';

import PageTemplate from '../layout/PageTemplate.jsx';
import Block from '../layout/Block.jsx';
import PageFooter from '../layout/PageFooter.jsx';

import { IMAGE_WIDTHS_HERO } from '../config/imageWidths.js';
import Picture from '../components/Picture.jsx';
 
import '../scss/pages/_dev-log-post.scss';    

export default function DevLogPost() {
  const API_BASE = import.meta.env.VITE_API_BASE_URL;

  const [post, setPost] = useState();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [is404, setIs404] = useState(false);

  const { slug } = useParams();
  
  useEffect(() => {
    setPost();
    setIsLoading(true);
    setError(null);
    setIs404(false);
    fetch(`${API_BASE}/dev-log/${slug}`)
      .then(res => {
        if (res.status === 404) {
          setIs404(true);
          return null;
        }
        if (!res.ok) {
          throw new Error('Error retrieving posts ' + res.statusText);
        }
        return res.json();
      })
      .then(json => {
        if (json === null) {
          return;
        }
        setPost(json.data);
      }) 
      .catch(error => {
        setError("An error has occurred")
        console.log("Error fetching data:", error);
      })
      .finally(() => {
        setIsLoading(false);
      });     
  }, [slug]);

  const safeHTML = useMemo(() => {
    return DOMPurify.sanitize(post?.body ?? '');
  }, [post?.body]);

  if (isLoading) return <p>Loading...</p>

  if (is404) return <NotFound />

  if (error) return <p>{error}</p> 

  return(
    <PageTemplate className="dev-log-post" slug={`dev-log/${slug}`} title={post.title} narrow={true}>

      <Block label="Meta data">
        <div className="dev-log-post__meta">
          {post?.category && (
             <span>Filed in: {post.category} </span>
          )}
          <time dateTime={post.created_at}>
            {new Date(post.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' })}
          </time>
        </div>
        {post?.hero_image_url && (
          <Picture 
            imagePath={post.hero_image_url}
            imageWidths={IMAGE_WIDTHS_HERO}
            alt = {post.hero_image_alt}
            className = "dev-log-post__hero" 
            imgClassName = "dev-log-post__hero-img"
            loading="eager"
            fetchPriority="high"
          />
        )}
        <div className="dev-log-post__post"
          dangerouslySetInnerHTML={{ __html: safeHTML }}
        /> 
      </Block>
  
      <PageFooter />
    </PageTemplate>
  );
}