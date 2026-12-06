import { useEffect, useState } from 'react';

import PageTemplate from '../layout/PageTemplate.jsx';
import Block from '../layout/Block.jsx';
import PageFooter from '../layout/PageFooter.jsx';

import PostCard from '../components/PostCard.jsx';
import CraftTeaser from '../sections/CraftTeaser';

import '../scss/pages/_dev-log.scss';  

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export default function DevLog() {

  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
 
  useEffect(() => {
    setIsLoading(true);
    setError(null);

    fetch(`${API_BASE}/dev-log?limit=10`)
      .then(res => {
        if (!res.ok) {
          throw new Error('Error retrieving posts ' + res.statusText);
        }
        return res.json(); 
      })
      .then(json => {
        setPosts(json.data ?? []);
        setError(null);
      })
      .catch(error => {
        setPosts([]);
        setError("An error has occurred")
        console.log("Error fetching data:", error);
      })
      .finally(() => {
        setIsLoading(false);
      });     
  }, []); 

  return(
    <PageTemplate slug="dev-log" title="Dev Log" description="A look behind the scenes at the development of Cryptid Quest" className="dev-log">

      <Block label="Dev Log">

        {isLoading && !error && ( 
          <p className="dev-log__loading">Loading posts...</p> 
        )}

        {error && !isLoading && (
          <p className="dev-log__error">{error}</p>
        )}

        {!isLoading && !error && posts.length === 0 && (
          <div className="dev-log__posts-none">
            <p>No posts yet—check back soon</p>
          </div>
        )}
      </Block>

      
      {!isLoading && !error && posts.length > 0 &&
      <Block title="Latest Entries">
        <div className="card-grid dev-log__newest-posts">
          {posts.map(p => (
              <PostCard key={p.id ?? p.slug} post={p} basePath="dev-log" />
          ))}
        </div>
      </Block>}
 
      {!isLoading && !error && posts.length > 3 &&
      <Block title="More from the Fire">
        <div className="card-grid the-lore__archive-posts">
          {posts.slice(3).map(p => (
            <PostCard key={p.id ?? p.slug} post={p} />
          ))}
        </div>
      </Block>}

      <CraftTeaser /> 

      <PageFooter />
    </PageTemplate>
  );
}