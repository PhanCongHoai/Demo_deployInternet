import api from "../utils/api";

/**
 * List posts (admin tạm dùng endpoint này)
 * GET /api/listings/posts?q=&page=1&page_size=10
 */
export async function getAllPosts({ q = "", page = 1, pageSize = 10 } = {}) {
  const res = await api.get("/api/listings/posts", {
    params: {
      q,
      page,
      page_size: pageSize,
    },
  });
  return res.data; // {count, results}
}

/**
 * Update approval status
 * PATCH /api/listings/posts/<post_id>/status
 * Body: { approval_status_id: <number> }
 */
export async function updateApprovalStatus(postId, approvalStatusId) {
  const res = await api.patch(`/api/listings/posts/${postId}/status`, {
    approval_status_id: approvalStatusId,
  });
  return res.data;
}

// tiện dùng
export const approvePost = (postId) => updateApprovalStatus(postId, 2); // Approved
export const rejectPost = (postId) => updateApprovalStatus(postId, 3); // Rejected

export default {
  getAllPosts,
  updateApprovalStatus,
  approvePost,
  rejectPost,
};
