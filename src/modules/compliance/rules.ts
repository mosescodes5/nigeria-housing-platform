export type ComplaintStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "CLOSED";
export type DataRequestStatus = "RECEIVED" | "IN_PROGRESS" | "COMPLETED" | "REJECTED";

const COMPLAINT_FLOW: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  OPEN: ["IN_REVIEW", "RESOLVED", "CLOSED"],
  IN_REVIEW: ["RESOLVED", "CLOSED"],
  RESOLVED: [],
  CLOSED: [],
};

const DATA_REQUEST_FLOW: Record<DataRequestStatus, readonly DataRequestStatus[]> = {
  RECEIVED: ["IN_PROGRESS", "COMPLETED", "REJECTED"],
  IN_PROGRESS: ["COMPLETED", "REJECTED"],
  COMPLETED: [],
  REJECTED: [],
};

export const canMoveComplaint = (from: ComplaintStatus, to: ComplaintStatus) =>
  COMPLAINT_FLOW[from].includes(to);
export const canMoveDataRequest = (from: DataRequestStatus, to: DataRequestStatus) =>
  DATA_REQUEST_FLOW[from].includes(to);

/** Closing outcomes must explain themselves to the person who filed. */
export const complaintNeedsNote = (to: ComplaintStatus) => to === "RESOLVED" || to === "CLOSED";
export const dataRequestNeedsNote = (to: DataRequestStatus) =>
  to === "COMPLETED" || to === "REJECTED";
