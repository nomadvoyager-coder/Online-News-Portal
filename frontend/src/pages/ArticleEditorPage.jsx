import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import { BUTTON_LABELS, ERROR_MESSAGES } from '../labels.js';
import { formatDateTime } from '../utils/format.js';
import { NotFoundPage } from './NotFoundPage.jsx';

const MAX_CONTENT_LENGTH = 20000;
const MAX_TAGS = 5;

export function ArticleEditorPage({ mode }) {
  const { id } = useParams();
  const isEdit = mode === 'edit' || Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [articleStatus, setArticleStatus] = useState('draft');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewedAt, setReviewedAt] = useState(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [tagWarning, setTagWarning] = useState('');
  const [mediaLink, setMediaLink] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [busyMode, setBusyMode] = useState(null); // 'save' | 'submit' | null
  const [bannerError, setBannerError] = useState(
    location.state?.submitError || '',
  );
  const [fieldErrors, setFieldErrors] = useState({});

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (location.state?.submitError) {
      setBannerError(location.state.submitError);
    }
  }, [location.state]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    setNotFound(false);
    setForbidden(false);

    const requests = [apiFetch('/api/categories', { skipAuthRedirect: true })];
    if (isEdit) {
      requests.push(apiFetch(`/api/journalist/articles/${id}`));
    }

    Promise.all(requests)
      .then(([catData, articleData]) => {
        if (!active) return;
        const catList = Array.isArray(catData?.items) ? catData.items : [];
        setCategories(catList);

        if (isEdit && articleData) {
          if (
            articleData.status !== 'draft' &&
            articleData.status !== 'modification_required'
          ) {
            showToast("This article can't be edited right now.", 'error');
            navigate(`/journalist/articles/${id}`, { replace: true });
            return;
          }
          setArticleStatus(articleData.status);
          setReviewNote(articleData.review_note || '');
          setReviewedAt(articleData.reviewed_at || null);
          setTitle(articleData.title || '');
          setCategoryId(String(articleData.category_id || ''));
          setContent(articleData.content || '');
          setTags(Array.isArray(articleData.tags) ? articleData.tags : []);
          setMediaLink(articleData.media_link || '');
        } else if (catList.length > 0) {
          setCategoryId((prev) => prev || String(catList[0].category_id));
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404) {
          setNotFound(true);
        } else if (err?.status === 403) {
          setForbidden(true);
        } else {
          setLoadError(err?.message || 'Could not load editor.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, navigate, showToast, reloadKey]);

  function addTagFromValue(rawValue) {
    const cleaned = rawValue.replace(/,/g, '').trim().toLowerCase();
    if (!cleaned) {
      setTagInput('');
      return;
    }
    if (tags.length >= MAX_TAGS) {
      setTagWarning('You can add up to 5 tags.');
      return;
    }
    if (cleaned.length < 2 || cleaned.length > 30) {
      setTagWarning('Each tag must be 2 to 30 characters.');
      return;
    }
    if (tags.includes(cleaned)) {
      setTagInput('');
      setTagWarning('');
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
    setTagWarning('');
  }

  function handleTagKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTagFromValue(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
      setTagWarning('');
    }
  }

  function handleTagChange(e) {
    const val = e.target.value;
    if (val.includes(',')) {
      const parts = val.split(',');
      for (let i = 0; i < parts.length - 1; i += 1) {
        addTagFromValue(parts[i]);
      }
      setTagInput(parts[parts.length - 1]);
    } else {
      setTagInput(val);
      if (tagWarning) setTagWarning('');
    }
  }

  function removeTag(tagToRemove) {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
    setTagWarning('');
  }

  function buildPayload() {
    const parsedCat = Number.parseInt(categoryId, 10);
    return {
      title,
      content,
      category_id: Number.isNaN(parsedCat) ? undefined : parsedCat,
      tags,
      media_link: mediaLink.trim() ? mediaLink.trim() : null,
    };
  }

  async function handleSaveOrSubmit(andSubmit) {
    if (busyMode) return;

    setBannerError('');
    setFieldErrors({});
    setBusyMode(andSubmit ? 'submit' : 'save');

    const payload = buildPayload();
    let savedArticleId = isEdit ? id : null;

    try {
      if (isEdit) {
        const saveRes = await apiFetch(`/api/journalist/articles/${id}`, {
          method: 'PUT',
          body: payload,
        });
        if (!andSubmit) {
          showToast(saveRes?.message || 'Changes saved', 'success');
          navigate('/journalist');
          return;
        }
      } else {
        const saveRes = await apiFetch('/api/journalist/articles', {
          method: 'POST',
          body: payload,
        });
        savedArticleId = saveRes?.article?.article_id;
        if (!andSubmit) {
          showToast(saveRes?.message || 'Draft saved', 'success');
          navigate('/journalist');
          return;
        }
      }
    } catch (err) {
      if (err?.status === 409 && isEdit) {
        showToast("This article's status changed.", 'error');
        navigate(`/journalist/articles/${id}`, { replace: true });
      } else if (err?.fields) {
        setFieldErrors(err.fields);
        if (err.message) setBannerError(err.message);
      } else {
        setBannerError(err?.message || 'Could not save article.');
      }
      setBusyMode(null);
      return;
    }

    // Now submit (J5)
    try {
      const submitRes = await apiFetch(
        `/api/journalist/articles/${savedArticleId}/submit`,
        { method: 'POST' },
      );
      showToast(submitRes?.message || 'Article submitted for review', 'success');
      navigate('/journalist');
    } catch (err) {
      const submitErrMsg = err?.message || 'Saved draft, but could not submit for review.';
      if (!isEdit && savedArticleId) {
        // Safe-failure rule: navigate to S9 for the saved draft and show error so text is never lost
        navigate(`/journalist/articles/${savedArticleId}/edit`, {
          replace: true,
          state: { submitError: submitErrMsg },
        });
      } else {
        setBannerError(submitErrMsg);
      }
    } finally {
      setBusyMode(null);
    }
  }

  if (notFound) return <NotFoundPage />;

  if (forbidden) {
    return (
      <section className="empty-state">
        <h1 className="empty-state-title">{ERROR_MESSAGES.forbidden}</h1>
        <p className="empty-state-text">
          You can only edit articles that you created.
        </p>
        <Link to="/journalist" className="btn btn-secondary">
          Back to My articles
        </Link>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="desk-page" aria-busy="true">
        <Skeleton variant="title" />
        <Skeleton variant="line" />
        <Skeleton variant="box" />
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="desk-page">
        <ErrorBanner message={loadError} onRetry={reload} />
      </section>
    );
  }

  const isResubmit = isEdit && articleStatus === 'modification_required';
  const showFeedback = isResubmit && reviewNote;

  return (
    <section className="desk-page editor-page">
      <div className="desk-back-row">
        <Link to="/journalist" className="inline-link">
          Back to My articles
        </Link>
      </div>

      <h1 className="page-heading">{isEdit ? 'Edit article' : 'New article'}</h1>

      {showFeedback ? (
        <aside className="feedback-box" data-testid="feedback-box">
          <h2 className="feedback-box-title">Publisher feedback</h2>
          <p className="feedback-box-note">{reviewNote}</p>
          {reviewedAt ? (
            <p className="feedback-box-date">
              Reviewed {formatDateTime(reviewedAt)}
            </p>
          ) : null}
        </aside>
      ) : null}

      <div className="desk-panel">
        <ErrorBanner message={bannerError} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
          noValidate
        >
          <div className="field">
            <label htmlFor="field-title" className="field-label">
              Title
            </label>
            <input
              id="field-title"
              type="text"
              className={`input${fieldErrors.title ? ' input-error' : ''}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-describedby={fieldErrors.title ? 'field-title-error' : undefined}
              aria-invalid={Boolean(fieldErrors.title)}
              data-testid="field-title"
            />
            {fieldErrors.title ? (
              <div id="field-title-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.title}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="field-category" className="field-label">
              Category
            </label>
            <select
              id="field-category"
              className={`select${fieldErrors.category_id ? ' input-error' : ''}`}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-describedby={fieldErrors.category_id ? 'field-category-error' : undefined}
              aria-invalid={Boolean(fieldErrors.category_id)}
              data-testid="field-category"
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat.category_id} value={String(cat.category_id)}>
                  {cat.name}
                </option>
              ))}
            </select>
            {fieldErrors.category_id ? (
              <div id="field-category-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.category_id}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="field-content" className="field-label">
              Article content
            </label>
            <textarea
              id="field-content"
              className={`textarea editor-textarea${fieldErrors.content ? ' input-error' : ''}`}
              rows={12}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              aria-describedby={
                fieldErrors.content
                  ? 'field-content-hint field-content-error'
                  : 'field-content-hint'
              }
              aria-invalid={Boolean(fieldErrors.content)}
              data-testid="field-content"
            />
            <div className="editor-field-meta">
              <span id="field-content-hint" className="field-hint">
                50 to 20,000 characters
              </span>
              <span
                className={`comment-counter${
                  content.length > MAX_CONTENT_LENGTH ? ' is-over' : ''
                }`}
              >
                {content.length} / {MAX_CONTENT_LENGTH.toLocaleString('en-IN')}
              </span>
            </div>
            {fieldErrors.content ? (
              <div id="field-content-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.content}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="field-tags" className="field-label">
              Tags
            </label>
            {tags.length > 0 ? (
              <ul className="editor-tag-list" aria-label="Selected tags">
                {tags.map((tag) => (
                  <li key={tag} className="editor-tag-chip">
                    <span>{tag}</span>
                    <button
                      type="button"
                      className="editor-tag-remove"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <input
              id="field-tags"
              type="text"
              className={`input${fieldErrors.tags ? ' input-error' : ''}`}
              value={tagInput}
              onChange={handleTagChange}
              onKeyDown={handleTagKeyDown}
              placeholder="Type a tag and press Enter or comma"
              aria-describedby={
                fieldErrors.tags
                  ? 'field-tags-hint field-tags-error'
                  : 'field-tags-hint'
              }
              aria-invalid={Boolean(fieldErrors.tags)}
              data-testid="field-tags"
            />
            <span id="field-tags-hint" className="field-hint">
              Up to 5 tags, 2 to 30 characters each
            </span>
            {tagWarning ? (
              <div className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{tagWarning}</span>
              </div>
            ) : null}
            {fieldErrors.tags ? (
              <div id="field-tags-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.tags}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="field-media-link" className="field-label">
              Media link (optional)
            </label>
            <input
              id="field-media-link"
              type="url"
              className={`input${fieldErrors.media_link ? ' input-error' : ''}`}
              value={mediaLink}
              onChange={(e) => setMediaLink(e.target.value)}
              placeholder="https://..."
              aria-describedby={fieldErrors.media_link ? 'field-media-link-error' : undefined}
              aria-invalid={Boolean(fieldErrors.media_link)}
              data-testid="field-media-link"
            />
            {fieldErrors.media_link ? (
              <div id="field-media-link-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.media_link}</span>
              </div>
            ) : null}
          </div>

          <div className="editor-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={Boolean(busyMode)}
              onClick={() => handleSaveOrSubmit(false)}
              data-testid="save-draft"
            >
              {busyMode === 'save' ? (
                <span className="btn-spinner" aria-hidden="true" />
              ) : null}
              {isEdit ? BUTTON_LABELS.saveChanges : BUTTON_LABELS.saveDraft}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={Boolean(busyMode)}
              onClick={() => handleSaveOrSubmit(true)}
              data-testid="submit-review"
            >
              {busyMode === 'submit' ? (
                <span className="btn-spinner" aria-hidden="true" />
              ) : null}
              {isResubmit
                ? BUTTON_LABELS.resubmitReview
                : BUTTON_LABELS.submitReview}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
