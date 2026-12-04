import { useState, useEffect } from 'react';

import TiptapEditor from '../components/TiptapEditor';
import Drafts from '../components/Drafts';
import PublishedPosts from '../components/PublishedPosts';

import PageTemplate from '../layout/PageTemplate';
import Block from '../layout/Block';
import PageFooter from '../layout/PageFooter';

import { IMAGE_WIDTHS_BACKGROUND } from '../config/imageWidths.js';
import Picture from '../components/Picture';

export default function Admin() {
  const API_BASE = import.meta.env.VITE_API_BASE_URL;

  const [authStatus, setAuthStatus] = useState("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState(null);
  const [heroImageAlt, setHeroImageAlt] = useState(null);

  const [draftSuccess, setDraftSuccess] = useState(null);
  const [postSuccess, setPostSuccess] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [draftsError, setDraftsError] = useState(null);
  const [publishedPostsError, setPublishedPostsError] = useState(null);

  const [draftsLoading, setDraftsLoading] = useState(false);
  const [publishedPostsLoading, setPublishedPostsLoading] = useState(false);

  // const [drafts, setDrafts] = useState([]);
  // const [selectedDraft, setSelectedDraft] = useState(null);

  // const [publishedPosts, setPublishedPosts] = useState([]);
  // const [selectedPublishedPost, setSelectedPublishedPost] = useState(null);

  const [drafts, setDrafts] = useState([]);
  const [publishedPosts, setPublishedPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);

  const headers = { "Content-Type": "application/json" };  

  useEffect(() => {
    checkAuth(); 
  }, []);

  async function checkAuth() { 
    setError(null);
    setAuthStatus("checking");
    fetch(`${API_BASE}/admin/me`, { credentials: "include" })
      .then(res => {
        if (!res.ok) return { isAuthed: false, isAdmin: false };
        return res.json();
      })
      .then(json => {
        setAuthStatus(json.isAuthed && json.isAdmin ? "authed" : "guest");
      })
      .catch(err => {
        setError("Unable to verify session.");
        setAuthStatus("guest");
      })
  }

  function handleEmailChange(e) {
    setEmail(e.target.value);
  }

  function handlePasswordChange(e) {
    setPassword(e.target.value)
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError(null);
    const headers = { "Content-Type": "application/json" };
    const res = await fetch(`${API_BASE}/admin/login`, { method: "POST", credentials: "include", headers, body: JSON.stringify({ email, password })});
    const json = await res.json();
    if (!res.ok) {
      setError(json.error?.message ?? "Login failed"); 
      return;
    }
    await checkAuth();
  }

  function handleEditorUpdate(newHtml) {
    setBody(newHtml);
  }

  function handleTitleChange(e) {
    setTitle(e.target.value);
  }

  function handleCategoryChange(e) {
    setCategory(e.target.value);
  }

  function handleHeroImageUrlChange(e) {
    setHeroImageUrl(e.target.value);
  }

  function handleHeroImageAltChange(e) {
    setHeroImageAlt(e.target.value);
  }

  async function handlePostSubmit(status, contentType) {
    setPostSuccess(null);
    setDraftSuccess(null);
   
    if (authStatus !== "authed") {
      setError("You're not logged in!");
      return
    }

    setError(null);
    setIsSubmitting(true);

    let methodToUse;
    let urlToUse;

    if (selectedPost) {
      methodToUse = "PUT";
      urlToUse = `${API_BASE}/admin/posts/${selectedPost.id}`;
    } else {
      methodToUse = "POST";
      urlToUse = `${API_BASE}/admin/posts`;
    }

    try {
      const res = await fetch(urlToUse, { method: methodToUse, credentials: "include", headers, body: JSON.stringify({ title, body, category, status, content_type: contentType, hero_image_url: heroImageUrl, hero_image_alt: heroImageAlt })});

      let json = null;
      
      try {
        json = await res.json(); 
      }
      catch {}

      if (!res.ok) {
        setError(json?.error?.message ?? "Post creation failed"); 
        return;
      }

      if (status === "published") {
        setPostSuccess(selectedPost?.status === "published"
          ? "Pust updated successfully"
          : "Post created successfully");
        setTitle("");
        setHeroImageUrl("");
        setHeroImageAlt("");
        setBody("");
        setCategory(""); 

        await fetchDrafts();
        await fetchPublishedPosts();
      }

      if (status === "draft") {
        setDraftSuccess("Draft saved successfully");
        await fetchDrafts();
      } 
    } catch (error) {
        console.error("Post submission failed:", error);
        setError("Something went wrong. Please try again.");
    } finally {
        setIsSubmitting(false);
    }  
  }

  async function fetchDrafts() {
    setDraftsError(null);
    setDraftsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/admin/drafts`, { method: "GET", credentials: "include"} );

      let json = null;
        
      try {
        json = await res.json(); 
      }
      catch {}

      if (!res.ok) {
        setDraftsError(json?.error?.message ?? "Unable to fetch drafts"); 
        return;
      }

      if (!Array.isArray(json?.data)) {
        setDraftsError(json?.error?.message ?? "Unexpected return value"); 
        return;
      }

      setDrafts(json.data);
    } catch (error) {
        console.error("Draft retrieval failed:", error);
        setDraftsError("Something went wrong. Please try again.");
    } finally {
        setDraftsLoading(false);
    }
  }

  async function fetchPublishedPosts() {
    setPublishedPostsError(null);
    setPublishedPostsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/admin/posts`, { method: "GET", credentials: "include"} );

      let json = null;
        
      try {
        json = await res.json(); 
      }
      catch {}

      if (!res.ok) {
        setPublishedPostsError(json?.error?.message ?? "Unable to fetch published posts"); 
        return;
      }

      if (!Array.isArray(json?.data)) {
        setPublishedPostsError(json?.error?.message ?? "Unexpected return value"); 
        return;
      }

      setPublishedPosts(json.data);
    } catch (error) {
        console.error("Published post retrieval failed:", error);
        setPublishedPostsError("Something went wrong. Please try again.");
    } finally {
        setPublishedPostsLoading(false);
    }
  }

  useEffect(() => {
    if (authStatus === "authed") {
      fetchDrafts();
    }
  }, [authStatus]);

  useEffect(() => {
    if (authStatus === "authed") {
      fetchPublishedPosts();
    }
  }, [authStatus]);

  function onSelectedPost(post) {

    const loadPostIntoForm = () => {
      setTitle(post.title);
      setHeroImageUrl(post.hero_image_url);
      setHeroImageAlt(post.hero_image_alt);
      setBody(post.body);
      setCategory(post.category);
      setSelectedPost(post);
    }

    if (!title && !body) {
      loadPostIntoForm();
    } else {

      if (confirm("Are you sure you want to load this post? Any unsaved changes will be lost.")) {
        loadPostIntoForm();
      }
    }
  }

  async function handleLogout() {
    try {
      const res = await fetch(`${API_BASE}/admin/logout`, {
        method: "POST",
        credentials: "include"
      });

      if (!res.ok) {
        throw new Error("Logout failed");
      }
      setAuthStatus("guest");
    } catch (err) {
      console.log("Logout error:", err);This 
    }
  }

  const loreDrafts = drafts.filter(loreDraft => loreDraft.content_type === 'lore');

  const lorePublishedPosts = publishedPosts.filter(lorePost => lorePost.content_type === 'lore');

  const devLogDrafts = drafts.filter(devLogDraft => devLogDraft.content_type === 'dev_log');

  const devLogPublishedPosts = publishedPosts.filter(devLogPost => devLogPost.content_type === 'dev_log');
  
  const draftsContent = (filteredDrafts) => {

    if (draftsLoading) {
      return <p>Loading drafts...</p>
    }

    if (draftsError) {
      return <p>{draftsError}</p>
    }

    if (filteredDrafts.length === 0) {
      return <p>No drafts yet</p>
    }

    return <Drafts drafts={filteredDrafts} onSelectedPost={onSelectedPost} />
  };

  const publishedPostsContent = (filteredPublishedPosts) => {

    if (publishedPostsLoading) {
      return <p>Loading published posts...</p>
    }

    if (publishedPostsError) {
      return <p>{publishedPostsError}</p>
    }

    if (filteredPublishedPosts.length === 0) {
      return <p>No public posts yet</p>
    }

     return <PublishedPosts publishedPosts={filteredPublishedPosts} onSelectedPost={onSelectedPost} />
  };

  // Logic of what to show in the drafts area
  if (draftsLoading) {
    draftsContent = <p>Loading drafts...</p>
  } else if (draftsError) {
    draftsContent = <p>{draftsError}</p>
  } else if (drafts.length === 0) {
    draftsContent = <p>No drafts yet</p>
  } else {
    draftsContent = <Drafts drafts={drafts} onSelectedDraft={onSelectedDraft} />
  }

  // Logic of what to show in the published posts area
  if (publishedPostsLoading) {
    publishedPostsContent = <p>Loading published posts...</p>
  } else if (publishedPostsError) {
    publishedPostsContent = <p>{publishedPostsError}</p>
  } else if (publishedPosts.length === 0) {
    publishedPostsContent = <p>No published posts yet</p>
  } else {
    publishedPostsContent = <PublishedPosts publishedPosts={publishedPosts} onSelectedPublishedPost={onSelectedPublishedPost} />
  }

  return(
    <PageTemplate 
      slug="admin"
      title="Admin Page"
      className="admin" 
      narrow={true} 
    >

      <Picture 
        imagePath="https://media.cryptid.quest/admin/backgrounds/admin-lake-overlook/admin-lake-overlook-"
        imageWidths={IMAGE_WIDTHS_BACKGROUND}
        className = "admin__background" 
        imgClassName = "admin__background-img"
        loading="eager"
        fetchPriority="high"
      />
      
      {authStatus === "checking" && (
        <Block title="Admin">
          <p>Checking session...</p>
        </Block>
      )}
      
      {authStatus === "guest" && (
        <Block title="Login">
          <div className="admin__login">
            <p>Admin login.</p>
            <form onSubmit={handleLoginSubmit}>
              <div className="admin__email">
                <label htmlFor="email">Email:</label>
                <input type="email" id="email" onChange={handleEmailChange} value={email} required />
              </div>
              
              <div className="admin__password">
                <label htmlFor="password">Password</label>
                <input type="password"  id="password" onChange={handlePasswordChange} value={password} required />
              </div>
          
              <div>
                <button type="submit" className="btn">Log in</button>
              </div>
              
            </form>
          </div>
        </Block>
      )}

      {authStatus === "authed" && (
        <Block title="Authed">
          <form className="admin__post-form">
            <div className="admin__title">
              <label htmlFor="title">Title:</label>
              <input type="text" id="title" onChange={handleTitleChange} value={title} required />
            </div>

            <div className="admin__hero-image">
              <div className="admin__hero-image--url">
                <label htmlFor="hero-image-url">Hero Image URL:</label>
                <input type="text" id="hero-image-url" onChange={handleHeroImageUrlChange} value={heroImageUrl} />
              </div>
              <div className="admin__hero-image--alt">
                <label htmlFor="hero-image-alt">Hero Image Alt:</label>
                <input type="text" id="hero-image-alt" onChange={handleHeroImageAltChange} value={heroImageAlt} />
              </div>
            </div>

            <div className="admin__body">
              <label htmlFor="body">Body:</label>
              <TiptapEditor body={body} onEditorChange={handleEditorUpdate} />
            </div>

            <div className="admin__category">
              <label htmlFor="category">Category:</label>
              <input type="text" id="category" onChange={handleCategoryChange} value={category} />
            </div>

            <div className="admin__post-actions">

              <div className="admin__lore-actions">
                <button type="button" className="btn" onClick={() => {handlePostSubmit('draft', 'lore')}} disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : selectedPost?.status === 'draft' ? "Update Lore Draft" : selectedPost?.status === 'published' ? "Unpublish to Lore Draft" : "Save as Lore Draft"}
                </button>
                <button type="button" className="btn" onClick={() => {handlePostSubmit('published', 'lore')}} disabled={isSubmitting}>
                {isSubmitting ? "Posting..." : selectedPost?.status === 'published' ? "Update Lore Post" : "Publish Lore Post"}
                </button>
              </div>

              <div className="admin__dev-log-actions">
                <button type="button" className="btn" onClick={() => {handlePostSubmit('draft', 'dev_log')}} disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : selectedPost?.status === 'draft' ? "Update Dev Log Draft" : selectedPost?.status === 'published' ? "Unpublish to Dev Log Draft" : "Save as Dev Log Draft"}
                </button>
                <button type="button" className="btn" onClick={() => {handlePostSubmit('published', 'dev_log')}} disabled={isSubmitting}>
                {isSubmitting ? "Posting..." : selectedPost?.status === 'published' ? "Update Dev Log Post" : "Publish Dev Log Post"}
                </button>
              </div>
            </div>
          </form>

          <section className="admin__posts">
            <div className="admin__lore">
              <div className="admin__lore-drafts">
                {draftsContent(loreDrafts)}
              </div>
              <div className="admin__lore-published-posts">
                {publishedPostsContent(lorePublishedPosts)}
              </div>
            </div>
            
            <div className="admin__dev-log">
              <div className="admin__dev-log-drafts">
                {draftsContent(devLogDrafts)}
              </div>
              <div className="admin__dev-log-published-posts">
                {publishedPostsContent(devLogPublishedPosts)}
              </div>
            </div>
          </section>
          
        </Block>
      )}

      <Block title="Post Status">
        {draftSuccess && <p className="success">{draftSuccess}</p>}
        {postSuccess && <p className="success">{postSuccess}</p>}
      </Block>

      <Block title="Status/Errors">
        <p>Auth status: {authStatus}</p>
        {error && <p className="error">{error}</p>}
      </Block>

      {authStatus === "authed" && (
        <Block title="Logout">
          <button type="button" className="btn" onClick={handleLogout}>Logout</button>
        </Block>
      )}
  
      <PageFooter />
    </PageTemplate>
  );
}