
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

// Local backend is used during development.
// Render backend is used after deployment.
const API_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/blogs`
  : "http://localhost:5000/blogs";

const emptyForm = {
  title: "",
  author: "",
  category: "Lifestyle",
  content: "",
  images: "",
  videos: ""
};

const categories = [
  "Lifestyle",
  "Technology",
  "Travel",
  "Food",
  "Creativity",
  "Inspiration",
  "Education",
  "Other"
];

function getWordCount(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function getVideoEmbed(url) {
  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("youtube.com")) {
      const videoId = parsed.searchParams.get("v");
      return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
    }

    if (parsed.hostname === "youtu.be") {
      return `https://www.youtube.com/embed${parsed.pathname}`;
    }

    return url;
  } catch {
    return "";
  }
}

function App() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [selectedBlog, setSelectedBlog] = useState(null);

  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Fetch all blogs from JSON Server
  const fetchBlogs = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(API_URL);
      setBlogs(response.data);
    } catch (err) {
      setError(
        "Unable to load blogs. Please check your internet connection or backend server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  // Search blogs by keyword
  const filteredBlogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return blogs;

    return blogs.filter((blog) => {
      const searchableText = [
        blog.title,
        blog.author,
        blog.category,
        blog.content
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(keyword);
    });
  }, [blogs, search]);

  const wordCount = getWordCount(formData.content);

  // Open the form for adding a blog
  const openAddForm = () => {
    setEditingBlog(null);
    setFormData(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  // Open the form for editing an existing blog
  const openEditForm = (blog) => {
    setEditingBlog(blog);

    setFormData({
      title: blog.title || "",
      author: blog.author || "",
      category: blog.category || "Lifestyle",
      content: blog.content || "",
      images: (blog.images || []).join("\n"),
      videos: (blog.videos || []).join("\n")
    });

    setFormError("");
    setSelectedBlog(null);
    setShowForm(true);
  };

  // Handle form field changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    if (name === "content" && getWordCount(value) > 1000) {
      setFormError("Blog content cannot exceed 1000 words.");
    } else {
      setFormError("");
    }
  };

  // Convert image and video text into arrays
  const prepareMedia = (value) => {
    return value
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
  };

  // Add a new blog or update an existing one
  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!formData.title.trim()) {
      setFormError("Please enter a blog title.");
      return;
    }

    if (!formData.author.trim()) {
      setFormError("Please enter the author's name.");
      return;
    }

    if (!formData.content.trim()) {
      setFormError("Please write some blog content.");
      return;
    }

    if (wordCount > 1000) {
      setFormError("Blog content cannot exceed 1000 words.");
      return;
    }

    const invalidImage = prepareMedia(formData.images).some((url) => {
      try {
        const parsed = new URL(url);
        return !["http:", "https:"].includes(parsed.protocol);
      } catch {
        return true;
      }
    });

    const invalidVideo = prepareMedia(formData.videos).some((url) => {
      try {
        const parsed = new URL(url);
        return !["http:", "https:"].includes(parsed.protocol);
      } catch {
        return true;
      }
    });

    if (invalidImage || invalidVideo) {
      setFormError("Please enter valid image and video URLs.");
      return;
    }

    const blogData = {
      title: formData.title.trim(),
      author: formData.author.trim(),
      category: formData.category,
      content: formData.content.trim(),
      images: prepareMedia(formData.images),
      videos: prepareMedia(formData.videos),
      createdAt: editingBlog
        ? editingBlog.createdAt
        : new Date().toISOString()
    };

    setSaving(true);

    try {
      if (editingBlog) {
        // UPDATE operation
        await axios.put(`${API_URL}/${editingBlog.id}`, blogData);
      } else {
        // CREATE operation
        await axios.post(API_URL, {
          id: crypto.randomUUID(),
          ...blogData
        });
      }

      setShowForm(false);
      setEditingBlog(null);
      setFormData(emptyForm);

      await fetchBlogs();
    } catch (err) {
      setFormError(
        "Something went wrong while saving your blog. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete a blog
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this blog post?"
    );

    if (!confirmed) return;

    try {
      await axios.delete(`${API_URL}/${id}`);
      setSelectedBlog(null);
      await fetchBlogs();
    } catch (err) {
      setError("Unable to delete the blog. Please try again.");
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingBlog(null);
    setFormData(emptyForm);
    setFormError("");
  };

  return (
    <div className="app">
      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-mark">B.</span>
          <span>the journal<span className="brand-dot">.</span></span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#stories">Stories</a>
          <a href="#about">About</a>
        </nav>

        <button className="nav-write-btn" onClick={openAddForm}>
          Write a story <span>↗</span>
        </button>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">
              <span className="eyebrow-line"></span>
              A SPACE FOR YOUR THOUGHTS
            </span>

            <h1>
              Stories worth
              <br />
              <span>sharing.</span>
            </h1>

            <p>
              Ideas, experiences, and little things that make life
              interesting. Find your next favourite read.
            </p>

            <a href="#stories" className="hero-link">
              Explore stories <span>↓</span>
            </a>
          </div>

          <div className="hero-visual">
            <div className="hero-image">
              <img
                src="https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1000"
                alt="Notebook and writing desk"
              />
            </div>
            <div className="hero-note">
              <span className="note-star">✳</span>
              <p>
                Every story
                <br />
                begins somewhere.
              </p>
            </div>
            <span className="hero-number">01 — 09</span>
          </div>
        </section>

        <section className="stories-section" id="stories">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-line"></span>
                THE COLLECTION
              </span>
              <h2>Latest stories<span>.</span></h2>
              <p className="section-subtitle">
                A collection of thoughts, perspectives and discoveries.
              </p>
            </div>

            <button className="add-story-btn" onClick={openAddForm}>
              <span>+</span> Add new story
            </button>
          </div>

          <div className="search-bar">
            <span className="search-icon">⌕</span>
            <input
              type="text"
              placeholder="Search by title, author, category or keyword..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button
                className="clear-search"
                onClick={() => setSearch("")}
              >
                Clear
              </button>
            )}
          </div>

          <div className="results-row">
            <span>
              {search
                ? `SEARCH RESULTS (${filteredBlogs.length})`
                : `ALL STORIES (${filteredBlogs.length})`}
            </span>
            <span>READ SOMETHING INTERESTING TODAY</span>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="loader"></div>
              <p>Gathering stories for you...</p>
            </div>
          ) : error ? (
            <div className="message-state error-state">
              <span>!</span>
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button onClick={fetchBlogs}>Try again</button>
            </div>
          ) : filteredBlogs.length === 0 ? (
            <div className="message-state empty-state">
              <span className="empty-icon">✳</span>
              <h3>{search ? "No stories found" : "Nothing here yet"}</h3>
              <p>
                {search
                  ? "Try another keyword or clear your search."
                  : "Be the first to share a story with the world."}
              </p>
              {search ? (
                <button onClick={() => setSearch("")}>Clear search</button>
              ) : (
                <button onClick={openAddForm}>Write your first story</button>
              )}
            </div>
          ) : (
            <div className="blog-grid">
              {filteredBlogs.map((blog, index) => (
                <article className="blog-card" key={blog.id}>
                  <div className="card-image">
                    {blog.images && blog.images.length > 0 ? (
                      <img
                        src={blog.images[0]}
                        alt={blog.title}
                        onError={(event) => {
                          event.currentTarget.src =
                            "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1000";
                        }}
                      />
                    ) : (
                      <div className="image-placeholder">
                        <span>THE JOURNAL</span>
                        <span className="placeholder-mark">B.</span>
                      </div>
                    )}

                    <span className="card-category">{blog.category}</span>
                    <span className="card-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="card-body">
                    <div className="card-meta">
                      <span>{blog.author}</span>
                      <span className="meta-dot"></span>
                      <span>{formatDate(blog.createdAt)}</span>
                    </div>

                    <h3>{blog.title}</h3>

                    <p className="card-excerpt">
                      {blog.content.length > 125
                        ? `${blog.content.slice(0, 125)}...`
                        : blog.content}
                    </p>

                    <div className="card-footer">
                      <button
                        className="read-link"
                        onClick={() => setSelectedBlog(blog)}
                      >
                        Read story <span>↗</span>
                      </button>

                      <div className="card-actions">
                        <button
                          className="icon-action edit-action"
                          title="Edit blog"
                          onClick={() => openEditForm(blog)}
                        >
                          Edit
                        </button>
                        <button
                          className="icon-action delete-action"
                          title="Delete blog"
                          onClick={() => handleDelete(blog.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="quote-section" id="about">
          <span className="quote-symbol">“</span>
          <p>
            A good story is never just words.
            <br />
            It is a little piece of someone's world.
          </p>
          <span className="quote-caption">THE JOURNAL — A PLACE TO SHARE</span>
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="footer-brand">
          the journal<span>.</span>
        </a>
        <p>Made for stories that deserve to be told.</p>
        <span>© 2026 THE JOURNAL</span>
      </footer>

      {/* ADD / EDIT BLOG FORM */}
      {showForm && (
        <div className="modal-backdrop" onMouseDown={closeForm}>
          <div
            className="form-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  <span className="eyebrow-line"></span>
                  YOUR CREATIVE SPACE
                </span>
                <h2>{editingBlog ? "Edit your story" : "Write a story"}</h2>
                <p>
                  {editingBlog
                    ? "Make changes to your blog post."
                    : "Every great story starts with an idea."}
                </p>
              </div>

              <button className="close-btn" onClick={closeForm}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label htmlFor="title">BLOG TITLE *</label>
                  <input
                    id="title"
                    name="title"
                    type="text"
                    placeholder="Give your story a beautiful title..."
                    value={formData.title}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="author">AUTHOR NAME *</label>
                  <input
                    id="author"
                    name="author"
                    type="text"
                    placeholder="Your name"
                    value={formData.author}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="category">CATEGORY</label>
                  <select
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full-width">
                  <div className="label-row">
                    <label htmlFor="content">YOUR STORY *</label>
                    <span className={wordCount > 1000 ? "word-limit" : ""}>
                      {wordCount} / 1000 words
                    </span>
                  </div>
                  <textarea
                    id="content"
                    name="content"
                    placeholder="Start writing your thoughts here..."
                    value={formData.content}
                    onChange={handleChange}
                    rows="9"
                    required
                  ></textarea>
                  <div className="word-progress">
                    <div
                      className={wordCount > 1000 ? "progress-over" : ""}
                      style={{
                        width: `${Math.min(wordCount / 10, 100)}%`
                      }}
                    ></div>
                  </div>
                  <small>Maximum allowed content: 1000 words.</small>
                </div>

                <div className="form-group full-width">
                  <label htmlFor="images">IMAGE URLS</label>
                  <textarea
                    id="images"
                    name="images"
                    placeholder={"Paste image URLs here.\nUse one URL per line."}
                    value={formData.images}
                    onChange={handleChange}
                    rows="3"
                  ></textarea>
                  <small>
                    Optional. Add multiple image links, one per line.
                  </small>
                </div>

                <div className="form-group full-width">
                  <label htmlFor="videos">VIDEO URLS</label>
                  <textarea
                    id="videos"
                    name="videos"
                    placeholder={"Paste YouTube or video URLs here.\nUse one URL per line."}
                    value={formData.videos}
                    onChange={handleChange}
                    rows="3"
                  ></textarea>
                  <small>
                    Optional. YouTube links and direct video links are supported.
                  </small>
                </div>
              </div>

              {formError && (
                <div className="form-error">
                  <span>!</span> {formError}
                </div>
              )}

              <div className="form-buttons">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-btn"
                  disabled={saving || wordCount > 1000}
                >
                  {saving
                    ? "Saving..."
                    : editingBlog
                      ? "Save changes ↗"
                      : "Publish story ↗"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW FULL BLOG */}
      {selectedBlog && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setSelectedBlog(null)}
        >
          <div
            className="detail-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="close-btn detail-close"
              onClick={() => setSelectedBlog(null)}
            >
              ×
            </button>

            <div className="detail-top">
              <span className="detail-category">
                {selectedBlog.category}
              </span>
              <span>{formatDate(selectedBlog.createdAt)}</span>
            </div>

            <h2>{selectedBlog.title}</h2>

            <p className="detail-author">
              Written by <strong>{selectedBlog.author}</strong>
            </p>

            {selectedBlog.images?.map((image, index) => (
              <img
                className="detail-image"
                src={image}
                alt={`${selectedBlog.title} ${index + 1}`}
                key={`${image}-${index}`}
              />
            ))}

            <div className="detail-content">{selectedBlog.content}</div>

            {selectedBlog.videos?.length > 0 && (
              <div className="detail-videos">
                <h3>Videos</h3>
                {selectedBlog.videos.map((video, index) => {
                  const embedUrl = getVideoEmbed(video);

                  return (
                    <div className="video-container" key={`${video}-${index}`}>
                      {embedUrl ? (
                        <iframe
                          src={embedUrl}
                          title={`Blog video ${index + 1}`}
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                        ></iframe>
                      ) : (
                        <a href={video} target="_blank" rel="noreferrer">
                          Open video {index + 1}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="detail-actions">
              <button
                className="cancel-btn"
                onClick={() => setSelectedBlog(null)}
              >
                Close
              </button>
              <button
                className="submit-btn"
                onClick={() => openEditForm(selectedBlog)}
              >
                Edit story ↗
              </button>
              <button
                className="detail-delete"
                onClick={() => handleDelete(selectedBlog.id)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
