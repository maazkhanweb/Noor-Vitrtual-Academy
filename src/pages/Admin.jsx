import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getAdminToken, setAdminToken } from "../api";
import {
  DEFAULT_YOUTUBE_VIDEOS,
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
} from "../utils/youtube";
import { DEFAULT_COURSES } from "../utils/courses";
import "./Admin.css";

function Admin() {
  const [token, setToken] = useState(() => getAdminToken());
  const [authChecking, setAuthChecking] = useState(() => Boolean(getAdminToken()));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState("videos");

  /* Video management state */
  const [videos, setVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(() => Boolean(getAdminToken()));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  /* Add / Edit form state */
  const [editingId, setEditingId] = useState(null);
  const [titleInput, setTitleInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [formError, setFormError] = useState("");

  /* Admissions tab state */
  const [admissions, setAdmissions] = useState([]);
  const [admissionsLoading, setAdmissionsLoading] = useState(false);
  const [admissionsError, setAdmissionsError] = useState("");

  /* Courses CRUD state */
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesLoaded, setCoursesLoaded] = useState(false);
  const [coursesSaving, setCoursesSaving] = useState(false);
  const [coursesDirty, setCoursesDirty] = useState(false);
  const [coursesFeedback, setCoursesFeedback] = useState({ type: "", message: "" });
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseTitle, setCourseTitle] = useState("");
  const [courseNumber, setCourseNumber] = useState("");
  const [courseDescription, setCourseDescription] = useState("");
  const [courseImage, setCourseImage] = useState("");
  const [courseFormError, setCourseFormError] = useState("");

  const extractedPreviewId = extractYouTubeVideoId(urlInput);

  /* Verify existing session token on mount */
  useEffect(() => {
    if (!token) {
      return;
    }
    let active = true;
    api("auth", { token })
      .then(() => {
        if (active) setAuthChecking(false);
      })
      .catch(() => {
        if (active) {
          setAdminToken("");
          setToken("");
          setAuthChecking(false);
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  /* Load videos after login */
  useEffect(() => {
    if (!token || authChecking) return;
    let active = true;
    const loadVideos = async () => {
      try {
        const list = await api("videos");
        if (!active) return;
        const normalized = Array.isArray(list) && list.length
          ? list
          : DEFAULT_YOUTUBE_VIDEOS;
        setVideos(
          normalized.map((v, i) => ({
            id: v.id || `vid-${i + 1}-${v.videoId}`,
            title: v.title || "",
            videoId: v.videoId || "",
          }))
        );
        setDirty(false);
      } catch {
        if (active) {
          setVideos(DEFAULT_YOUTUBE_VIDEOS);
          setFeedback({
            type: "error",
            message: "Could not load saved videos from the server. Showing defaults.",
          });
        }
      } finally {
        if (active) setVideosLoading(false);
      }
    };
    loadVideos();
    return () => {
      active = false;
    };
  }, [token, authChecking]);

  /* Load admissions when switching to Admissions tab */
  useEffect(() => {
    if (!token || authChecking || activeTab !== "admissions") return;
    let active = true;
    const loadAdmissions = async () => {
      try {
        const list = await api("admissions", { token });
        if (active) {
          setAdmissions(Array.isArray(list) ? list : []);
          setAdmissionsError("");
        }
      } catch (err) {
        if (active) {
          setAdmissionsError(err.message || "Failed to load admissions.");
        }
      } finally {
        if (active) setAdmissionsLoading(false);
      }
    };
    loadAdmissions();
    return () => {
      active = false;
    };
  }, [token, authChecking, activeTab]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError("");

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setLoginError("Please enter both admin username and password.");
      return;
    }

    setLoggingIn(true);
    try {
      const data = await api("auth", {
        method: "POST",
        body: { username: trimmedUsername, password },
      });
      if (data?.token) {
        setAdminToken(data.token);
        setVideosLoading(true);
        setAuthChecking(true);
        setToken(data.token);
        setUsername("");
        setPassword("");
      } else {
        setLoginError("Authentication failed. Please try again.");
      }
    } catch (err) {
      setLoginError(err.message || "Invalid username or password.");
    } finally {
      setLoggingIn(false);
    }
  };

  /* Load courses when switching to Manage Courses tab */
  useEffect(() => {
    if (!token || authChecking || activeTab !== "courses" || coursesLoaded) return;
    let active = true;
    const loadCourses = async () => {
      try {
        const list = await api("courses");
        if (!active) return;
        const normalized = Array.isArray(list) && list.length
          ? list
          : DEFAULT_COURSES;
        setCourses(
          normalized.map((c, i) => ({
            id: c.id || `course-${i + 1}-${c.number || i + 1}`,
            number: c.number || String(i + 1).padStart(2, "0"),
            title: c.title || "",
            description: c.description || "",
            image: c.image || "",
          }))
        );
        setCoursesDirty(false);
      } catch {
        if (active) {
          setCourses(DEFAULT_COURSES);
          setCoursesFeedback({
            type: "error",
            message: "Could not load saved courses from the server. Showing defaults.",
          });
        }
      } finally {
        if (active) {
          setCoursesLoading(false);
          setCoursesLoaded(true);
        }
      }
    };
    loadCourses();
    return () => {
      active = false;
    };
  }, [token, authChecking, activeTab, coursesLoaded]);

  const handleTabChange = (tab) => {
    if (tab === "admissions" && activeTab !== "admissions") {
      setAdmissionsLoading(true);
      setAdmissionsError("");
    }
    if (tab === "courses" && activeTab !== "courses" && !coursesLoaded) {
      setCoursesLoading(true);
      setCoursesFeedback({ type: "", message: "" });
    }
    setActiveTab(tab);
  };

  const handleLogout = () => {
    setAdminToken("");
    setToken("");
    setFeedback({ type: "", message: "" });
    setDirty(false);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitleInput("");
    setUrlInput("");
    setFormError("");
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    setFormError("");
    setFeedback({ type: "", message: "" });

    const cleanTitle = titleInput.trim();
    if (!cleanTitle) {
      setFormError("Please enter a video title.");
      return;
    }

    const videoId = extractYouTubeVideoId(urlInput);
    if (!videoId) {
      setFormError(
        "Please enter a valid YouTube URL (watch?v=, youtu.be/, embed/, shorts/, or m.youtube.com/watch?v=)."
      );
      return;
    }

    if (editingId) {
      setVideos((prev) =>
        prev.map((v) =>
          v.id === editingId ? { ...v, title: cleanTitle, videoId } : v
        )
      );
      setFeedback({
        type: "info",
        message: "Video updated locally. Click \"Save Changes\" to publish to the Home page.",
      });
    } else {
      const newVideo = {
        id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        videoId,
      };
      setVideos((prev) => [...prev, newVideo]);
      setFeedback({
        type: "info",
        message: "Video added to the list. Click \"Save Changes\" to publish to the Home page.",
      });
    }

    setDirty(true);
    resetForm();
  };

  const handleEdit = (video) => {
    setEditingId(video.id);
    setTitleInput(video.title);
    setUrlInput(getYouTubeWatchUrl(video.videoId));
    setFormError("");
    setFeedback({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id) => {
    const target = videos.find((v) => v.id === id);
    if (!target) return;
    const confirmed = window.confirm(`Delete "${target.title}" from the list?`);
    if (!confirmed) return;

    setVideos((prev) => prev.filter((v) => v.id !== id));
    if (editingId === id) {
      resetForm();
    }
    setDirty(true);
    setFeedback({
      type: "info",
      message: "Video removed. Click \"Save Changes\" to publish the updated list.",
    });
  };

  const moveVideo = (index, direction) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= videos.length) return;
    setVideos((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
    setDirty(true);
    setFeedback({
      type: "info",
      message: "Video order changed. Click \"Save Changes\" to publish.",
    });
  };

  const handleSaveChanges = async () => {
    setSaving(true);
    setFeedback({ type: "", message: "" });
    try {
      const saved = await api("videos", {
        method: "PUT",
        body: { videos },
        token,
      });
      setVideos(Array.isArray(saved) ? saved : videos);
      setDirty(false);
      setFeedback({
        type: "success",
        message: "Changes saved! The Home page YouTube section is now updated.",
      });
    } catch (err) {
      if (err.status === 401) {
        setAdminToken("");
        setToken("");
      }
      setFeedback({
        type: "error",
        message: err.message || "Failed to save changes. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  /* Courses CRUD handlers */
  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCourseTitle("");
    setCourseNumber("");
    setCourseDescription("");
    setCourseImage("");
    setCourseFormError("");
  };

  const handleCourseFormSubmit = (event) => {
    event.preventDefault();
    setCourseFormError("");
    setCoursesFeedback({ type: "", message: "" });

    const cleanTitle = courseTitle.trim();
    const cleanDescription = courseDescription.trim();
    const cleanImage = courseImage.trim();
    const cleanNumber = courseNumber.trim();

    if (!cleanTitle) {
      setCourseFormError("Please enter a course title.");
      return;
    }
    if (!cleanDescription) {
      setCourseFormError("Please enter a course description.");
      return;
    }
    if (cleanImage) {
      const isRelative = cleanImage.startsWith("/");
      let isValidHttp = false;
      if (!isRelative) {
        try {
          const parsed = new URL(cleanImage);
          isValidHttp =
            parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          isValidHttp = false;
        }
      }
      if (!isRelative && !isValidHttp) {
        setCourseFormError(
          'Course image must be a valid http(s) URL or a path starting with "/".'
        );
        return;
      }
    }

    if (editingCourseId) {
      setCourses((prev) =>
        prev.map((c, idx) =>
          c.id === editingCourseId
            ? {
                ...c,
                number: cleanNumber || c.number || String(idx + 1).padStart(2, "0"),
                title: cleanTitle,
                description: cleanDescription,
                image: cleanImage,
              }
            : c
        )
      );
      setCoursesFeedback({
        type: "info",
        message: 'Course updated locally. Click "Save Changes" to publish to the Courses page.',
      });
    } else {
      const nextNum =
        cleanNumber || String(courses.length + 1).padStart(2, "0");
      const newCourse = {
        id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        number: nextNum,
        title: cleanTitle,
        description: cleanDescription,
        image: cleanImage,
      };
      setCourses((prev) => [...prev, newCourse]);
      setCoursesFeedback({
        type: "info",
        message: 'Course added to the list. Click "Save Changes" to publish to the Courses page.',
      });
    }

    setCoursesDirty(true);
    resetCourseForm();
  };

  const handleEditCourse = (course) => {
    setEditingCourseId(course.id);
    setCourseNumber(course.number || "");
    setCourseTitle(course.title || "");
    setCourseDescription(course.description || "");
    setCourseImage(course.image || "");
    setCourseFormError("");
    setCoursesFeedback({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteCourse = (id) => {
    const target = courses.find((c) => c.id === id);
    if (!target) return;
    const confirmed = window.confirm(`Delete course "${target.title}" from the list?`);
    if (!confirmed) return;

    setCourses((prev) => prev.filter((c) => c.id !== id));
    if (editingCourseId === id) {
      resetCourseForm();
    }
    setCoursesDirty(true);
    setCoursesFeedback({
      type: "info",
      message: 'Course removed. Click "Save Changes" to publish the updated list.',
    });
  };

  const moveCourse = (index, direction) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= courses.length) return;
    setCourses((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy.map((item, idx) => ({
        ...item,
        number: String(idx + 1).padStart(2, "0"),
      }));
    });
    setCoursesDirty(true);
    setCoursesFeedback({
      type: "info",
      message: 'Course order changed. Click "Save Changes" to publish.',
    });
  };

  const handleSaveCourses = async () => {
    setCoursesSaving(true);
    setCoursesFeedback({ type: "", message: "" });
    try {
      const saved = await api("courses", {
        method: "PUT",
        body: { courses },
        token,
      });
      setCourses(Array.isArray(saved) ? saved : courses);
      setCoursesDirty(false);
      setCoursesFeedback({
        type: "success",
        message: "Courses saved! The public Courses page is now updated.",
      });
    } catch (err) {
      if (err.status === 401) {
        setAdminToken("");
        setToken("");
      }
      setCoursesFeedback({
        type: "error",
        message: err.message || "Failed to save courses. Please try again.",
      });
    } finally {
      setCoursesSaving(false);
    }
  };

  if (authChecking) {
    return (
      <main className="admin-page admin-centered">
        <div className="admin-card admin-login-card">
          <p className="admin-muted">Checking admin session…</p>
        </div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="admin-page admin-centered">
        <div className="admin-card admin-login-card">
          <span className="admin-eyebrow">NOOR VIRTUAL ACADEMY</span>
          <h1>Admin Panel</h1>
          <p className="admin-subtitle">
            Sign in to manage Home page YouTube videos and view admission requests.
          </p>

          <form onSubmit={handleLogin} className="admin-form">
            <div className="admin-field">
              <label htmlFor="admin-username">Admin Username</label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                required
                placeholder="Enter admin username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-password">Admin Password</label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {loginError && (
              <div className="admin-alert error" role="alert">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="admin-btn admin-btn-primary admin-btn-full"
              disabled={loggingIn}
            >
              {loggingIn ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <Link to="/" className="admin-back-link">
            ← Back to Website
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div className="admin-container admin-header-inner">
          <div>
            <span className="admin-eyebrow">NOOR VIRTUAL ACADEMY</span>
            <h1>Admin Dashboard</h1>
          </div>

          <div className="admin-header-actions">
            <Link to="/" className="admin-btn admin-btn-ghost">
              View Website
            </Link>
            <button
              type="button"
              className="admin-btn admin-btn-outline"
              onClick={handleLogout}
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <div className="admin-container admin-body">
        <nav className="admin-tabs" aria-label="Admin sections">
          <button
            type="button"
            className={`admin-tab ${activeTab === "videos" ? "active" : ""}`}
            onClick={() => handleTabChange("videos")}
          >
            Home Page Videos ({videos.length})
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === "courses" ? "active" : ""}`}
            onClick={() => handleTabChange("courses")}
          >
            Manage Courses{coursesLoaded ? ` (${courses.length})` : ""}
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === "admissions" ? "active" : ""}`}
            onClick={() => handleTabChange("admissions")}
          >
            Submitted Forms
          </button>
        </nav>

        {activeTab === "videos" && (
          <section className="admin-section">
            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>{editingId ? "Edit YouTube Video" : "Add YouTube Video"}</h2>
                  <p className="admin-muted">
                    Supports watch?v=, youtu.be/, embed/, shorts/, and m.youtube.com/watch?v= URLs.
                  </p>
                </div>
                {editingId && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost"
                    onClick={resetForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleFormSubmit} className="admin-form">
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label htmlFor="video-title">Video Title</label>
                    <input
                      id="video-title"
                      type="text"
                      maxLength={120}
                      placeholder="e.g. Noor Virtual Academy Introduction"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="video-url">YouTube Video URL</label>
                    <input
                      id="video-url"
                      type="text"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                    />
                  </div>
                </div>

                {urlInput.trim() && (
                  <div className="admin-id-preview">
                    {extractedPreviewId ? (
                      <span className="admin-badge success">
                        Detected Video ID: <code>{extractedPreviewId}</code>
                      </span>
                    ) : (
                      <span className="admin-badge error">
                        Invalid YouTube URL format
                      </span>
                    )}
                  </div>
                )}

                {formError && (
                  <div className="admin-alert error" role="alert">
                    {formError}
                  </div>
                )}

                <div className="admin-form-actions">
                  <button type="submit" className="admin-btn admin-btn-primary">
                    {editingId ? "Update Video in List" : "Add Video to List"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-outline"
                      onClick={resetForm}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Home Page Videos</h2>
                  <p className="admin-muted">
                    Use Up/Down to change order. Click Save Changes to publish updates to the live Home page.
                  </p>
                </div>

                <div className="admin-save-bar">
                  {dirty && (
                    <span className="admin-badge warn">Unsaved changes</span>
                  )}
                  <button
                    type="button"
                    className="admin-btn admin-btn-gold"
                    onClick={handleSaveChanges}
                    disabled={saving || videosLoading}
                  >
                    {saving ? "Saving…" : "Save Changes"}
                  </button>
                </div>
              </div>

              {feedback.message && (
                <div className={`admin-alert ${feedback.type}`} role="status">
                  {feedback.message}
                </div>
              )}

              {videosLoading ? (
                <p className="admin-muted">Loading videos…</p>
              ) : videos.length === 0 ? (
                <p className="admin-muted">
                  No videos added yet. Use the form above to add your first video.
                </p>
              ) : (
                <div className="admin-video-list">
                  {videos.map((video, index) => (
                    <article className="admin-video-item" key={video.id || video.videoId}>
                      <img
                        src={getYouTubeThumbnailUrl(video.videoId)}
                        alt={video.title}
                        className="admin-video-thumb"
                      />

                      <div className="admin-video-info">
                        <span className="admin-video-order">#{index + 1}</span>
                        <h3>{video.title}</h3>
                        <div className="admin-video-meta">
                          <span>ID: <code>{video.videoId}</code></span>
                          <a
                            href={getYouTubeWatchUrl(video.videoId)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Open on YouTube ↗
                          </a>
                        </div>
                      </div>

                      <div className="admin-video-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-ghost"
                          onClick={() => moveVideo(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move ${video.title} up`}
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-ghost"
                          onClick={() => moveVideo(index, 1)}
                          disabled={index === videos.length - 1}
                          aria-label={`Move ${video.title} down`}
                          title="Move down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-outline"
                          onClick={() => handleEdit(video)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-danger"
                          onClick={() => handleDelete(video.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "courses" && (
          <section className="admin-section">
            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>{editingCourseId ? "Edit Course" : "Add New Course"}</h2>
                  <p className="admin-muted">
                    Add or update courses shown on the public Courses page.
                  </p>
                </div>
                {editingCourseId && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost"
                    onClick={resetCourseForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleCourseFormSubmit} className="admin-form">
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label htmlFor="course-title">Course Title *</label>
                    <input
                      id="course-title"
                      type="text"
                      maxLength={100}
                      placeholder="e.g. Noorani Qaida"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="course-number">Course Number</label>
                    <input
                      id="course-number"
                      type="text"
                      maxLength={10}
                      placeholder={String(courses.length + 1).padStart(2, "0")}
                      value={courseNumber}
                      onChange={(e) => setCourseNumber(e.target.value)}
                    />
                  </div>
                </div>

                <div className="admin-field">
                  <label htmlFor="course-description">Course Description *</label>
                  <textarea
                    id="course-description"
                    rows={3}
                    maxLength={600}
                    placeholder="Briefly describe what students will learn in this course..."
                    value={courseDescription}
                    onChange={(e) => setCourseDescription(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="course-image">Course Image URL or Path</label>
                  <input
                    id="course-image"
                    type="text"
                    placeholder="/images/course-noorani-qaida.png or https://..."
                    value={courseImage}
                    onChange={(e) => setCourseImage(e.target.value)}
                  />
                </div>

                {courseFormError && (
                  <div className="admin-alert error" role="alert">
                    {courseFormError}
                  </div>
                )}

                <div className="admin-form-actions">
                  <button type="submit" className="admin-btn admin-btn-primary">
                    {editingCourseId ? "Update Course in List" : "Add Course to List"}
                  </button>
                  {editingCourseId && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-outline"
                      onClick={resetCourseForm}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Manage Courses</h2>
                  <p className="admin-muted">
                    Use Up/Down to reorder courses. Click Save Changes to persist updates to Redis.
                  </p>
                </div>

                <div className="admin-save-bar">
                  {coursesDirty && (
                    <span className="admin-badge warn">Unsaved changes</span>
                  )}
                  <button
                    type="button"
                    className="admin-btn admin-btn-gold"
                    onClick={handleSaveCourses}
                    disabled={coursesSaving || coursesLoading}
                  >
                    {coursesSaving ? "Saving…" : "Save Changes"}
                  </button>
                </div>
              </div>

              {coursesFeedback.message && (
                <div className={`admin-alert ${coursesFeedback.type}`} role="status">
                  {coursesFeedback.message}
                </div>
              )}

              {coursesLoading ? (
                <p className="admin-muted">Loading courses…</p>
              ) : courses.length === 0 ? (
                <p className="admin-muted">
                  No courses added yet. Use the form above to add your first course.
                </p>
              ) : (
                <div className="admin-video-list">
                  {courses.map((course, index) => (
                    <article className="admin-video-item" key={course.id || course.number}>
                      {course.image ? (
                        <img
                          src={course.image}
                          alt={course.title}
                          className="admin-video-thumb"
                          onError={(e) => {
                            e.currentTarget.style.visibility = "hidden";
                          }}
                        />
                      ) : (
                        <div className="admin-course-thumb-empty">
                          {course.number || String(index + 1).padStart(2, "0")}
                        </div>
                      )}

                      <div className="admin-video-info">
                        <span className="admin-video-order">
                          Course {course.number || String(index + 1).padStart(2, "0")}
                        </span>
                        <h3>{course.title}</h3>
                        <p className="admin-course-desc">{course.description}</p>
                        {course.image && (
                          <div className="admin-video-meta">
                            <span>Image: <code>{course.image}</code></span>
                          </div>
                        )}
                      </div>

                      <div className="admin-video-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-ghost"
                          onClick={() => moveCourse(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move ${course.title} up`}
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-ghost"
                          onClick={() => moveCourse(index, 1)}
                          disabled={index === courses.length - 1}
                          aria-label={`Move ${course.title} down`}
                          title="Move down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-outline"
                          onClick={() => handleEditCourse(course)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-danger"
                          onClick={() => handleDeleteCourse(course.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "admissions" && (
          <section className="admin-section">
            <div className="admin-card">
              <div className="admin-card-head">
                <div>
                  <h2>Admission & Free Trial Applications</h2>
                  <p className="admin-muted">
                    Submissions received from the Admission page form.
                  </p>
                </div>
              </div>

              {admissionsError && (
                <div className="admin-alert error" role="alert">
                  {admissionsError}
                </div>
              )}

              {admissionsLoading ? (
                <p className="admin-muted">Loading applications…</p>
              ) : admissions.length === 0 ? (
                <p className="admin-muted">No admission applications submitted yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Guardian</th>
                        <th>Contact</th>
                        <th>Type</th>
                        <th>Preferred Days</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admissions.map((item) => (
                        <tr key={item.id}>
                          <td><strong>{item.studentName}</strong></td>
                          <td>
                            {item.guardianName}
                            <div className="admin-muted-sm">{item.guardianRelation}</div>
                          </td>
                          <td>
                            <div>{item.email}</div>
                            <div className="admin-muted-sm">{item.whatsapp}</div>
                          </td>
                          <td>{item.applyFor}</td>
                          <td>{Array.isArray(item.days) ? item.days.join(", ") : ""}</td>
                          <td>
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleDateString()
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default Admin;
