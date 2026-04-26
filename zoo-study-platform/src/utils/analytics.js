import { logEvent } from "firebase/analytics";
import { analytics } from "../firebase";

const track = (event, params = {}) => {
  if (!analytics) return;
  try {
    logEvent(analytics, event, params);
  } catch (_) {}
};

export const trackLogin = () => track("login");
export const trackSignUp = () => track("sign_up");
export const trackGroupCreated = (groupId) =>
  track("group_created", { group_id: groupId });
export const trackGroupJoined = (groupId) =>
  track("group_joined", { group_id: groupId });
export const trackGroupLeft = (groupId) =>
  track("group_left", { group_id: groupId });
export const trackMessageSent = (groupId) =>
  track("message_sent", { group_id: groupId });
export const trackFileUploaded = (groupId, fileType) =>
  track("file_uploaded", { group_id: groupId, file_type: fileType });
export const trackFileDownloaded = (groupId) =>
  track("file_downloaded", { group_id: groupId });
export const trackFileRated = (groupId, vote) =>
  track("file_rated", { group_id: groupId, vote });
export const trackDeadlineAdded = (groupId) =>
  track("deadline_added", { group_id: groupId });
export const trackAvailabilitySaved = (groupId) =>
  track("availability_saved", { group_id: groupId });
