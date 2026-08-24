import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ThumbsUp, ThumbsDown, Heart, CheckCircle2, MessageSquare, ArrowLeft, Send, AlertCircle, Edit, Trash2
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { SkeletonText } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const QuestionDetail = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Answer submission
  const [answerBody, setAnswerBody] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [answerError, setAnswerError] = useState('');

  // Comment submission state
  const [activeCommentTarget, setActiveCommentTarget] = useState(null);
  const [commentText, setCommentText] = useState('');

  // Edit Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editPost, setEditPost] = useState(null); // { type, id }
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, id, title }
  const [deleting, setDeleting] = useState(false);

  const fetchQuestionDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/qa/questions/${id}`);
      setQuestion(res.data.question);
      setAnswers(res.data.answers || []);
    } catch (err) {
      console.error('Error fetching question detail:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestionDetail();
  }, [id]);

  const handleVote = async (targetType, targetId, value) => {
    if (!user) {
      navigate('/auth/login');
      return;
    }
    try {
      await api.post(`/qa/${targetType}s/${targetId}/vote`, { value });
      fetchQuestionDetail();
    } catch (err) {
      console.error(err);
    }
  };

  const handleLikeToggle = async (targetType, targetId) => {
    if (!user) {
      navigate('/auth/login');
      return;
    }
    try {
      await api.post(`/qa/${targetType}s/${targetId}/like`);
      fetchQuestionDetail();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth/login');
      return;
    }

    if (!answerBody.trim()) return;

    setSubmittingAnswer(true);
    setAnswerError('');

    try {
      await api.post(`/qa/questions/${id}/answers`, { body: answerBody });
      setAnswerBody('');
      fetchQuestionDetail();
    } catch (err) {
      setAnswerError(err.response?.data?.error || 'Failed to submit answer.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleAcceptAnswer = async (answerId) => {
    try {
      await api.put(`/qa/answers/${answerId}/accept`);
      fetchQuestionDetail();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!user || !activeCommentTarget || !commentText.trim()) return;

    try {
      await api.post('/qa/comments', {
        targetType: activeCommentTarget.targetType,
        targetId: activeCommentTarget.targetId,
        text: commentText
      });
      setCommentText('');
      setActiveCommentTarget(null);
      fetchQuestionDetail();
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenEdit = (type, item) => {
    setEditPost({ type, id: item.id });
    setEditTitle(item.title || '');
    setEditBody(item.body || '');
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editPost) return;
    setSavingEdit(true);
    try {
      if (editPost.type === 'question') {
        await api.put(`/qa/questions/${editPost.id}`, { title: editTitle, body: editBody });
      } else if (editPost.type === 'answer') {
        await api.put(`/qa/answers/${editPost.id}`, { body: editBody });
      }
      setEditModalOpen(false);
      fetchQuestionDetail();
    } catch (err) {
      console.error(err);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpointType = deleteTarget.type === 'question' ? 'questions' : deleteTarget.type === 'answer' ? 'answers' : 'comments';
      await api.delete(`/qa/${endpointType}/${deleteTarget.id}`);
      setDeleteModalOpen(false);
      if (deleteTarget.type === 'question') {
        navigate('/qa');
      } else {
        fetchQuestionDetail();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-8 space-y-6">
        <SkeletonText lines={3} />
        <SkeletonText lines={5} />
      </div>
    );
  }

  if (!question) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Question Not Found</h2>
        <Button variant="outline" onClick={() => navigate('/qa')}>Back to Q&A Board</Button>
      </div>
    );
  }

  const isQuestionAuthor = user && user.id === question.authorId;
  const isAdmin = user && user.role === 'ADMIN';

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      <button
        onClick={() => navigate('/qa')}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Q&A Board</span>
      </button>

      {/* Question Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex items-start gap-4">
          
          {/* Vote & Like Controls */}
          <div className="flex flex-col items-center gap-2 shrink-0 bg-slate-50 p-2.5 rounded-2xl border border-slate-200/80">
            <button
              onClick={() => handleVote('question', question.id, 1)}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                question.userVote === 1 ? 'bg-teal-600 text-white' : 'text-slate-400 hover:bg-slate-200'
              }`}
            >
              <ThumbsUp className="w-4 h-4" />
            </button>

            <span className="text-base font-black text-slate-900">{question.votes}</span>

            <button
              onClick={() => handleVote('question', question.id, -1)}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                question.userVote === -1 ? 'bg-rose-600 text-white' : 'text-slate-400 hover:bg-slate-200'
              }`}
            >
              <ThumbsDown className="w-4 h-4" />
            </button>

            {/* Like Toggle */}
            <button
              onClick={() => handleLikeToggle('question', question.id)}
              className={`flex items-center gap-1 mt-2 px-2 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                question.isLiked
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>{question.likesCount || 0}</span>
            </button>
          </div>

          {/* Question Details */}
          <div className="flex-1 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                {question.title}
              </h1>

              {/* Edit / Delete Buttons (Owner or Admin) */}
              <div className="flex items-center gap-1.5 shrink-0">
                {isQuestionAuthor && (
                  <button
                    onClick={() => handleOpenEdit('question', question)}
                    className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    title="Edit Question"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                )}
                {(isQuestionAuthor || isAdmin) && (
                  <button
                    onClick={() => { setDeleteTarget({ type: 'question', id: question.id, title: question.title }); setDeleteModalOpen(true); }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {question.body}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                {question.tags.map((t, idx) => (
                  <span key={idx} className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
                    #{t.replace(/^#/, '')}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2.5 bg-slate-50 px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs">
                <div className="w-7 h-7 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-xs">
                  {question.authorName ? question.authorName[0].toUpperCase() : 'U'}
                </div>
                <div>
                  <span className="font-bold text-slate-900 block leading-none">{question.authorName}</span>
                  <span className="text-[10px] text-slate-400">Asked on {new Date(question.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Question Comments */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          {question.comments && question.comments.map((c) => (
            <div key={c.id} className="text-xs text-slate-600 bg-slate-50/80 p-2.5 rounded-xl pl-4 border-l-2 border-teal-500 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800">{c.authorName}: </span>
                <span>{c.text}</span>
              </div>
              {(user?.id === c.authorId || isAdmin) && (
                <button
                  onClick={() => { setDeleteTarget({ type: 'comment', id: c.id, title: c.text }); setDeleteModalOpen(true); }}
                  className="text-slate-400 hover:text-rose-600 ml-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}

          {activeCommentTarget?.targetId === question.id ? (
            <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={t('qa.addComment')}
                className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none"
              />
              <Button type="submit" size="sm" variant="primary">Post</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setActiveCommentTarget(null)}>Cancel</Button>
            </form>
          ) : (
            <button
              onClick={() => setActiveCommentTarget({ targetType: 'question', targetId: question.id })}
              className="text-[11px] font-semibold text-teal-600 hover:text-teal-700 cursor-pointer pt-1"
            >
              + Add a comment
            </button>
          )}
        </div>
      </div>

      {/* Answers Section */}
      <div className="space-y-6">
        <h3 className="text-lg font-bold text-slate-900">
          {answers.length} {answers.length === 1 ? 'Answer' : 'Answers'}
        </h3>

        <div className="space-y-4">
          {answers.map((ans) => {
            const isAnswerAuthor = user && user.id === ans.authorId;
            return (
              <div
                key={ans.id}
                className={`p-6 sm:p-8 rounded-3xl border transition-all space-y-4 ${
                  ans.isAccepted
                    ? 'bg-emerald-50/50 border-emerald-300 shadow-sm'
                    : 'bg-white border-slate-200/80 shadow-xs'
                }`}
              >
                {ans.isAccepted && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{t('qa.accepted')}</span>
                  </div>
                )}

                <div className="flex items-start gap-4">
                  {/* Vote & Like Controls */}
                  <div className="flex flex-col items-center gap-2 shrink-0 bg-slate-50 p-2 rounded-2xl border border-slate-200/80">
                    <button
                      onClick={() => handleVote('answer', ans.id, 1)}
                      className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                        ans.userVote === 1 ? 'bg-teal-600 text-white' : 'text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-black text-slate-900">{ans.votes}</span>
                    <button
                      onClick={() => handleVote('answer', ans.id, -1)}
                      className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                        ans.userVote === -1 ? 'bg-rose-600 text-white' : 'text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleLikeToggle('answer', ans.id)}
                      className={`flex items-center gap-1 mt-1 px-2 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        ans.isLiked
                          ? 'bg-rose-500 text-white shadow-2xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Heart className="w-3.5 h-3.5 fill-current" />
                      <span>{ans.likesCount || 0}</span>
                    </button>
                  </div>

                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                        {ans.body}
                      </p>

                      <div className="flex items-center gap-1 shrink-0">
                        {isAnswerAuthor && (
                          <button
                            onClick={() => handleOpenEdit('answer', ans)}
                            className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {(isAnswerAuthor || isAdmin) && (
                          <button
                            onClick={() => { setDeleteTarget({ type: 'answer', id: ans.id, title: ans.body.substring(0, 30) }); setDeleteModalOpen(true); }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <div>
                        {isQuestionAuthor && !ans.isAccepted && (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={CheckCircle2}
                            onClick={() => handleAcceptAnswer(ans.id)}
                          >
                            {t('qa.markAccepted')}
                          </Button>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 bg-slate-50 px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs">
                        <div className="w-7 h-7 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-xs">
                          {ans.authorName ? ans.authorName[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block leading-none">{ans.authorName}</span>
                          <span className="text-[10px] text-slate-400">Answered {new Date(ans.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Answer Comments */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {ans.comments && ans.comments.map((c) => (
                    <div key={c.id} className="text-xs text-slate-600 bg-slate-50/80 p-2.5 rounded-xl pl-4 border-l-2 border-teal-500 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800">{c.authorName}: </span>
                        <span>{c.text}</span>
                      </div>
                      {(user?.id === c.authorId || isAdmin) && (
                        <button
                          onClick={() => { setDeleteTarget({ type: 'comment', id: c.id, title: c.text }); setDeleteModalOpen(true); }}
                          className="text-slate-400 hover:text-rose-600 ml-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}

                  {activeCommentTarget?.targetId === ans.id ? (
                    <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder={t('qa.addComment')}
                        className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none"
                      />
                      <Button type="submit" size="sm" variant="primary">Post</Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setActiveCommentTarget(null)}>Cancel</Button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setActiveCommentTarget({ targetType: 'answer', targetId: ans.id })}
                      className="text-[11px] font-semibold text-teal-600 hover:text-teal-700 cursor-pointer pt-1"
                    >
                      + Add a comment
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Answer Submission Form */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">{t('qa.yourAnswer')}</h3>

        <form onSubmit={handleAnswerSubmit} className="space-y-4">
          <textarea
            rows={5}
            required
            value={answerBody}
            onChange={(e) => setAnswerBody(e.target.value)}
            placeholder="Write a clear, detailed answer to help this user..."
            className="w-full bg-slate-50 border border-slate-300 focus:ring-2 focus:ring-teal-500 rounded-2xl p-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
          />

          {answerError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{answerError}</span>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="lg" icon={Send} isLoading={submittingAnswer}>
              {t('qa.submitAnswer')}
            </Button>
          </div>
        </form>
      </div>

      {/* Edit Modal */}
      <Modal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title="Edit Content">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editPost?.type === 'question' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase">Question Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm outline-none"
                required
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase">Content Body</label>
            <textarea
              rows={5}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm outline-none"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setEditModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" isLoading={savingEdit}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirm Deletion">
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            This will permanently delete your {deleteTarget?.type}. This action cannot be undone.
          </p>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold italic">
            "{deleteTarget?.title}"
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button variant="danger" isLoading={deleting} onClick={handleConfirmDelete}>
              Confirm Permanent Delete
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
